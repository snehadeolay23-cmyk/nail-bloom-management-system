import { Component, computed, effect, HostListener, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  type ApiAppointmentStatus,
  type AppointmentRecord,
  type BookingPreset,
  NailBloomApiService,
  type PaymentMethod,
  type PaymentStatus,
} from '../../services/nail-bloom-api.service';
import { ConfirmDialog } from '../ui/confirm-dialog.component';
import { DialogFocusDirective } from '../ui/dialog-focus.directive';
import { LucideIcon } from '../ui/lucide-icon.component';
import { StatusBadge } from '../ui/status-badge.component';

type AppointmentView = 'list' | 'calendar';
type PeriodFilter = 'all' | 'daily' | 'weekly' | 'monthly';
type DialogMode = 'create' | 'edit' | 'reschedule';

interface CalendarDay {
  date: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  appointments: AppointmentRecord[];
}

const dateKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const timeInputValue = (date: Date): string => {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

@Component({
  selector: 'app-appointment-management',
  standalone: true,
  imports: [ReactiveFormsModule, LucideIcon, StatusBadge, ConfirmDialog, DialogFocusDirective],
  templateUrl: './appointment-management.html',
  styleUrl: './appointment-management.scss'
})
export class AppointmentManagement {
  protected readonly api = inject(NailBloomApiService);
  private readonly fb = inject(FormBuilder);

  readonly initialView = input<AppointmentView>('list');
  readonly externalSearch = input('');
  readonly prefillBooking = input<BookingPreset | null>(null);
  readonly prefillConsumed = output<void>();

  protected readonly view = signal<AppointmentView>('list');
  protected readonly periodFilter = signal<PeriodFilter>('all');
  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal<'ALL' | ApiAppointmentStatus>('ALL');
  protected readonly paymentFilter = signal<'ALL' | PaymentStatus>('ALL');
  protected readonly dateFilter = signal('');
  protected readonly calendarMonth = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  protected readonly today = dateKey(new Date());

  protected readonly dialogOpen = signal(false);
  protected readonly dialogMode = signal<DialogMode>('create');
  protected readonly editingAppointment = signal<AppointmentRecord | null>(null);
  protected readonly newClientMode = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly confirmAction = signal<{
    kind: 'cancel' | 'noshow' | 'delete';
    appointment: AppointmentRecord;
  } | null>(null);

  protected readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  protected readonly statusOptions: ApiAppointmentStatus[] = [
    'CONFIRMED',
    'PENDING',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
    'NO_SHOW',
  ];

  protected readonly appointmentForm = this.fb.nonNullable.group({
    customerId: [''],
    newClientName: [''],
    newClientEmail: [''],
    newClientPhone: [''],
    serviceId: ['', Validators.required],
    staffId: ['', Validators.required],
    date: [this.today, Validators.required],
    time: ['14:00', Validators.required],
    status: ['CONFIRMED' as ApiAppointmentStatus, Validators.required],
    paymentStatus: ['UNPAID' as PaymentStatus, Validators.required],
    paidAmount: [0, [Validators.min(0)]],
    paymentMethod: ['UPI' as PaymentMethod, Validators.required],
    notes: [''],
  });

  protected readonly selectedService = computed(() => {
    const id = this.appointmentForm.controls.serviceId.value;
    return this.api.services().find((s) => s.id === id) ?? null;
  });

  protected readonly filteredAppointments = computed(() => {
    const query = (this.searchTerm() || this.externalSearch()).trim().toLowerCase();
    const status = this.statusFilter();
    const payment = this.paymentFilter();
    const period = this.periodFilter();
    const date = this.dateFilter();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    return this.api.appointments()
      .filter((a) => status === 'ALL' || a.status === status)
      .filter((a) => payment === 'ALL' || a.paymentStatus === payment)
      .filter((a) => {
        if (date) return dateKey(new Date(a.startAt)) === date;
        if (period === 'all') return true;
        const apptDate = new Date(a.startAt);
        if (period === 'daily') return dateKey(apptDate) === this.today;
        if (period === 'weekly') {
          const diff = apptDate.getTime() - startOfToday;
          return diff >= -86_400_000 && diff <= 7 * 86_400_000;
        }
        return (
          apptDate.getMonth() === now.getMonth() &&
          apptDate.getFullYear() === now.getFullYear()
        );
      })
      .filter((a) => {
        if (!query) return true;
        return [
          a.customerName,
          a.customerEmail,
          a.customerPhone,
          a.serviceName,
          a.staffName,
          a.status,
          a.paymentStatus,
          a.notes ?? '',
        ].some((v) => v.toLowerCase().includes(query));
      })
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  });

  protected readonly confirmedCount = computed(() =>
    this.api.appointments().filter((a) => a.status === 'CONFIRMED' || a.status === 'IN_PROGRESS').length
  );

  protected readonly pendingCount = computed(() =>
    this.api.appointments().filter((a) => a.status === 'PENDING').length
  );

  protected readonly calendarTitle = computed(() =>
    this.calendarMonth().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  );

  protected readonly calendarDays = computed<CalendarDay[]>(() => {
    const month = this.calendarMonth();
    const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
    const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1 - mondayOffset);
    const all = this.api.appointments();

    return Array.from({ length: 42 }, (_, idx) => {
      const date = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + idx);
      const key = dateKey(date);
      return {
        date: key,
        day: date.getDate(),
        inCurrentMonth: date.getMonth() === month.getMonth(),
        isToday: key === this.today,
        appointments: all.filter((a) => dateKey(new Date(a.startAt)) === key),
      };
    });
  });

  constructor() {
    this.appointmentForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.formError()) {
        this.formError.set(null);
      }
    });

    effect(() => {
      this.view.set(this.initialView());
    });

    effect(() => {
      const preset = this.prefillBooking();
      if (!preset) return;
      this.openCreateWithPreset(preset);
      this.prefillConsumed.emit();
    });
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.confirmAction()) {
      this.confirmAction.set(null);
    } else if (this.dialogOpen()) {
      this.closeDialog();
    }
  }

  protected setSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }

  protected setStatusFilter(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.statusFilter.set(event.target.value as 'ALL' | ApiAppointmentStatus);
    }
  }

  protected setPaymentFilter(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.paymentFilter.set(event.target.value as 'ALL' | PaymentStatus);
    }
  }

  protected setDateFilter(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.dateFilter.set(event.target.value);
    }
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('ALL');
    this.paymentFilter.set('ALL');
    this.periodFilter.set('all');
    this.dateFilter.set('');
  }

  protected openCreateDialog(): void {
    this.openCreateWithPreset({});
  }

  protected openCreateForDate(date: string): void {
    this.openCreateWithPreset({}, date);
  }

  private openCreateWithPreset(preset: BookingPreset, overrideDate?: string): void {
    const services = this.api.activeServices();
    const staff = this.api.activeStaff();
    const customers = this.api.customers();

    const matchedService =
      services.find((s) => s.id === preset.serviceId) ??
      services.find((s) => preset.serviceName && s.name.toLowerCase() === preset.serviceName.toLowerCase()) ??
      services[0];

    const matchedStaff =
      staff.find((st) => st.id === preset.staffId) ??
      staff.find((st) => preset.staffName && st.fullName.toLowerCase().includes(preset.staffName.toLowerCase())) ??
      staff[0];

    const matchedCustomer =
      customers.find((c) => c.id === preset.customerId) ?? customers[0];

    this.editingAppointment.set(null);
    this.dialogMode.set('create');
    this.newClientMode.set(false);
    this.formError.set(null);

    this.appointmentForm.reset({
      customerId: matchedCustomer?.id ?? '',
      newClientName: '',
      newClientEmail: '',
      newClientPhone: '',
      serviceId: matchedService?.id ?? '',
      staffId: matchedStaff?.id ?? '',
      date: overrideDate || this.today,
      time: '15:00',
      status: 'CONFIRMED',
      paymentStatus: 'UNPAID',
      paidAmount: 0,
      paymentMethod: 'UPI',
      notes: preset.notes ?? '',
    });
    this.dialogOpen.set(true);
  }

  protected openEditDialog(appointment: AppointmentRecord, mode: DialogMode = 'edit'): void {
    const start = new Date(appointment.startAt);
    this.editingAppointment.set(appointment);
    this.dialogMode.set(mode);
    this.newClientMode.set(false);
    this.formError.set(null);

    this.appointmentForm.reset({
      customerId: appointment.customerId,
      newClientName: '',
      newClientEmail: '',
      newClientPhone: '',
      serviceId: appointment.serviceId,
      staffId: appointment.staffId,
      date: dateKey(start),
      time: timeInputValue(start),
      status: appointment.status,
      paymentStatus: appointment.paymentStatus,
      paidAmount: appointment.paidAmount,
      paymentMethod: appointment.paymentMethod,
      notes: appointment.notes ?? '',
    });
    this.dialogOpen.set(true);
  }

  protected closeDialog(): void {
    this.dialogOpen.set(false);
    this.editingAppointment.set(null);
    this.formError.set(null);
  }

  protected onServiceSelect(): void {
    const svc = this.selectedService();
    if (!svc) return;
    if (this.appointmentForm.controls.paymentStatus.value === 'PAID') {
      this.appointmentForm.controls.paidAmount.setValue(svc.price);
    }
  }

  protected onPaymentStatusSelect(): void {
    const status = this.appointmentForm.controls.paymentStatus.value;
    const price = this.selectedService()?.price ?? this.editingAppointment()?.totalAmount ?? 0;
    if (status === 'PAID') {
      this.appointmentForm.controls.paidAmount.setValue(price);
    } else if (status === 'UNPAID') {
      this.appointmentForm.controls.paidAmount.setValue(0);
    }
  }

  protected async saveAppointment(): Promise<void> {
    this.formError.set(null);
    const raw = this.appointmentForm.getRawValue();

    let customerId = raw.customerId;
    if (this.dialogMode() === 'create' && this.newClientMode()) {
      const name = raw.newClientName.trim();
      const email = raw.newClientEmail.trim();
      const phone = raw.newClientPhone.trim();
      if (!name || !email || !phone) {
        this.formError.set('Enter the new client’s name, email, and phone number.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        this.formError.set('Enter a valid email address for the new client.');
        return;
      }
      try {
        const createdCustomer = await this.api.createCustomer({
          fullName: name,
          email,
          phone,
        });
        customerId = createdCustomer.id;
      } catch (err) {
        this.formError.set(err instanceof Error ? err.message : 'Unable to create client.');
        return;
      }
    }

    if (!customerId || !raw.serviceId || !raw.staffId || !raw.date || !raw.time) {
      this.appointmentForm.markAllAsTouched();
      this.formError.set('Please select client, service, artist, date, and time.');
      return;
    }

    const startLocal = new Date(`${raw.date}T${raw.time}:00`);
    if (Number.isNaN(startLocal.getTime())) {
      this.formError.set('Please enter a valid appointment date and time.');
      return;
    }

    const payload = {
      customerId,
      serviceId: raw.serviceId,
      staffId: raw.staffId,
      startAt: startLocal.toISOString(),
      status: raw.status,
      notes: raw.notes.trim() || null,
      paymentStatus: raw.paymentStatus,
      paidAmount: Number(raw.paidAmount) || 0,
      paymentMethod: raw.paymentMethod,
    };

    try {
      const editing = this.editingAppointment();
      if (editing) {
        await this.api.updateAppointment(editing.id, payload);
      } else {
        await this.api.createAppointment(payload);
      }
      this.closeDialog();
    } catch (err) {
      this.formError.set(err instanceof Error ? err.message : 'Unable to save appointment.');
    }
  }

  protected async quickConfirm(appointment: AppointmentRecord): Promise<void> {
    await this.api.changeAppointmentStatus(appointment.id, 'CONFIRMED');
  }

  protected async executeConfirmAction(): Promise<void> {
    const action = this.confirmAction();
    if (!action) return;
    try {
      if (action.kind === 'cancel') {
        await this.api.changeAppointmentStatus(action.appointment.id, 'CANCELLED');
      } else if (action.kind === 'noshow') {
        await this.api.changeAppointmentStatus(action.appointment.id, 'NO_SHOW');
      } else {
        await this.api.deleteAppointment(action.appointment.id);
      }
    } finally {
      this.confirmAction.set(null);
    }
  }

  protected changeMonth(offset: number): void {
    const m = this.calendarMonth();
    this.calendarMonth.set(new Date(m.getFullYear(), m.getMonth() + offset, 1));
  }

  protected goToToday(): void {
    const now = new Date();
    this.calendarMonth.set(new Date(now.getFullYear(), now.getMonth(), 1));
  }

  protected showDay(date: string): void {
    this.dateFilter.set(date);
    this.periodFilter.set('all');
    this.view.set('list');
  }

  protected formatDate(isoOrKey: string): string {
    const d = isoOrKey.length === 10 ? new Date(`${isoOrKey}T12:00:00`) : new Date(isoOrKey);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  protected formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  }

  protected initials(name: string): string {
    return name.split(' ').map((p) => p[0] ?? '').join('').slice(0, 2).toUpperCase();
  }

  protected statusTone(status: ApiAppointmentStatus): string {
    return status.toLowerCase().replace(/_/g, '-');
  }

  protected canManage(appointment: AppointmentRecord): boolean {
    return appointment.status !== 'CANCELLED' && appointment.status !== 'COMPLETED' && appointment.status !== 'NO_SHOW';
  }
}

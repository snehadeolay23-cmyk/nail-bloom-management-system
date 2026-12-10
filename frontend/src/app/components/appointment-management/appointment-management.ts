import { Component, computed, effect, HostListener, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type { PortfolioBookingPreset } from '../studio-portfolio/studio-portfolio';

type AppointmentStatus = 'Pending' | 'Confirmed' | 'In progress' | 'Completed' | 'Cancelled';
type AppointmentView = 'list' | 'calendar';
type DialogMode = 'create' | 'edit' | 'reschedule';

interface Appointment {
  id: number;
  client: string;
  email: string;
  phone: string;
  service: string;
  date: string;
  time: string;
  staff: string;
  status: AppointmentStatus;
  amount: number;
  notes: string;
}

interface CalendarDay {
  date: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  appointments: Appointment[];
}

interface UserMessage {
  kind: 'success' | 'error';
  text: string;
}

const dateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const offsetDate = (offset: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return dateKey(date);
};

@Component({
  selector: 'app-appointment-management',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './appointment-management.html',
  styleUrl: './appointment-management.scss'
})
export class AppointmentManagement {
  readonly initialView = input<AppointmentView>('list');
  readonly prefillBooking = input<PortfolioBookingPreset | null>(null);
  readonly prefillConsumed = output<void>();

  protected readonly view = signal<AppointmentView>('list');
  protected readonly message = signal<UserMessage | null>(null);
  protected readonly dialogOpen = signal(false);
  protected readonly cancelTarget = signal<Appointment | null>(null);
  protected readonly dialogMode = signal<DialogMode>('create');
  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal('All statuses');
  protected readonly serviceFilter = signal('All services');
  protected readonly dateFilter = signal('');
  protected readonly calendarMonth = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  protected readonly today = dateKey(new Date());
  protected readonly services = [
    'Plain Gel Polish',
    'Gel Polish with Nail Art',
    'Soft Gel Nail Extensions',
    'Poly Gel Nails',
    'Temporary Nail Extensions'
  ];
  protected readonly staffMembers = ['Sneha', 'Riya', 'Anika'];
  protected readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  protected readonly statuses = ['All statuses', 'Pending', 'Confirmed', 'In progress', 'Completed', 'Cancelled'];

  protected readonly appointments = signal<Appointment[]>([
    {
      id: 1, client: 'Priya Sharma', email: 'priya.s@email.com', phone: '+91 98765 43210',
      service: 'Gel Polish with Nail Art', date: offsetDate(0), time: '14:30', staff: 'Sneha',
      status: 'Pending', amount: 1200, notes: 'Soft pink floral design'
    },
    {
      id: 2, client: 'Aanya Mehta', email: 'aanya.m@email.com', phone: '+91 98765 10234',
      service: 'Soft Gel Nail Extensions', date: offsetDate(0), time: '15:15', staff: 'Riya',
      status: 'Confirmed', amount: 2500, notes: ''
    },
    {
      id: 3, client: 'Ishita Kapoor', email: 'ishita.k@email.com', phone: '+91 98123 45678',
      service: 'Plain Gel Polish', date: offsetDate(1), time: '16:00', staff: 'Sneha',
      status: 'Confirmed', amount: 850, notes: ''
    },
    {
      id: 4, client: 'Mira Patel', email: 'mira.p@email.com', phone: '+91 99001 22334',
      service: 'Poly Gel Nails', date: offsetDate(2), time: '11:45', staff: 'Anika',
      status: 'Pending', amount: 2200, notes: 'Short almond shape'
    },
    {
      id: 5, client: 'Tara Khanna', email: 'tara.k@email.com', phone: '+91 99887 66554',
      service: 'Temporary Nail Extensions', date: offsetDate(-1), time: '12:00', staff: 'Riya',
      status: 'Completed', amount: 1800, notes: ''
    }
  ]);

  protected readonly confirmedCount = computed(() =>
    this.appointments().filter((appointment) => appointment.status === 'Confirmed').length
  );
  protected readonly pendingCount = computed(() =>
    this.appointments().filter((appointment) => appointment.status === 'Pending').length
  );

  private readonly formBuilder = inject(FormBuilder);
  protected readonly appointmentForm = this.formBuilder.nonNullable.group({
    client: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.required],
    service: ['', Validators.required],
    date: [this.today, Validators.required],
    time: ['', Validators.required],
    staff: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0)]],
    notes: ['']
  });

  protected readonly filteredAppointments = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    const service = this.serviceFilter();
    const date = this.dateFilter();

    return this.appointments()
      .filter((appointment) => status === 'All statuses' || appointment.status === status)
      .filter((appointment) => service === 'All services' || appointment.service === service)
      .filter((appointment) => !date || appointment.date === date)
      .filter((appointment) => !query || [
        appointment.client,
        appointment.email,
        appointment.phone,
        appointment.service,
        appointment.staff,
        appointment.status
      ].some((value) => value.toLowerCase().includes(query)))
      .sort((left, right) => left.date.localeCompare(right.date) || left.time.localeCompare(right.time));
  });

  protected readonly calendarTitle = computed(() =>
    this.calendarMonth().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  );

  protected readonly calendarDays = computed<CalendarDay[]>(() => {
    const month = this.calendarMonth();
    const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1);
    const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1 - mondayOffset);
    const appointments = this.filteredAppointments();

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + index);
      const key = dateKey(date);
      return {
        date: key,
        day: date.getDate(),
        inCurrentMonth: date.getMonth() === month.getMonth(),
        isToday: key === this.today,
        appointments: appointments.filter((appointment) => appointment.date === key)
      };
    });
  });

  private editingAppointmentId: number | null = null;

  constructor() {
    effect(() => this.view.set(this.initialView()));
    effect(() => {
      const preset = this.prefillBooking();
      if (!preset) return;
      this.editingAppointmentId = null;
      this.dialogMode.set('create');
      this.appointmentForm.reset({
        client: '',
        email: '',
        phone: '',
        service: preset.service,
        date: this.today,
        time: '15:00',
        staff: preset.staff,
        amount: preset.amount,
        notes: preset.notes
      });
      this.message.set(null);
      this.dialogOpen.set(true);
      this.prefillConsumed.emit();
    });
  }

  @HostListener('document:keydown.escape')
  protected handleEscape(): void {
    if (this.cancelTarget()) {
      this.closeCancellation();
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
      this.statusFilter.set(event.target.value);
    }
  }

  protected setServiceFilter(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.serviceFilter.set(event.target.value);
    }
  }

  protected setDateFilter(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.dateFilter.set(event.target.value);
    }
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('All statuses');
    this.serviceFilter.set('All services');
    this.dateFilter.set('');
  }

  protected openCreateDialog(): void {
    this.editingAppointmentId = null;
    this.dialogMode.set('create');
    this.appointmentForm.reset({
      client: '',
      email: '',
      phone: '',
      service: '',
      date: this.today,
      time: '',
      staff: '',
      amount: 0,
      notes: ''
    });
    this.message.set(null);
    this.dialogOpen.set(true);
  }

  protected openEditDialog(appointment: Appointment): void {
    this.editingAppointmentId = appointment.id;
    this.dialogMode.set('edit');
    this.appointmentForm.reset({
      client: appointment.client,
      email: appointment.email,
      phone: appointment.phone,
      service: appointment.service,
      date: appointment.date,
      time: appointment.time,
      staff: appointment.staff,
      amount: appointment.amount,
      notes: appointment.notes
    });
    this.message.set(null);
    this.dialogOpen.set(true);
  }

  protected openRescheduleDialog(appointment: Appointment): void {
    this.editingAppointmentId = appointment.id;
    this.dialogMode.set('reschedule');
    this.appointmentForm.reset({
      client: appointment.client,
      email: appointment.email,
      phone: appointment.phone,
      service: appointment.service,
      date: appointment.date,
      time: appointment.time,
      staff: appointment.staff,
      amount: appointment.amount,
      notes: appointment.notes
    });
    this.message.set(null);
    this.dialogOpen.set(true);
  }

  protected closeDialog(): void {
    this.dialogOpen.set(false);
    this.appointmentForm.reset();
  }

  protected saveAppointment(): void {
    if (this.appointmentForm.invalid) {
      this.appointmentForm.markAllAsTouched();
      this.message.set({ kind: 'error', text: 'Please complete all required fields before saving.' });
      return;
    }

    const values = this.appointmentForm.getRawValue();
    if (this.dialogMode() === 'reschedule' && this.editingAppointmentId !== null) {
      this.appointments.update((items) => items.map((appointment) =>
        appointment.id === this.editingAppointmentId
          ? { ...appointment, date: values.date, time: values.time }
          : appointment
      ));
      this.message.set({ kind: 'success', text: 'Appointment rescheduled successfully.' });
    } else if (this.dialogMode() === 'edit' && this.editingAppointmentId !== null) {
      this.appointments.update((items) => items.map((appointment) =>
        appointment.id === this.editingAppointmentId
          ? { ...appointment, ...values }
          : appointment
      ));
      this.message.set({ kind: 'success', text: 'Appointment details updated successfully.' });
    } else {
      const nextId = Math.max(0, ...this.appointments().map((appointment) => appointment.id)) + 1;
      this.appointments.update((items) => [...items, {
        id: nextId,
        ...values,
        status: 'Pending'
      }]);
      this.message.set({ kind: 'success', text: 'Appointment added successfully.' });
    }

    this.dialogOpen.set(false);
    this.appointmentForm.reset();
  }

  protected confirmAppointment(appointment: Appointment): void {
    if (appointment.status !== 'Pending') return;

    this.updateStatus(appointment.id, 'Confirmed');
    this.message.set({ kind: 'success', text: `${appointment.client}'s appointment is confirmed.` });
  }

  protected requestCancellation(appointment: Appointment): void {
    this.cancelTarget.set(appointment);
  }

  protected cancelAppointment(): void {
    const appointment = this.cancelTarget();
    if (!appointment) return;

    this.updateStatus(appointment.id, 'Cancelled');
    this.cancelTarget.set(null);
    this.message.set({ kind: 'success', text: `${appointment.client}'s appointment was cancelled.` });
  }

  protected closeCancellation(): void {
    this.cancelTarget.set(null);
  }

  protected changeMonth(offset: number): void {
    const month = this.calendarMonth();
    this.calendarMonth.set(new Date(month.getFullYear(), month.getMonth() + offset, 1));
  }

  protected goToToday(): void {
    const today = new Date();
    this.calendarMonth.set(new Date(today.getFullYear(), today.getMonth(), 1));
  }

  protected showDay(date: string): void {
    this.dateFilter.set(date);
    this.view.set('list');
  }

  protected formatDate(date: string): string {
    const [year, month, day] = date.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  protected formatTime(time: string): string {
    const [hour, minute] = time.split(':').map(Number);
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${String(minute).padStart(2, '0')} ${suffix}`;
  }

  protected initials(name: string): string {
    return name.split(' ').map((part) => part[0] ?? '').join('').slice(0, 2);
  }

  protected statusTone(status: AppointmentStatus): string {
    return status.toLowerCase().replace(' ', '-');
  }

  protected canManage(appointment: Appointment): boolean {
    return appointment.status !== 'Cancelled' && appointment.status !== 'Completed';
  }

  private updateStatus(id: number, status: AppointmentStatus): void {
    this.appointments.update((items) => items.map((appointment) =>
      appointment.id === id ? { ...appointment, status } : appointment
    ));
  }
}

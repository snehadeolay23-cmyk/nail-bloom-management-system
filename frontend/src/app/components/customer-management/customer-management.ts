import { Component, computed, HostListener, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  type BookingPreset,
  type CustomerRecord,
  NailBloomApiService,
} from '../../services/nail-bloom-api.service';
import { ConfirmDialog } from '../ui/confirm-dialog.component';
import { DialogFocusDirective } from '../ui/dialog-focus.directive';
import { LucideIcon } from '../ui/lucide-icon.component';
import { StatusBadge } from '../ui/status-badge.component';

@Component({
  selector: 'app-customer-management',
  standalone: true,
  imports: [ReactiveFormsModule, LucideIcon, StatusBadge, ConfirmDialog, DialogFocusDirective],
  templateUrl: './customer-management.html',
  styleUrl: './customer-management.scss'
})
export class CustomerManagement {
  protected readonly api = inject(NailBloomApiService);
  private readonly fb = inject(FormBuilder);

  readonly externalSearch = input('');
  readonly bookForCustomer = output<BookingPreset>();

  protected readonly searchTerm = signal('');
  protected readonly segmentFilter = signal<'all' | 'returning' | 'new'>('all');
  protected readonly formOpen = signal(false);
  protected readonly editingCustomer = signal<CustomerRecord | null>(null);
  protected readonly profileCustomer = signal<CustomerRecord | null>(null);
  protected readonly deleteTarget = signal<CustomerRecord | null>(null);
  protected readonly formError = signal<string | null>(null);
  protected readonly selectedPreferred = signal<string[]>([]);

  protected readonly customerForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.minLength(7)]],
    notes: [''],
  });

  constructor() {
    this.customerForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.formError()) {
        this.formError.set(null);
      }
    });
  }

  protected readonly filteredCustomers = computed(() => {
    const query = (this.searchTerm() || this.externalSearch()).trim().toLowerCase();
    const segment = this.segmentFilter();
    return this.api.customers()
      .filter((c) => {
        if (segment === 'returning') return c.appointmentCount >= 2;
        if (segment === 'new') return c.appointmentCount <= 1;
        return true;
      })
      .filter((c) => {
        if (!query) return true;
        return [c.fullName, c.email, c.phone, c.notes, ...c.preferredServices]
          .some((v) => v.toLowerCase().includes(query));
      })
      .sort((a, b) => b.totalSpent - a.totalSpent || a.fullName.localeCompare(b.fullName));
  });

  protected readonly returningCount = computed(() =>
    this.api.customers().filter((c) => c.appointmentCount >= 2).length
  );

  protected readonly totalClientSpend = computed(() =>
    this.api.customers().reduce((sum, c) => sum + c.totalSpent, 0)
  );

  protected readonly profileAppointments = computed(() => {
    const customer = this.profileCustomer();
    if (!customer) return [];
    return this.api.appointments()
      .filter((a) => a.customerId === customer.id)
      .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());
  });

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.deleteTarget()) {
      this.deleteTarget.set(null);
    } else if (this.formOpen()) {
      this.closeForm();
    } else if (this.profileCustomer()) {
      this.profileCustomer.set(null);
    }
  }

  protected setSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }

  protected setSegment(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.segmentFilter.set(event.target.value as 'all' | 'returning' | 'new');
    }
  }

  protected openCreate(): void {
    this.editingCustomer.set(null);
    this.formError.set(null);
    this.selectedPreferred.set([]);
    this.customerForm.reset({ fullName: '', email: '', phone: '', notes: '' });
    this.formOpen.set(true);
  }

  protected openEdit(customer: CustomerRecord): void {
    this.editingCustomer.set(customer);
    this.formError.set(null);
    this.selectedPreferred.set([...customer.preferredServices]);
    this.customerForm.reset({
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      notes: customer.notes ?? '',
    });
    this.formOpen.set(true);
  }

  protected closeForm(): void {
    this.formOpen.set(false);
    this.editingCustomer.set(null);
    this.formError.set(null);
  }

  protected togglePreferredService(serviceName: string): void {
    this.selectedPreferred.update((current) =>
      current.includes(serviceName)
        ? current.filter((item) => item !== serviceName)
        : [...current, serviceName]
    );
  }

  protected async saveCustomer(): Promise<void> {
    if (this.customerForm.invalid) {
      this.customerForm.markAllAsTouched();
      this.formError.set('Please complete all required client details.');
      return;
    }

    const raw = this.customerForm.getRawValue();
    const payload = {
      fullName: raw.fullName.trim(),
      email: raw.email.trim(),
      phone: raw.phone.trim(),
      preferredServices: this.selectedPreferred(),
      notes: raw.notes.trim(),
    };

    try {
      const editing = this.editingCustomer();
      if (editing) {
        const updated = await this.api.updateCustomer(editing.id, payload);
        if (this.profileCustomer()?.id === editing.id) {
          this.profileCustomer.set(updated);
        }
      } else {
        await this.api.createCustomer(payload);
      }
      this.closeForm();
    } catch (err) {
      this.formError.set(err instanceof Error ? err.message : 'Unable to save client.');
    }
  }

  protected async confirmDelete(): Promise<void> {
    const target = this.deleteTarget();
    if (!target) return;
    try {
      await this.api.deleteCustomer(target.id);
      if (this.profileCustomer()?.id === target.id) {
        this.profileCustomer.set(null);
      }
    } finally {
      this.deleteTarget.set(null);
    }
  }

  protected bookVisit(customer: CustomerRecord): void {
    this.profileCustomer.set(null);
    this.bookForCustomer.emit({
      customerId: customer.id,
      serviceName: customer.preferredServices[0],
      notes: customer.notes ? `Client preference: ${customer.notes}` : undefined,
    });
  }

  protected initials(name: string): string {
    return name.split(' ').map((p) => p[0] ?? '').join('').slice(0, 2).toUpperCase();
  }

  protected formatDate(iso: string | null): string {
    if (!iso) return 'No visits yet';
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  protected formatDateTime(iso: string): string {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
}

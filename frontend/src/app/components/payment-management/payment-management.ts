import { Component, computed, HostListener, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  NailBloomApiService,
  type PaymentMethod,
  type PaymentRecord,
  type PaymentStatus,
} from '../../services/nail-bloom-api.service';
import { DialogFocusDirective } from '../ui/dialog-focus.directive';
import { LucideIcon } from '../ui/lucide-icon.component';
import { StatusBadge } from '../ui/status-badge.component';

@Component({
  selector: 'app-payment-management',
  standalone: true,
  imports: [ReactiveFormsModule, LucideIcon, StatusBadge, DialogFocusDirective],
  templateUrl: './payment-management.html',
  styleUrl: './payment-management.scss'
})
export class PaymentManagement {
  protected readonly api = inject(NailBloomApiService);
  private readonly fb = inject(FormBuilder);

  readonly externalSearch = input('');

  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal<'ALL' | PaymentStatus>('ALL');
  protected readonly methodFilter = signal<'ALL' | PaymentMethod>('ALL');
  protected readonly editingPayment = signal<PaymentRecord | null>(null);
  protected readonly formError = signal<string | null>(null);

  protected readonly paymentForm = this.fb.nonNullable.group({
    paymentStatus: ['PAID' as PaymentStatus, Validators.required],
    paidAmount: [0, [Validators.required, Validators.min(0)]],
    paymentMethod: ['UPI' as PaymentMethod, Validators.required],
    notes: [''],
  });

  constructor() {
    this.paymentForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.formError()) {
        this.formError.set(null);
      }
    });
  }

  protected readonly filteredPayments = computed(() => {
    const query = (this.searchTerm() || this.externalSearch()).trim().toLowerCase();
    const status = this.statusFilter();
    const method = this.methodFilter();

    return this.api.payments()
      .filter((p) => status === 'ALL' || p.paymentStatus === status)
      .filter((p) => method === 'ALL' || p.paymentMethod === method)
      .filter((p) => {
        if (!query) return true;
        return [p.customerName, p.serviceName, p.paymentMethod, p.paymentStatus, p.notes]
          .some((v) => v.toLowerCase().includes(query));
      });
  });

  protected readonly totalBilled = computed(() =>
    this.api.payments().reduce((sum, p) => sum + p.totalAmount, 0)
  );

  protected readonly totalPaid = computed(() =>
    this.api.payments().reduce((sum, p) => sum + p.paidAmount, 0)
  );

  protected readonly totalPending = computed(() =>
    this.api.payments().reduce((sum, p) => sum + p.pendingAmount, 0)
  );

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.editingPayment()) {
      this.closeEditor();
    }
  }

  protected setSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }

  protected setStatusFilter(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.statusFilter.set(event.target.value as 'ALL' | PaymentStatus);
    }
  }

  protected setMethodFilter(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.methodFilter.set(event.target.value as 'ALL' | PaymentMethod);
    }
  }

  protected openEditor(payment: PaymentRecord): void {
    this.editingPayment.set(payment);
    this.formError.set(null);
    this.paymentForm.reset({
      paymentStatus: payment.paymentStatus,
      paidAmount: payment.paidAmount,
      paymentMethod: payment.paymentMethod,
      notes: payment.notes ?? '',
    });
  }

  protected onStatusChange(): void {
    const payment = this.editingPayment();
    if (!payment) return;
    const status = this.paymentForm.controls.paymentStatus.value;
    if (status === 'PAID') {
      this.paymentForm.controls.paidAmount.setValue(payment.totalAmount);
    } else if (status === 'UNPAID') {
      this.paymentForm.controls.paidAmount.setValue(0);
    }
  }

  protected closeEditor(): void {
    this.editingPayment.set(null);
    this.formError.set(null);
  }

  protected async savePayment(): Promise<void> {
    const payment = this.editingPayment();
    if (!payment) return;
    if (this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      this.formError.set('Enter a valid payment amount.');
      return;
    }

    const raw = this.paymentForm.getRawValue();
    try {
      await this.api.updatePayment(payment.id, {
        paymentStatus: raw.paymentStatus,
        paidAmount: Number(raw.paidAmount),
        paymentMethod: raw.paymentMethod,
        notes: raw.notes.trim(),
      });
      this.closeEditor();
    } catch (err) {
      this.formError.set(err instanceof Error ? err.message : 'Unable to record payment.');
    }
  }

  protected remainingPreview(total: number): number {
    return Math.max(0, total - (Number(this.paymentForm.controls.paidAmount.value) || 0));
  }

  protected formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
}

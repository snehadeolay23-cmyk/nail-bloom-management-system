import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';

export type ApiAppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type PaymentStatus = 'PAID' | 'PARTIAL' | 'UNPAID';
export type PaymentMethod = 'UPI' | 'CARD' | 'CASH' | 'BANK_TRANSFER';

export interface CustomerRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  preferredServices: string[];
  notes: string;
  appointmentCount: number;
  totalSpent: number;
  lastVisit: string | null;
}

export interface CustomerPayload {
  fullName: string;
  email: string;
  phone: string;
  preferredServices?: string[];
  notes?: string;
}

export interface NailServiceRecord {
  id: string;
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  price: number;
  active: boolean;
  availability: string;
  imageUrl: string;
}

export interface NailServicePayload {
  name: string;
  category?: string;
  description?: string;
  durationMinutes: number;
  price: number;
  active?: boolean;
  availability?: string;
  imageUrl?: string;
}

export interface StaffRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  active: boolean;
}

export interface AvailabilityRecord {
  id: string;
  staffId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

export interface AppointmentRecord {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  staffId: string;
  staffName: string;
  startAt: string;
  endAt: string;
  status: ApiAppointmentStatus;
  notes: string | null;
  paymentId: string | null;
  paymentStatus: PaymentStatus;
  paidAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
}

export interface AppointmentPayload {
  customerId: string;
  serviceId: string;
  staffId: string;
  startAt: string;
  status: ApiAppointmentStatus;
  notes?: string | null;
  paymentStatus?: PaymentStatus;
  paidAmount?: number;
  paymentMethod?: PaymentMethod;
}

export interface PaymentRecord {
  id: string;
  appointmentId: string;
  customerId: string;
  customerName: string;
  serviceName: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionDate: string;
  notes: string;
}

export interface ToastNotification {
  id: number;
  kind: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}

export interface BookingPreset {
  serviceId?: string;
  serviceName?: string;
  staffId?: string;
  staffName?: string;
  customerId?: string;
  notes?: string;
}

@Injectable({ providedIn: 'root' })
export class NailBloomApiService {
  private readonly http = inject(HttpClient);
  private nextToastId = 1;

  readonly customers = signal<CustomerRecord[]>([]);
  readonly services = signal<NailServiceRecord[]>([]);
  readonly staff = signal<StaffRecord[]>([]);
  readonly availabilities = signal<AvailabilityRecord[]>([]);
  readonly appointments = signal<AppointmentRecord[]>([]);
  readonly payments = signal<PaymentRecord[]>([]);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly toasts = signal<ToastNotification[]>([]);

  readonly activeServices = computed(() =>
    this.services().filter((service) => service.active)
  );

  readonly activeStaff = computed(() =>
    this.staff().filter((member) => member.active)
  );

  async loadAll(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const data = await firstValueFrom(
        forkJoin({
          customers: this.http.get<CustomerRecord[]>('/api/customers'),
          services: this.http.get<NailServiceRecord[]>('/api/services'),
          staff: this.http.get<StaffRecord[]>('/api/staff'),
          availabilities: this.http.get<AvailabilityRecord[]>('/api/availability'),
          appointments: this.http.get<AppointmentRecord[]>('/api/appointments'),
          payments: this.http.get<PaymentRecord[]>('/api/payments'),
        })
      );
      this.customers.set(data.customers);
      this.services.set(data.services);
      this.staff.set(data.staff);
      this.availabilities.set(data.availabilities);
      this.appointments.set(data.appointments);
      this.payments.set(data.payments);
    } catch (error) {
      this.loadError.set(this.extractMessage(error, 'Unable to load Nail Bloom studio records.'));
    } finally {
      this.loading.set(false);
    }
  }

  async createAppointment(payload: AppointmentPayload): Promise<AppointmentRecord> {
    this.saving.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<AppointmentRecord>('/api/appointments', payload)
      );
      await this.refreshOperationalData();
      this.notify('success', 'Appointment scheduled', `${created.customerName} · ${created.serviceName}`);
      return created;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not schedule appointment.');
      this.notify('error', 'Booking error', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async updateAppointment(id: string, payload: AppointmentPayload): Promise<AppointmentRecord> {
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.put<AppointmentRecord>(`/api/appointments/${id}`, payload)
      );
      await this.refreshOperationalData();
      this.notify('success', 'Appointment updated', `${updated.customerName} · ${updated.serviceName}`);
      return updated;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not update appointment.');
      this.notify('error', 'Update failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async changeAppointmentStatus(id: string, status: ApiAppointmentStatus): Promise<void> {
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.patch<AppointmentRecord>(`/api/appointments/${id}/status`, { status })
      );
      await this.refreshOperationalData();
      this.notify('success', 'Status updated', `${updated.customerName} marked as ${this.formatStatusLabel(status)}`);
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not update appointment status.');
      this.notify('error', 'Status update failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async deleteAppointment(id: string): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.http.delete<void>(`/api/appointments/${id}`));
      await this.refreshOperationalData();
      this.notify('success', 'Appointment removed', 'The booking was removed from your schedule.');
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not delete appointment.');
      this.notify('error', 'Delete failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async createCustomer(payload: CustomerPayload): Promise<CustomerRecord> {
    this.saving.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<CustomerRecord>('/api/customers', payload)
      );
      await this.refreshOperationalData();
      this.notify('success', 'Client added', `${created.fullName} was added to your directory.`);
      return created;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not add client.');
      this.notify('error', 'Client save failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async updateCustomer(id: string, payload: CustomerPayload): Promise<CustomerRecord> {
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.put<CustomerRecord>(`/api/customers/${id}`, payload)
      );
      await this.refreshOperationalData();
      this.notify('success', 'Client profile updated', updated.fullName);
      return updated;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not update client.');
      this.notify('error', 'Update failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async deleteCustomer(id: string): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.http.delete<void>(`/api/customers/${id}`));
      await this.refreshOperationalData();
      this.notify('success', 'Client deleted', 'The client record was removed.');
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not delete client.');
      this.notify('error', 'Cannot delete client', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async createService(payload: NailServicePayload): Promise<NailServiceRecord> {
    this.saving.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<NailServiceRecord>('/api/services', payload)
      );
      await this.refreshOperationalData();
      this.notify('success', 'Service added', `${created.name} is now in your studio menu.`);
      return created;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not create service.');
      this.notify('error', 'Service save failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async updateService(id: string, payload: NailServicePayload): Promise<NailServiceRecord> {
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.put<NailServiceRecord>(`/api/services/${id}`, payload)
      );
      await this.refreshOperationalData();
      this.notify('success', 'Service updated', updated.name);
      return updated;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not update service.');
      this.notify('error', 'Update failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async deleteService(id: string): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.http.delete<void>(`/api/services/${id}`));
      await this.refreshOperationalData();
      this.notify('success', 'Service removed', 'The service was removed from your menu.');
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not delete service.');
      this.notify('error', 'Cannot delete service', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async updatePayment(
    id: string,
    payload: { paidAmount?: number; paymentStatus?: PaymentStatus; paymentMethod?: PaymentMethod; notes?: string }
  ): Promise<PaymentRecord> {
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.patch<PaymentRecord>(`/api/payments/${id}`, payload)
      );
      await this.refreshOperationalData();
      this.notify('success', 'Payment recorded', `${updated.customerName} · ${this.formatPaymentLabel(updated.paymentStatus)}`);
      return updated;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not update payment.');
      this.notify('error', 'Payment update failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  notify(kind: ToastNotification['kind'], title: string, detail?: string): void {
    const id = this.nextToastId++;
    this.toasts.update((items) => [...items, { id, kind, title, detail }]);
    setTimeout(() => this.dismissToast(id), 4500);
  }

  dismissToast(id: number): void {
    this.toasts.update((items) => items.filter((item) => item.id !== id));
  }

  formatStatusLabel(status: ApiAppointmentStatus): string {
    switch (status) {
      case 'CONFIRMED': return 'Confirmed';
      case 'PENDING': return 'Pending';
      case 'IN_PROGRESS': return 'In progress';
      case 'COMPLETED': return 'Completed';
      case 'CANCELLED': return 'Cancelled';
      case 'NO_SHOW': return 'No-show';
    }
  }

  formatPaymentLabel(status: PaymentStatus): string {
    switch (status) {
      case 'PAID': return 'Paid';
      case 'PARTIAL': return 'Partial';
      case 'UNPAID': return 'Unpaid';
    }
  }

  formatMethodLabel(method: PaymentMethod): string {
    switch (method) {
      case 'UPI': return 'UPI';
      case 'CARD': return 'Card';
      case 'CASH': return 'Cash';
      case 'BANK_TRANSFER': return 'Bank Transfer';
    }
  }

  private async refreshOperationalData(): Promise<void> {
    const data = await firstValueFrom(
      forkJoin({
        customers: this.http.get<CustomerRecord[]>('/api/customers'),
        services: this.http.get<NailServiceRecord[]>('/api/services'),
        appointments: this.http.get<AppointmentRecord[]>('/api/appointments'),
        payments: this.http.get<PaymentRecord[]>('/api/payments'),
      })
    );
    this.customers.set(data.customers);
    this.services.set(data.services);
    this.appointments.set(data.appointments);
    this.payments.set(data.payments);
  }

  private extractMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { message?: string; fieldErrors?: Record<string, string> } | null;
      if (body?.fieldErrors && Object.keys(body.fieldErrors).length > 0) {
        const firstField = Object.entries(body.fieldErrors)[0];
        return `${firstField[0]}: ${firstField[1]}`;
      }
      if (body?.message) return body.message;
    }
    return fallback;
  }
}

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

export type ClientWorkCategory =
  | 'Gel Art'
  | 'Soft Gel'
  | 'Poly Gel'
  | 'Bridal'
  | 'Chrome'
  | 'Nail Care';

export interface ClientWorkRecord {
  id: string;
  title: string;
  category: ClientWorkCategory;
  artistName: string;
  clientName: string;
  serviceName: string;
  nailShape: string;
  shadeNotes: string;
  caption: string;
  capturedDate: string;
  imageUrl: string;
  isUploaded: boolean;
  createdAt: string;
}

export interface CreateClientWorkPayload {
  title: string;
  category: ClientWorkCategory;
  artistName: string;
  clientName?: string;
  serviceName?: string;
  nailShape?: string;
  shadeNotes?: string;
  caption?: string;
  capturedDate?: string;
  imageDataUrl: string;
}

export type ReviewViewerMode = 'author' | 'other';

export interface StudioReviewRecord {
  id: string;
  authorName: string;
  serviceName: string;
  artistName: string;
  rating: number;
  headline: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  canEdit: boolean;
}

export interface StudioReviewPayload {
  authorName: string;
  serviceName?: string;
  artistName?: string;
  rating: number;
  headline?: string;
  comment: string;
}

export interface ReviewsFeedResponse {
  viewerMode: ReviewViewerMode;
  reviews: StudioReviewRecord[];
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
  private readonly toastTimers = new Map<number, ReturnType<typeof setTimeout>>();

  readonly customers = signal<CustomerRecord[]>([]);
  readonly services = signal<NailServiceRecord[]>([]);
  readonly staff = signal<StaffRecord[]>([]);
  readonly availabilities = signal<AvailabilityRecord[]>([]);
  readonly appointments = signal<AppointmentRecord[]>([]);
  readonly payments = signal<PaymentRecord[]>([]);
  readonly clientWorks = signal<ClientWorkRecord[]>([]);
  readonly reviews = signal<StudioReviewRecord[]>([]);
  readonly reviewViewerMode = signal<ReviewViewerMode>('author');

  readonly loading = signal(false);
  readonly refreshing = signal(false);
  readonly saving = signal(false);
  readonly busyIds = signal<Record<string, boolean>>({});
  readonly loadError = signal<string | null>(null);
  readonly toasts = signal<ToastNotification[]>([]);

  isBusy(id: string): boolean {
    return Boolean(this.busyIds()[id]);
  }

  private setBusy(id: string, busy: boolean): void {
    this.busyIds.update((prev) => {
      if (busy) return { ...prev, [id]: true };
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  readonly activeServices = computed(() =>
    this.services().filter((service) => service.active)
  );

  readonly activeStaff = computed(() =>
    this.staff().filter((member) => member.active)
  );

  readonly studioRatingSummary = computed(() => {
    const items = this.reviews();
    const total = items.length;
    if (total === 0) {
      return {
        average: 5,
        total: 0,
        distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0, pct: 0 })),
      };
    }
    const sum = items.reduce((acc, item) => acc + item.rating, 0);
    const average = Math.round((sum / total) * 10) / 10;
    const distribution = [5, 4, 3, 2, 1].map((stars) => {
      const count = items.filter((item) => item.rating === stars).length;
      return { stars, count, pct: Math.round((count / total) * 100) };
    });
    return { average, total, distribution };
  });

  async loadAll(manual = false): Promise<void> {
    if (manual) {
      this.refreshing.set(true);
    } else {
      this.loading.set(true);
    }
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
          clientWorks: this.http.get<ClientWorkRecord[]>('/api/client-works'),
          reviewsFeed: this.http.get<ReviewsFeedResponse>('/api/reviews'),
        })
      );
      this.customers.set(data.customers);
      this.services.set(data.services);
      this.staff.set(data.staff);
      this.availabilities.set(data.availabilities);
      this.appointments.set(data.appointments);
      this.payments.set(data.payments);
      this.clientWorks.set(data.clientWorks);
      this.reviews.set(data.reviewsFeed.reviews);
      this.reviewViewerMode.set(data.reviewsFeed.viewerMode);
      if (manual) {
        this.notify('info', 'Studio records synced', 'All schedules, clients, and portfolio items are up to date.');
      }
    } catch (error) {
      this.loadError.set(this.extractMessage(error, 'Unable to load Nail Bloom studio records.'));
    } finally {
      this.loading.set(false);
      this.refreshing.set(false);
    }
  }

  async createAppointment(payload: AppointmentPayload): Promise<AppointmentRecord> {
    this.saving.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<AppointmentRecord>('/api/appointments', payload)
      );
      this.appointments.update((list) => [...list, created]);
      void this.refreshOperationalData();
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
      this.appointments.update((list) => list.map((item) => (item.id === id ? updated : item)));
      void this.refreshOperationalData();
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
    const prev = this.appointments();
    const existing = prev.find((item) => item.id === id);
    this.setBusy(id, true);
    if (existing) {
      this.appointments.update((list) =>
        list.map((item) => (item.id === id ? { ...item, status } : item))
      );
    }
    try {
      const updated = await firstValueFrom(
        this.http.patch<AppointmentRecord>(`/api/appointments/${id}/status`, { status })
      );
      this.appointments.update((list) => list.map((item) => (item.id === id ? updated : item)));
      void this.refreshOperationalData();
      this.notify('success', 'Status updated', `${updated.customerName} marked as ${this.formatStatusLabel(status)}`);
    } catch (error) {
      this.appointments.set(prev);
      const msg = this.extractMessage(error, 'Could not update appointment status.');
      this.notify('error', 'Status update failed', msg);
      throw new Error(msg);
    } finally {
      this.setBusy(id, false);
    }
  }

  async deleteAppointment(id: string): Promise<void> {
    this.saving.set(true);
    this.setBusy(id, true);
    try {
      await firstValueFrom(this.http.delete<void>(`/api/appointments/${id}`));
      this.appointments.update((list) => list.filter((item) => item.id !== id));
      this.payments.update((list) => list.filter((p) => p.appointmentId !== id));
      void this.refreshOperationalData();
      this.notify('success', 'Appointment removed', 'The booking was removed from your schedule.');
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not delete appointment.');
      this.notify('error', 'Delete failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
      this.setBusy(id, false);
    }
  }

  async createCustomer(payload: CustomerPayload): Promise<CustomerRecord> {
    this.saving.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<CustomerRecord>('/api/customers', payload)
      );
      this.customers.update((list) => [created, ...list]);
      void this.refreshOperationalData();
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
      this.customers.update((list) => list.map((item) => (item.id === id ? updated : item)));
      void this.refreshOperationalData();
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
      this.customers.update((list) => list.filter((item) => item.id !== id));
      void this.refreshOperationalData();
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
      this.services.update((list) => [...list, created]);
      void this.refreshOperationalData();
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

  async updateService(id: string, payload: NailServicePayload, optimistic = false): Promise<NailServiceRecord> {
    const prev = this.services();
    if (optimistic) {
      this.setBusy(id, true);
      this.services.update((list) =>
        list.map((item) =>
          item.id === id ? { ...item, ...payload, active: payload.active ?? item.active } : item
        )
      );
    } else {
      this.saving.set(true);
    }
    try {
      const updated = await firstValueFrom(
        this.http.put<NailServiceRecord>(`/api/services/${id}`, payload)
      );
      this.services.update((list) => list.map((item) => (item.id === id ? updated : item)));
      void this.refreshOperationalData();
      this.notify(
        'success',
        optimistic ? (updated.active ? 'Service activated' : 'Service deactivated') : 'Service updated',
        updated.name
      );
      return updated;
    } catch (error) {
      if (optimistic) {
        this.services.set(prev);
      }
      const msg = this.extractMessage(error, 'Could not update service.');
      this.notify('error', 'Update failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
      this.setBusy(id, false);
    }
  }

  async deleteService(id: string): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.http.delete<void>(`/api/services/${id}`));
      this.services.update((list) => list.filter((item) => item.id !== id));
      void this.refreshOperationalData();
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
      this.payments.update((list) => list.map((item) => (item.id === id ? updated : item)));
      void this.refreshOperationalData();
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

  async createClientWork(payload: CreateClientWorkPayload): Promise<ClientWorkRecord> {
    this.saving.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<ClientWorkRecord>('/api/client-works', payload)
      );
      this.clientWorks.update((items) => [created, ...items]);
      this.notify('success', 'Client work published', `${created.title} added to the studio library.`);
      return created;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not upload client work.');
      this.notify('error', 'Upload failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async deleteClientWork(id: string): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.http.delete<void>(`/api/client-works/${id}`));
      this.clientWorks.update((items) => items.filter((item) => item.id !== id));
      this.notify('success', 'Work removed', 'The photo was removed from the client work library.');
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not remove client work.');
      this.notify('error', 'Delete failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async setReviewViewerMode(viewerMode: ReviewViewerMode): Promise<void> {
    this.saving.set(true);
    try {
      const feed = await firstValueFrom(
        this.http.post<ReviewsFeedResponse>(
          '/api/reviews/viewer',
          { viewerMode },
          { headers: { 'X-Requested-With': 'XMLHttpRequest' } }
        )
      );
      this.reviewViewerMode.set(feed.viewerMode);
      this.reviews.set(feed.reviews);
      this.notify(
        'info',
        feed.viewerMode === 'other' ? 'Read-only customer view' : 'Author view active',
        feed.viewerMode === 'other'
          ? 'Previewing how other customers see all reviews as read-only.'
          : 'You can edit or remove the reviews you added.'
      );
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not switch customer view.');
      this.notify('error', 'View switch failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async createReview(payload: StudioReviewPayload): Promise<StudioReviewRecord> {
    this.saving.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<StudioReviewRecord>('/api/reviews', payload, {
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
        })
      );
      this.reviewViewerMode.set('author');
      this.reviews.update((items) => [created, ...items]);
      this.notify('success', 'Review published', 'Thank you for rating Nail Bloom Studio.');
      return created;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not publish your review.');
      this.notify('error', 'Review failed', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async updateReview(id: string, payload: StudioReviewPayload): Promise<StudioReviewRecord> {
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.put<StudioReviewRecord>(`/api/reviews/${id}`, payload, {
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
        })
      );
      this.reviews.update((items) => items.map((item) => (item.id === id ? updated : item)));
      this.notify('success', 'Review updated', 'Your changes have been saved.');
      return updated;
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not update this review.');
      this.notify('error', 'Edit restricted', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  async deleteReview(id: string): Promise<void> {
    this.saving.set(true);
    try {
      await firstValueFrom(
        this.http.delete<void>(`/api/reviews/${id}`, {
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
        })
      );
      this.reviews.update((items) => items.filter((item) => item.id !== id));
      this.notify('success', 'Review removed', 'Your review was removed.');
    } catch (error) {
      const msg = this.extractMessage(error, 'Could not remove this review.');
      this.notify('error', 'Delete restricted', msg);
      throw new Error(msg);
    } finally {
      this.saving.set(false);
    }
  }

  notify(kind: ToastNotification['kind'], title: string, detail?: string): void {
    const id = this.nextToastId++;
    this.toasts.update((items) => [...items.slice(-3), { id, kind, title, detail }]);
    this.scheduleToastDismiss(id, 4500);
  }

  pauseToast(id: number): void {
    const timer = this.toastTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.toastTimers.delete(id);
    }
  }

  resumeToast(id: number): void {
    if (this.toasts().some((t) => t.id === id)) {
      this.scheduleToastDismiss(id, 2500);
    }
  }

  dismissToast(id: number): void {
    this.pauseToast(id);
    this.toasts.update((items) => items.filter((item) => item.id !== id));
  }

  private scheduleToastDismiss(id: number, delayMs: number): void {
    this.pauseToast(id);
    const timer = setTimeout(() => {
      this.toastTimers.delete(id);
      this.toasts.update((items) => items.filter((item) => item.id !== id));
    }, delayMs);
    this.toastTimers.set(id, timer);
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
    try {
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
    } catch {
      // Background sync failure keeps already-applied local mutation intact
    }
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

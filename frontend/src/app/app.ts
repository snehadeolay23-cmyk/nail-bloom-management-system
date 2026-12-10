import { Component, computed, ElementRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { AdminSidebar } from './components/admin-sidebar/admin-sidebar';
import { AppointmentManagement } from './components/appointment-management/appointment-management';
import { CustomerManagement } from './components/customer-management/customer-management';
import { PaymentManagement } from './components/payment-management/payment-management';
import { RevenueChart } from './components/revenue-chart/revenue-chart';
import { ServiceManagement } from './components/service-management/service-management';
import { StatCard } from './components/stat-card/stat-card';
import { StudioPortfolio } from './components/studio-portfolio/studio-portfolio';
import { LucideIcon } from './components/ui/lucide-icon.component';
import { StatusBadge } from './components/ui/status-badge.component';
import { ToastContainer } from './components/ui/toast-container.component';
import { type BookingPreset, NailBloomApiService } from './services/nail-bloom-api.service';

const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    AdminSidebar,
    AppointmentManagement,
    CustomerManagement,
    ServiceManagement,
    PaymentManagement,
    RevenueChart,
    StatCard,
    StudioPortfolio,
    LucideIcon,
    StatusBadge,
    ToastContainer,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  protected readonly api = inject(NailBloomApiService);

  protected readonly sidebarOpen = signal(false);
  protected readonly activeSection = signal('Overview');
  protected readonly appointmentView = signal<'list' | 'calendar'>('list');
  protected readonly globalSearch = signal('');
  protected readonly notificationsOpen = signal(false);
  protected readonly profileMenuOpen = signal(false);
  protected readonly prefilledBooking = signal<BookingPreset | null>(null);

  protected readonly todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // Live Overview KPIs computed from API data
  protected readonly todaysAppointments = computed(() => {
    const now = new Date();
    return this.api.appointments().filter((a) => isSameDay(new Date(a.startAt), now));
  });

  protected readonly monthlyRevenue = computed(() => {
    const now = new Date();
    return this.api.payments()
      .filter((p) => {
        const d = new Date(p.transactionDate);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, p) => sum + p.paidAmount, 0);
  });

  protected readonly pendingPaymentsAmount = computed(() =>
    this.api.payments().reduce((sum, p) => sum + p.pendingAmount, 0)
  );

  protected readonly pendingPaymentsCount = computed(() =>
    this.api.payments().filter((p) => p.pendingAmount > 0).length
  );

  protected readonly completedAppointmentsCount = computed(() =>
    this.api.appointments().filter((a) => a.status === 'COMPLETED').length
  );

  protected readonly cancelledAppointmentsCount = computed(() =>
    this.api.appointments().filter((a) => a.status === 'CANCELLED' || a.status === 'NO_SHOW').length
  );

  protected readonly activeBookingsCount = computed(() =>
    this.api.appointments().filter(
      (a) => a.status === 'CONFIRMED' || a.status === 'PENDING' || a.status === 'IN_PROGRESS'
    ).length
  );

  protected readonly statusBreakdown = computed(() => {
    const all = this.api.appointments();
    const total = all.length || 1;
    const confirmed = all.filter((a) => a.status === 'CONFIRMED' || a.status === 'IN_PROGRESS').length;
    const pending = all.filter((a) => a.status === 'PENDING').length;
    const completed = all.filter((a) => a.status === 'COMPLETED').length;
    const cancelled = all.filter((a) => a.status === 'CANCELLED' || a.status === 'NO_SHOW').length;

    return [
      { label: 'Confirmed & Active', count: confirmed, pct: Math.round((confirmed / total) * 100), tone: 'sage' },
      { label: 'Pending Approval', count: pending, pct: Math.round((pending / total) * 100), tone: 'gold' },
      { label: 'Completed Visits', count: completed, pct: Math.round((completed / total) * 100), tone: 'plum' },
      { label: 'Cancelled / No-show', count: cancelled, pct: Math.round((cancelled / total) * 100), tone: 'muted' },
    ];
  });

  protected readonly upcomingAppointments = computed(() => {
    const nowMs = Date.now() - 3600_000;
    const query = this.globalSearch().trim().toLowerCase();

    return this.api.appointments()
      .filter((a) => a.status !== 'CANCELLED' && a.status !== 'COMPLETED' && a.status !== 'NO_SHOW')
      .filter((a) => new Date(a.startAt).getTime() >= nowMs)
      .filter((a) => !query || [a.customerName, a.serviceName, a.staffName].some((v) => v.toLowerCase().includes(query)))
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
      .slice(0, 5);
  });

  protected readonly nextAppointment = computed(() => this.upcomingAppointments()[0] ?? null);

  protected readonly recentCustomerActivity = computed(() => {
    const query = this.globalSearch().trim().toLowerCase();
    return [...this.api.customers()]
      .filter((c) => !query || c.fullName.toLowerCase().includes(query) || c.email.toLowerCase().includes(query))
      .sort((a, b) => {
        const ta = a.lastVisit ? new Date(a.lastVisit).getTime() : 0;
        const tb = b.lastVisit ? new Date(b.lastVisit).getTime() : 0;
        return tb - ta;
      })
      .slice(0, 4);
  });

  protected readonly popularServices = computed(() => {
    const counts = new Map<string, number>();
    for (const appt of this.api.appointments()) {
      if (appt.status === 'CANCELLED') continue;
      counts.set(appt.serviceId, (counts.get(appt.serviceId) ?? 0) + 1);
    }

    return [...this.api.services()]
      .map((svc) => ({
        ...svc,
        bookings: counts.get(svc.id) ?? 0,
      }))
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 4);
  });

  protected readonly notifications = computed(() => {
    const items: Array<{ id: string; title: string; detail: string; target: string }> = [];
    for (const appt of this.api.appointments().filter((a) => a.status === 'PENDING').slice(0, 3)) {
      items.push({
        id: `appt-${appt.id}`,
        title: `Pending booking: ${appt.customerName}`,
        detail: `${appt.serviceName} · ${this.formatDateTime(appt.startAt)}`,
        target: 'Appointments',
      });
    }
    for (const pay of this.api.payments().filter((p) => p.pendingAmount > 0).slice(0, 3)) {
      items.push({
        id: `pay-${pay.id}`,
        title: `Balance due: ₹${pay.pendingAmount.toLocaleString('en-IN')}`,
        detail: `${pay.customerName} · ${pay.serviceName}`,
        target: 'Payments',
      });
    }
    return items;
  });

  ngOnInit(): void {
    void this.api.loadAll();
  }

  @HostListener('document:keydown', ['$event'])
  protected handleGlobalKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.sidebarOpen.set(false);
      this.notificationsOpen.set(false);
      this.profileMenuOpen.set(false);
      return;
    }

    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const target = event.target as HTMLElement | null;
      const isEditing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);
      if (!isEditing) {
        const searchInput = this.hostEl.nativeElement.querySelector('.topbar-search input');
        if (searchInput instanceof HTMLInputElement) {
          event.preventDefault();
          searchInput.focus();
          searchInput.select();
        }
      }
    }
  }

  @HostListener('document:click', ['$event'])
  protected handleDocumentClick(event: MouseEvent): void {
    if (!this.notificationsOpen() && !this.profileMenuOpen()) return;
    const actionsEl = this.hostEl.nativeElement.querySelector('.topbar-actions');
    if (actionsEl && event.target instanceof Node && !actionsEl.contains(event.target)) {
      this.notificationsOpen.set(false);
      this.profileMenuOpen.set(false);
    }
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  protected closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  protected navigateTo(section: string): void {
    this.notificationsOpen.set(false);
    this.profileMenuOpen.set(false);

    if (section === 'Calendar') {
      this.activeSection.set('Calendar');
      this.appointmentView.set('calendar');
      this.scrollViewportTop();
    } else if (section === 'Appointments') {
      this.activeSection.set('Appointments');
      this.appointmentView.set('list');
      this.scrollViewportTop();
    } else if (section === 'Staff') {
      this.activeSection.set('Services');
      setTimeout(
        () => document.getElementById('studio-staff-schedule')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        90
      );
    } else {
      this.activeSection.set(section);
      this.scrollViewportTop();
    }

    this.closeSidebar();
  }

  protected startNewAppointment(preset: BookingPreset = {}): void {
    this.prefilledBooking.set(preset);
    this.activeSection.set('Appointments');
    this.appointmentView.set('list');
    this.closeSidebar();
    this.scrollViewportTop();
  }

  protected clearPrefill(): void {
    this.prefilledBooking.set(null);
  }

  protected updateGlobalSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.globalSearch.set(event.target.value);
    }
  }

  protected clearGlobalSearch(): void {
    this.globalSearch.set('');
  }

  protected toggleNotifications(): void {
    this.profileMenuOpen.set(false);
    this.notificationsOpen.update((v) => !v);
  }

  protected toggleProfileMenu(): void {
    this.notificationsOpen.set(false);
    this.profileMenuOpen.update((v) => !v);
  }

  protected refreshStudioData(): void {
    this.profileMenuOpen.set(false);
    void this.api.loadAll(true);
  }

  private scrollViewportTop(): void {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  protected formatDateTime(iso: string): string {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  protected formatTimeOnly(iso: string): string {
    return new Date(iso).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  protected formatDateOnly(iso: string | null): string {
    if (!iso) return 'No visits yet';
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    });
  }
}

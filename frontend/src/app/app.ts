import { Component, computed, HostListener, signal } from '@angular/core';
import { AppointmentManagement } from './components/appointment-management/appointment-management';
import { AdminSidebar } from './components/admin-sidebar/admin-sidebar';
import { RevenueChart } from './components/revenue-chart/revenue-chart';
import { StatCard } from './components/stat-card/stat-card';
import { PortfolioBookingPreset, StudioPortfolio } from './components/studio-portfolio/studio-portfolio';

interface Appointment {
  id: number;
  client: string;
  initials: string;
  email: string;
  service: string;
  time: string;
  staff: string;
  status: string;
  statusTone: string;
  avatarTone: string;
  amount: string;
}

@Component({
  selector: 'app-root',
  imports: [AdminSidebar, AppointmentManagement, RevenueChart, StatCard, StudioPortfolio],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly sidebarOpen = signal(false);
  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal<'All' | 'Pending' | 'Confirmed' | 'In progress'>('All');
  protected readonly activeSection = signal('Portfolio');
  protected readonly appointmentView = signal<'list' | 'calendar'>('list');
  protected readonly portfolioFocus = signal<'top' | 'artists' | 'services'>('top');
  protected readonly prefilledBooking = signal<PortfolioBookingPreset | null>(null);

  protected readonly appointments: Appointment[] = [
    {
      id: 1, client: 'Priya Sharma', initials: 'PS', email: 'priya.s@email.com',
      service: 'Gel polish with nail art', time: '2:30 PM', staff: 'Sneha',
      status: 'In progress', statusTone: 'in-progress', avatarTone: 'rose', amount: '1,200'
    },
    {
      id: 2, client: 'Aanya Mehta', initials: 'AM', email: 'aanya.m@email.com',
      service: 'Soft gel extensions', time: '3:15 PM', staff: 'Riya',
      status: 'Confirmed', statusTone: 'confirmed', avatarTone: 'lavender', amount: '2,500'
    },
    {
      id: 3, client: 'Ishita Kapoor', initials: 'IK', email: 'ishita.k@email.com',
      service: 'Plain gel polish', time: '4:00 PM', staff: 'Sneha',
      status: 'Confirmed', statusTone: 'confirmed', avatarTone: 'peach', amount: '850'
    },
    {
      id: 4, client: 'Mira Patel', initials: 'MP', email: 'mira.p@email.com',
      service: 'Poly gel nails', time: '4:45 PM', staff: 'Riya',
      status: 'Pending', statusTone: 'pending', avatarTone: 'sage', amount: '2,200'
    },
    {
      id: 5, client: 'Tara Khanna', initials: 'TK', email: 'tara.k@email.com',
      service: 'Temporary nail extensions', time: '5:30 PM', staff: 'Sneha',
      status: 'Confirmed', statusTone: 'confirmed', avatarTone: 'gold', amount: '1,800'
    }
  ];

  protected readonly filteredAppointments = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();

    return this.appointments
      .filter((appointment) => status === 'All' || appointment.status === status)
      .filter((appointment) => {
        if (!query) return true;
        return [
          appointment.client,
          appointment.email,
          appointment.service,
          appointment.staff,
          appointment.status
        ].some((value) => value.toLowerCase().includes(query));
      });
  });

  @HostListener('document:keydown.escape')
  protected handleEscapeKey(): void {
    if (this.sidebarOpen()) {
      this.closeSidebar();
    }
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((isOpen) => !isOpen);
  }

  protected closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  protected navigateTo(section: string): void {
    if (section === 'Portfolio') {
      this.activeSection.set('Portfolio');
      this.portfolioFocus.set('top');
    } else if (section === 'Services & pricing') {
      this.activeSection.set('Portfolio');
      this.portfolioFocus.set('services');
      setTimeout(() => document.getElementById('studio-services')?.scrollIntoView({ behavior: 'smooth' }), 60);
    } else if (section === 'Staff members') {
      this.activeSection.set('Portfolio');
      this.portfolioFocus.set('artists');
      setTimeout(() => document.getElementById('studio-artists')?.scrollIntoView({ behavior: 'smooth' }), 60);
    } else if (section === 'Overview' || section === 'Reports' || section === 'Settings') {
      this.activeSection.set('Overview');
    } else if (section === 'Appointments' || section === 'Customers') {
      this.activeSection.set('Appointments');
      this.appointmentView.set('list');
    } else if (section === 'Calendar') {
      this.activeSection.set('Calendar');
      this.appointmentView.set('calendar');
    }

    this.closeSidebar();
  }

  protected bookFromPortfolio(preset: PortfolioBookingPreset): void {
    this.prefilledBooking.set(preset);
    this.activeSection.set('Appointments');
    this.appointmentView.set('list');
  }

  protected clearPrefill(): void {
    this.prefilledBooking.set(null);
  }

  protected cycleStatusFilter(): void {
    const order: Array<'All' | 'Pending' | 'Confirmed' | 'In progress'> = [
      'All',
      'Confirmed',
      'Pending',
      'In progress'
    ];
    const next = order[(order.indexOf(this.statusFilter()) + 1) % order.length];
    this.statusFilter.set(next);
  }

  protected updateSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }
}

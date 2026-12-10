import { Component, input, output } from '@angular/core';
import { LucideIcon, type LucideIconName } from '../ui/lucide-icon.component';

interface NavItem {
  id: string;
  label: string;
  icon: LucideIconName;
}

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  imports: [LucideIcon],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.scss'
})
export class AdminSidebar {
  readonly mobileOpen = input(false);
  readonly activeItem = input('Overview');
  readonly upcomingCount = input(0);
  readonly closeMenu = output<void>();
  readonly navigateTo = output<string>();

  protected readonly navigation: NavItem[] = [
    { id: 'Overview', label: 'Dashboard', icon: 'layout-dashboard' },
    { id: 'Appointments', label: 'Appointments', icon: 'calendar-days' },
    { id: 'Customers', label: 'Customers', icon: 'users' },
    { id: 'Services', label: 'Services', icon: 'hand' },
    { id: 'Payments', label: 'Payments', icon: 'wallet' },
    { id: 'Portfolio', label: 'Studio Portfolio', icon: 'sparkles' }
  ];

  protected readonly secondary: NavItem[] = [
    { id: 'Calendar', label: 'Calendar View', icon: 'calendar-plus' },
    { id: 'Staff', label: 'Artists & Hours', icon: 'circle-user-round' }
  ];

  protected onNavigate(sectionId?: string): void {
    if (sectionId) {
      this.navigateTo.emit(sectionId);
    }
    this.closeMenu.emit();
  }
}

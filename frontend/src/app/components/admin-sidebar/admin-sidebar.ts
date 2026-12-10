import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.scss'
})
export class AdminSidebar {
  readonly mobileOpen = input(false);
  readonly activeItem = input('Overview');
  readonly closeMenu = output<void>();
  readonly navigateTo = output<string>();

  protected readonly navigation = [
    { label: 'Portfolio', icon: '✦' },
    { label: 'Overview', icon: '⌂' },
    { label: 'Appointments', icon: '▦' },
    { label: 'Customers', icon: '♧' },
    { label: 'Services & pricing', icon: '✿' },
    { label: 'Calendar', icon: '▣' },
    { label: 'Reports', icon: '▤' }
  ];

  protected readonly management = [
    { label: 'Staff members', icon: '♙' },
    { label: 'Settings', icon: '⚙' }
  ];

  protected onNavigate(label?: string): void {
    if (label) {
      this.navigateTo.emit(label);
    }
    this.closeMenu.emit();
  }
}

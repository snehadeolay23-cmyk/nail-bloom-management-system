import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.scss'
})
export class AdminSidebar {
  readonly mobileOpen = input(false);
  readonly closeMenu = output<void>();

  protected readonly navigation = [
    { label: 'Overview', icon: '⌂', active: true },
    { label: 'Appointments', icon: '▦', active: false },
    { label: 'Customers', icon: '♧', active: false },
    { label: 'Services & pricing', icon: '✿', active: false },
    { label: 'Calendar', icon: '▣', active: false },
    { label: 'Reports', icon: '▤', active: false }
  ];

  protected readonly management = [
    { label: 'Staff members', icon: '♙' },
    { label: 'Settings', icon: '⚙' }
  ];

  protected onNavigate(): void {
    this.closeMenu.emit();
  }
}

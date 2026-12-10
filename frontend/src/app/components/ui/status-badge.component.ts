import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span [class]="'nb-badge ' + tone()">
      <span class="nb-badge-dot" aria-hidden="true"></span>
      <span>{{ label() }}</span>
    </span>
  `,
  styles: [`
    .nb-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
    }
    .nb-badge-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
      flex-shrink: 0;
    }
    .confirmed, .paid, .active {
      color: #2E5238;
      background: #EAF2EC;
    }
    .pending, .partial {
      color: #7D531E;
      background: #FBF1DF;
    }
    .in-progress {
      color: #543448;
      background: #F4DDE3;
    }
    .completed {
      color: #463A59;
      background: #EFEBF6;
    }
    .cancelled, .unpaid {
      color: #843643;
      background: #FCEBEE;
    }
    .no-show, .inactive {
      color: #554F59;
      background: #EFECF0;
    }
  `]
})
export class StatusBadge {
  readonly status = input.required<string>();

  protected readonly tone = computed(() => {
    const raw = this.status().toLowerCase().replace(/_/g, '-').replace(/\s+/g, '-');
    return raw;
  });

  protected readonly label = computed(() => {
    switch (this.status().toUpperCase()) {
      case 'CONFIRMED': return 'Confirmed';
      case 'PENDING': return 'Pending';
      case 'IN_PROGRESS': return 'In progress';
      case 'COMPLETED': return 'Completed';
      case 'CANCELLED': return 'Cancelled';
      case 'NO_SHOW': return 'No-show';
      case 'PAID': return 'Paid';
      case 'PARTIAL': return 'Partial';
      case 'UNPAID': return 'Unpaid';
      case 'ACTIVE': return 'Active';
      case 'INACTIVE': return 'Inactive';
      default: return this.status();
    }
  });
}

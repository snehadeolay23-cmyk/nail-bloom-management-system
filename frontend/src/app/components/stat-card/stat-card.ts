import { Component, input } from '@angular/core';
import { LucideIcon, type LucideIconName } from '../ui/lucide-icon.component';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [LucideIcon],
  templateUrl: './stat-card.html',
  styleUrl: './stat-card.scss'
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly detail = input.required<string>();
  readonly trend = input<string>('');
  readonly icon = input.required<LucideIconName>();
  readonly tone = input<'blush' | 'sage' | 'gold' | 'plum' | 'danger'>('blush');
}

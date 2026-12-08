import { Component, input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  templateUrl: './stat-card.html',
  styleUrl: './stat-card.scss'
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly detail = input.required<string>();
  readonly trend = input.required<string>();
  readonly icon = input.required<'calendar' | 'check' | 'clients' | 'revenue'>();
  readonly tone = input.required<'pink' | 'green' | 'gold' | 'brown'>();
}

import { Component } from '@angular/core';

@Component({
  selector: 'app-revenue-chart',
  standalone: true,
  templateUrl: './revenue-chart.html',
  styleUrl: './revenue-chart.scss'
})
export class RevenueChart {
  protected readonly months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
}

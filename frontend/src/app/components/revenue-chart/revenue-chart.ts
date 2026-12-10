import { Component, computed, inject, signal } from '@angular/core';
import { NailBloomApiService } from '../../services/nail-bloom-api.service';
import { LucideIcon } from '../ui/lucide-icon.component';

interface ChartBucket {
  label: string;
  amount: number;
  x: number;
  y: number;
}

@Component({
  selector: 'app-revenue-chart',
  standalone: true,
  imports: [LucideIcon],
  templateUrl: './revenue-chart.html',
  styleUrl: './revenue-chart.scss'
})
export class RevenueChart {
  private readonly api = inject(NailBloomApiService);

  protected readonly period = signal<'6m' | '30d'>('6m');
  protected readonly activeIndex = signal<number | null>(null);

  protected readonly totalCollected = computed(() =>
    this.api.payments().reduce((sum, p) => sum + p.paidAmount, 0)
  );

  protected readonly totalPending = computed(() =>
    this.api.payments().reduce((sum, p) => sum + p.pendingAmount, 0)
  );

  protected readonly rawBuckets = computed(() => {
    const payments = this.api.payments();
    const now = new Date();

    if (this.period() === '6m') {
      const buckets: Array<{ key: string; label: string; amount: number }> = [];
      for (let i = 5; i >= 0; i -= 1) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-IN', { month: 'short' });
        buckets.push({ key, label, amount: 0 });
      }
      for (const payment of payments) {
        const d = new Date(payment.transactionDate);
        if (Number.isNaN(d.getTime())) continue;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const bucket = buckets.find((b) => b.key === key);
        if (bucket) bucket.amount += payment.paidAmount;
      }
      return buckets;
    }

    const weeks = [
      { label: 'Wk -3', minDays: 21, maxDays: 28, amount: 0 },
      { label: 'Wk -2', minDays: 14, maxDays: 21, amount: 0 },
      { label: 'Last Wk', minDays: 7, maxDays: 14, amount: 0 },
      { label: 'This Wk', minDays: -7, maxDays: 7, amount: 0 },
    ];
    for (const payment of payments) {
      const d = new Date(payment.transactionDate);
      if (Number.isNaN(d.getTime())) continue;
      const diffDays = (now.getTime() - d.getTime()) / 86_400_000;
      const week = weeks.find((w) => diffDays >= w.minDays && diffDays < w.maxDays);
      if (week) week.amount += payment.paidAmount;
    }
    return weeks;
  });

  protected readonly maxScale = computed(() => {
    const peak = Math.max(...this.rawBuckets().map((b) => b.amount), 0);
    if (peak <= 0) return 10000;
    const step = peak > 20000 ? 5000 : 2500;
    return Math.ceil(peak / step) * step;
  });

  protected readonly yTicks = computed(() => {
    const max = this.maxScale();
    return [1, 0.75, 0.5, 0.25, 0].map((ratio, idx) => ({
      y: 24 + idx * 44,
      label: ratio === 0 ? '₹0' : `₹${Math.round((max * ratio) / 1000 * 10) / 10}k`
    }));
  });

  protected readonly points = computed<ChartBucket[]>(() => {
    const list = this.rawBuckets();
    const max = this.maxScale();
    const startX = 68;
    const endX = 668;
    const span = list.length > 1 ? (endX - startX) / (list.length - 1) : 0;

    return list.map((item, idx) => {
      const x = list.length === 1 ? 368 : Math.round(startX + idx * span);
      const ratio = max > 0 ? item.amount / max : 0;
      const y = Math.round(200 - ratio * 176);
      return { label: item.label, amount: item.amount, x, y };
    });
  });

  protected readonly linePath = computed(() => {
    const pts = this.points();
    if (pts.length === 0) return '';
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  });

  protected readonly areaPath = computed(() => {
    const pts = this.points();
    if (pts.length === 0) return '';
    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    return `${line} L ${pts[pts.length - 1].x} 200 L ${pts[0].x} 200 Z`;
  });

  protected readonly hasData = computed(() =>
    this.rawBuckets().some((b) => b.amount > 0)
  );

  protected readonly focusedPoint = computed(() => {
    const pts = this.points();
    const idx = this.activeIndex();
    if (idx !== null && pts[idx]) return pts[idx];
    return pts[pts.length - 1] ?? null;
  });

  protected togglePeriod(): void {
    this.activeIndex.set(null);
    this.period.update((p) => (p === '6m' ? '30d' : '6m'));
  }

  protected formatInr(amount: number): string {
    return `₹${amount.toLocaleString('en-IN')}`;
  }
}

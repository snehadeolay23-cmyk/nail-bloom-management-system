import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { NailBloomApiService } from './services/nail-bloom-api.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the Nail Bloom dashboard heading and 6 KPI cards', async () => {
    const api = TestBed.inject(NailBloomApiService);
    api.customers.set([
      {
        id: 'c1',
        fullName: 'Priya Sharma',
        email: 'priya@email.com',
        phone: '+91 98765 43210',
        preferredServices: ['Plain Gel Polish'],
        notes: '',
        appointmentCount: 1,
        totalSpent: 850,
        lastVisit: new Date().toISOString(),
      },
    ]);
    api.appointments.set([
      {
        id: 'a1',
        customerId: 'c1',
        customerName: 'Priya Sharma',
        customerEmail: 'priya@email.com',
        customerPhone: '+91 98765 43210',
        serviceId: 's1',
        serviceName: 'Plain Gel Polish',
        durationMinutes: 45,
        price: 850,
        staffId: 'st1',
        staffName: 'Sneha Deolay',
        startAt: new Date().toISOString(),
        endAt: new Date(Date.now() + 45 * 60_000).toISOString(),
        status: 'CONFIRMED',
        notes: null,
        paymentId: 'p1',
        paymentStatus: 'PAID',
        paidAmount: 850,
        totalAmount: 850,
        paymentMethod: 'UPI',
      },
    ]);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Good day, Sneha');
    expect(compiled.querySelectorAll('app-stat-card')).toHaveLength(6);
  });
});

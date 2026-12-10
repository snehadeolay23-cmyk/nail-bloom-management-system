import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NailBloomApiService } from '../../services/nail-bloom-api.service';
import { AppointmentManagement } from './appointment-management';

describe('AppointmentManagement', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppointmentManagement],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const api = TestBed.inject(NailBloomApiService);
    api.customers.set([
      {
        id: 'c1',
        fullName: 'Priya Sharma',
        email: 'priya@email.com',
        phone: '+91 98765 43210',
        preferredServices: [],
        notes: '',
        appointmentCount: 1,
        totalSpent: 1200,
        lastVisit: null,
      },
    ]);
    api.services.set([
      {
        id: 's1',
        name: 'Plain Gel Polish',
        category: 'Gel Care',
        description: 'Classic gel polish',
        durationMinutes: 45,
        price: 850,
        active: true,
        availability: 'Mon-Sat',
        imageUrl: '',
      },
    ]);
    api.staff.set([
      {
        id: 'st1',
        fullName: 'Sneha Deolay',
        email: 'sneha@nailbloom.in',
        phone: '+91 98000 11111',
        active: true,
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
        status: 'PENDING',
        notes: null,
        paymentId: 'p1',
        paymentStatus: 'UNPAID',
        paidAmount: 0,
        totalAmount: 850,
        paymentMethod: 'UPI',
      },
    ]);
  });

  it('opens the scheduling dialog and validates empty client creation', () => {
    const fixture = TestBed.createComponent(AppointmentManagement);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const addButton = Array.from(buttons).find((b) => b.textContent?.includes('New appointment'));
    addButton?.click();
    fixture.detectChanges();

    const quickAddBtn = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((b) => b.textContent?.includes('Quick add new client'));
    quickAddBtn?.click();
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Enter the new client');

    const nameInput = fixture.nativeElement.querySelector('#new-customer-name') as HTMLInputElement | null;
    if (nameInput) {
      nameInput.value = 'Ananya Rao';
      nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    }
  });

  it('filters appointments by search query, clears search, and toggles calendar view', () => {
    const fixture = TestBed.createComponent(AppointmentManagement);
    fixture.detectChanges();

    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'Nonexistent Client';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('No appointments match');

    const clearBtn = fixture.nativeElement.querySelector('.search-clear-btn') as HTMLButtonElement | null;
    expect(clearBtn).not.toBeNull();
    clearBtn?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('Priya Sharma');

    const calendarBtn = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((b) => b.textContent?.includes('Calendar'));
    calendarBtn?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.calendar-grid')).not.toBeNull();
  });
});

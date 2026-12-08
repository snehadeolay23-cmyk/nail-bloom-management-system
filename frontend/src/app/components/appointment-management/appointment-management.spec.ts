import { TestBed } from '@angular/core/testing';
import { AppointmentManagement } from './appointment-management';

describe('AppointmentManagement', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppointmentManagement]
    }).compileComponents();
  });

  it('requires the required fields before saving an appointment', async () => {
    const fixture = TestBed.createComponent(AppointmentManagement);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const addButton = Array.from(buttons).find((button) => button.textContent?.includes('Add appointment'));
    addButton?.click();
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('.appointment-dialog form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Please complete all required fields');
    expect(fixture.nativeElement.querySelector('.field-error')?.textContent)
      .toContain('Enter a client name');
  });

  it('creates a pending appointment from valid form values', async () => {
    const fixture = TestBed.createComponent(AppointmentManagement);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const addButton = Array.from(buttons).find((button) => button.textContent?.includes('Add appointment'));
    addButton?.click();
    fixture.detectChanges();

    const setControl = (name: string, value: string): void => {
      const control = fixture.nativeElement.querySelector(`[formControlName="${name}"]`);
      if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement)) {
        throw new Error(`Missing form control: ${name}`);
      }

      control.value = value;
      control.dispatchEvent(new Event(control instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
    };

    setControl('client', 'Leena Rao');
    setControl('email', 'leena@example.com');
    setControl('phone', '+91 98765 00000');
    setControl('service', 'Plain Gel Polish');
    setControl('date', '2026-12-10');
    setControl('time', '10:30');
    setControl('staff', 'Sneha');
    setControl('amount', '850');

    const form = fixture.nativeElement.querySelector('.appointment-dialog form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('Leena Rao');
    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('Pending');
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent)
      .toContain('Appointment added successfully');
  });

  it('confirms a pending booking and supports filtering by client', () => {
    const fixture = TestBed.createComponent(AppointmentManagement);
    fixture.detectChanges();

    const confirmButton = fixture.nativeElement.querySelector('.confirm-action') as HTMLButtonElement;
    confirmButton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('Confirmed');

    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'Mira Patel';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain('Mira Patel');
  });

  it('reschedules a booking and confirms cancellation before marking it cancelled', () => {
    const fixture = TestBed.createComponent(AppointmentManagement);
    fixture.detectChanges();

    const reschedule = fixture.nativeElement.querySelector('[aria-label="Reschedule Aanya Mehta\'s appointment"]') as HTMLButtonElement;
    reschedule.click();
    fixture.detectChanges();

    const date = fixture.nativeElement.querySelector('[formControlName="date"]') as HTMLInputElement;
    const time = fixture.nativeElement.querySelector('[formControlName="time"]') as HTMLInputElement;
    date.value = '2026-12-11';
    date.dispatchEvent(new Event('input', { bubbles: true }));
    time.value = '17:00';
    time.dispatchEvent(new Event('input', { bubbles: true }));
    const form = fixture.nativeElement.querySelector('.appointment-dialog form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent)
      .toContain('Appointment rescheduled successfully');

    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'Aanya Mehta';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody tr')?.textContent).toContain('11 Dec 2026');

    const cancel = fixture.nativeElement.querySelector('[aria-label="Cancel Aanya Mehta\'s appointment"]') as HTMLButtonElement;
    cancel.click();
    fixture.detectChanges();
    const confirmCancel = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((button) => button.textContent?.includes('Yes, cancel'));
    confirmCancel?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('tbody tr')?.textContent).toContain('Cancelled');
  });
});

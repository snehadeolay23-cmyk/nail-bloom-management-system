import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NailBloomApiService } from '../../services/nail-bloom-api.service';
import { StudioPortfolio } from './studio-portfolio';

describe('StudioPortfolio', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudioPortfolio],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const api = TestBed.inject(NailBloomApiService);
    api.services.set([
      {
        id: 's1',
        name: 'Gel Polish with Nail Art',
        category: 'Artistry',
        description: 'Botanical gel art',
        durationMinutes: 75,
        price: 1200,
        active: true,
        availability: 'Mon-Sat',
        imageUrl: 'images/look_botanical_gel_art_1796897063102.jpg',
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
    api.clientWorks.set([
      {
        id: 'cw-1',
        title: 'Rosewater Almond Set',
        category: 'Gel Art',
        artistName: 'Sneha Deolay',
        clientName: 'Priya S.',
        serviceName: 'Gel Polish with Nail Art',
        nailShape: 'Soft Almond',
        shadeNotes: 'Rosewater Blush',
        caption: 'Hand-painted botanical client manicure.',
        capturedDate: '2026-12-09',
        imageUrl: 'images/look_botanical_gel_art_1796897063102.jpg',
        isUploaded: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'cw-2',
        title: 'Champagne Bridal Pearls',
        category: 'Bridal',
        artistName: 'Riya Verma',
        clientName: 'Kavya I.',
        serviceName: 'Soft Gel Nail Extensions',
        nailShape: 'Classic Almond',
        shadeNotes: 'Champagne Veil',
        caption: 'Bridal trousseau trial set.',
        capturedDate: '2026-12-08',
        imageUrl: 'images/look_bridal_pearl_set_1796897063574.jpg',
        isUploaded: false,
        createdAt: new Date(Date.now() - 86_400_000).toISOString(),
      },
    ]);
    api.reviews.set([
      {
        id: 'rev-own',
        authorName: 'Diya Menon',
        serviceName: 'Gel Polish with Nail Art',
        artistName: 'Sneha Deolay',
        rating: 5,
        headline: 'Sheer rosewater gel lasted 3 weeks',
        comment: 'Super gentle cuticle work and clean botanical details.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isEdited: false,
        canEdit: true,
      },
      {
        id: 'rev-other',
        authorName: 'Priya Sharma',
        serviceName: 'Poly Gel Nails',
        artistName: 'Anika Nair',
        rating: 4,
        headline: 'Natural strength and glossy finish',
        comment: 'Comfortable length and crisp French tips.',
        createdAt: new Date(Date.now() - 86_400_000).toISOString(),
        updatedAt: new Date(Date.now() - 86_400_000).toISOString(),
        isEdited: false,
        canEdit: false,
      },
    ]);
  });

  it('renders and filters the Latest Client Work Library', () => {
    const fixture = TestBed.createComponent(StudioPortfolio);
    fixture.detectChanges();

    const cardsBefore = fixture.nativeElement.querySelectorAll('.client-work-card');
    expect(cardsBefore).toHaveLength(2);

    const bridalFilter = Array.from(
      fixture.nativeElement.querySelectorAll('#client-work-library .filter-bar button') as NodeListOf<HTMLButtonElement>
    ).find((btn) => btn.textContent?.trim() === 'Bridal');
    bridalFilter?.click();
    fixture.detectChanges();

    const cardsAfter = fixture.nativeElement.querySelectorAll('.client-work-card');
    expect(cardsAfter).toHaveLength(1);
    expect(cardsAfter[0].textContent).toContain('Champagne Bridal Pearls');
  });

  it('opens the upload client work dialog and validates missing photo', () => {
    const fixture = TestBed.createComponent(StudioPortfolio);
    fixture.detectChanges();

    const uploadBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((btn) => btn.textContent?.includes('Upload client work'));
    uploadBtn?.click();
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('.upload-work-dialog form') as HTMLFormElement;
    expect(form).not.toBeNull();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.upload-work-dialog [role="alert"]')?.textContent)
      .toContain('Please select or drop a client manicure photo');
  });

  it('selects smiley-star rating tiers and distinguishes author-editable vs read-only reviews', () => {
    const fixture = TestBed.createComponent(StudioPortfolio);
    fixture.detectChanges();

    const tierButtons = fixture.nativeElement.querySelectorAll('.review-composer-card .smiley-tier-btn') as NodeListOf<HTMLButtonElement>;
    expect(tierButtons).toHaveLength(5);
    expect(tierButtons[0].querySelectorAll('.tier-stars-row app-lucide-icon')).toHaveLength(1);
    expect(tierButtons[4].querySelectorAll('.tier-stars-row app-lucide-icon')).toHaveLength(5);

    tierButtons[3].click(); // 4 stars - Loved it!
    fixture.detectChanges();
    const readout = fixture.nativeElement.querySelector('.composer-mood-readout') as HTMLElement | null;
    expect(readout?.textContent).toContain('4 / 5 · Loved it!');
    expect(readout?.getAttribute('data-rating')).toBe('4');
    expect(readout?.querySelector('app-rating-smiley svg')?.getAttribute('data-tier')).toBe('4');

    const picker = fixture.nativeElement.querySelector('.review-composer-card .smiley-star-picker') as HTMLElement;
    picker.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(readout?.textContent).toContain('3 / 5 · Pleasant');
    expect(readout?.getAttribute('data-rating')).toBe('3');

    const reviewCards = fixture.nativeElement.querySelectorAll('.review-card') as NodeListOf<HTMLElement>;
    expect(reviewCards).toHaveLength(2);

    // Own review is editable (5-star tier)
    expect(reviewCards[0].textContent).toContain('Added by you · Editable');
    expect(reviewCards[0].querySelector('.review-rating-display')?.getAttribute('data-rating')).toBe('5');
    expect(reviewCards[0].querySelectorAll('.star-row .star-glyph.filled')).toHaveLength(5);
    const editBtn = Array.from(reviewCards[0].querySelectorAll('button')).find((b) => b.textContent?.includes('Edit'));
    expect(editBtn).toBeDefined();

    // Other customer's review is strictly read-only (4-star tier)
    expect(reviewCards[1].textContent).toContain('Read-only · Client review');
    expect(reviewCards[1].querySelector('.review-rating-display')?.getAttribute('data-rating')).toBe('4');
    expect(reviewCards[1].querySelectorAll('.star-row .star-glyph.filled')).toHaveLength(4);
    expect(reviewCards[1].querySelectorAll('button')).toHaveLength(0);

    // Clicking Edit opens edit dialog prefilled
    editBtn?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.edit-review-dialog')).not.toBeNull();
  });
});

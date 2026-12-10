import { Component, computed, ElementRef, HostListener, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  type BookingPreset,
  type ClientWorkCategory,
  type ClientWorkRecord,
  NailBloomApiService,
  type NailServiceRecord,
  type ReviewViewerMode,
  type StudioReviewRecord,
} from '../../services/nail-bloom-api.service';
import { ConfirmDialog } from '../ui/confirm-dialog.component';
import { LucideIcon } from '../ui/lucide-icon.component';
import { RatingSmiley } from '../ui/rating-smiley.component';

export type PortfolioCategory = 'All Works' | 'Gel Art' | 'Soft Gel' | 'Poly Gel' | 'Bridal' | 'Chrome';
export type WorkLibraryFilter = 'All' | ClientWorkCategory;

export interface RatingTier {
  score: 1 | 2 | 3 | 4 | 5;
  label: string;
  hint: string;
}

export interface ShadeSwatch {
  name: string;
  hex: string;
}

export interface PortfolioLook {
  id: string;
  title: string;
  category: Exclude<PortfolioCategory, 'All Works'>;
  service: string;
  artist: string;
  duration: string;
  price: number;
  season: string;
  shape: string;
  image: string | null;
  imageAlt: string;
  summary: string;
  techniqueNotes: string;
  shades: ShadeSwatch[];
  featured?: boolean;
}

export interface StudioArtist {
  id: string;
  name: string;
  initials: string;
  role: string;
  experience: string;
  specialty: string;
  bio: string;
  highlights: string[];
  tone: string;
}

@Component({
  selector: 'app-studio-portfolio',
  standalone: true,
  imports: [ReactiveFormsModule, LucideIcon, ConfirmDialog, RatingSmiley],
  templateUrl: './studio-portfolio.html',
  styleUrl: './studio-portfolio.scss'
})
export class StudioPortfolio {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  private readonly fb = inject(FormBuilder);
  protected readonly api = inject(NailBloomApiService);

  readonly focusTarget = input<'top' | 'artists' | 'services'>('top');
  readonly bookLook = output<BookingPreset>();
  readonly openDashboard = output<void>();

  protected readonly categories: PortfolioCategory[] = [
    'All Works',
    'Gel Art',
    'Soft Gel',
    'Poly Gel',
    'Bridal',
    'Chrome'
  ];

  protected readonly workCategories: WorkLibraryFilter[] = [
    'All',
    'Gel Art',
    'Soft Gel',
    'Poly Gel',
    'Bridal',
    'Chrome',
    'Nail Care'
  ];

  protected readonly uploadCategoryOptions: ClientWorkCategory[] = [
    'Gel Art',
    'Soft Gel',
    'Poly Gel',
    'Bridal',
    'Chrome',
    'Nail Care'
  ];

  protected readonly nailShapes = [
    'Soft Almond',
    'Tapered Almond',
    'Soft Squoval',
    'Short Oval',
    'Classic Almond',
    'Coffin',
    'Custom Length'
  ];

  protected readonly ratingTiers: RatingTier[] = [
    { score: 1, label: 'Needs care', hint: 'Subpar studio experience' },
    { score: 2, label: 'Fair', hint: 'Room for refinement' },
    { score: 3, label: 'Pleasant', hint: 'Good visit overall' },
    { score: 4, label: 'Loved it!', hint: 'Polished & relaxing' },
    { score: 5, label: 'Obsessed!', hint: 'Flawless atelier craft' },
  ];
  protected readonly starSlots = [1, 2, 3, 4, 5] as const;

  protected starsForTier(score: number): number[] {
    return this.starSlots.slice(0, Math.min(5, Math.max(1, score)));
  }

  protected readonly selectedCategory = signal<PortfolioCategory>('All Works');
  protected readonly searchQuery = signal('');
  protected readonly selectedShade = signal<string | null>(null);
  protected readonly liveAnnouncement = signal('');
  protected readonly activeLookId = signal<string | null>(null);
  protected readonly activeArtistId = signal<string | null>(null);
  protected readonly failedImages = signal<Record<string, boolean>>({});

  // Latest Client Work Library state
  protected readonly workCategoryFilter = signal<WorkLibraryFilter>('All');
  protected readonly workSearchQuery = signal('');
  protected readonly activeWorkId = signal<string | null>(null);
  protected readonly uploadDialogOpen = signal(false);
  protected readonly dragOverUpload = signal(false);
  protected readonly processingImage = signal(false);
  protected readonly previewImageDataUrl = signal<string | null>(null);
  protected readonly uploadedFileMeta = signal<string>('');
  protected readonly uploadError = signal<string | null>(null);
  protected readonly deleteWorkTarget = signal<ClientWorkRecord | null>(null);

  // Studio Ratings & Reviews state
  protected readonly reviewRatingFilter = signal<number | null>(null);
  protected readonly reviewScopeFilter = signal<'all' | 'mine'>('all');
  protected readonly composerRating = signal<number>(5);
  protected readonly hoveredRating = signal<number | null>(null);
  protected readonly reviewSubmitError = signal<string | null>(null);
  protected readonly editingReview = signal<StudioReviewRecord | null>(null);
  protected readonly editRating = signal<number>(5);
  protected readonly editHoveredRating = signal<number | null>(null);
  protected readonly editReviewError = signal<string | null>(null);
  protected readonly deleteReviewTarget = signal<StudioReviewRecord | null>(null);
  protected readonly highlightedReviewId = signal<string | null>(null);
  private touchStartX: number | null = null;
  private touchStartY: number | null = null;
  private highlightTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly uploadForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    category: ['Gel Art' as ClientWorkCategory, [Validators.required]],
    artistName: ['Sneha Deolay', [Validators.required]],
    serviceName: ['Gel Polish with Nail Art'],
    nailShape: ['Soft Almond'],
    clientName: [''],
    capturedDate: [new Date().toISOString().slice(0, 10)],
    shadeNotes: [''],
    caption: [''],
  });

  protected readonly reviewForm = this.fb.nonNullable.group({
    authorName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    serviceName: ['Gel Polish with Nail Art'],
    artistName: ['Sneha Deolay'],
    rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    headline: ['', [Validators.maxLength(90)]],
    comment: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(600)]],
  });

  protected readonly editReviewForm = this.fb.nonNullable.group({
    authorName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    serviceName: ['Gel Polish with Nail Art'],
    artistName: ['Sneha Deolay'],
    rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    headline: ['', [Validators.maxLength(90)]],
    comment: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(600)]],
  });

  private lastFocusedElement: HTMLElement | null = null;
  protected readonly heroImage = 'images/hero_nail_bloom_atelier_1796897062561.jpg';

  constructor() {
    this.uploadForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.uploadError()) {
        this.uploadError.set(null);
      }
    });
    this.reviewForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.reviewSubmitError()) {
        this.reviewSubmitError.set(null);
      }
    });
    this.editReviewForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.editReviewError()) {
        this.editReviewError.set(null);
      }
    });
  }

  protected readonly studioMetrics = computed(() => [
    { value: '1,400+', label: 'Signature sets sculpted' },
    { value: String(this.api.activeServices().length || 5), label: 'Active nail treatments' },
    { value: String(this.api.activeStaff().length || 3), label: 'Resident nail artists' },
    { value: String(this.api.clientWorks().length), label: 'Client sets in library' }
  ]);

  protected readonly looks: PortfolioLook[] = [
    {
      id: 'botanical-rosewater',
      title: 'Rosewater Botanical & Gold Leaf',
      category: 'Gel Art',
      service: 'Gel Polish with Nail Art',
      artist: 'Sneha',
      duration: '75 min',
      price: 1200,
      season: 'Atelier Signature · 2026',
      shape: 'Soft Almond',
      image: 'images/look_botanical_gel_art_1796897063102.jpg',
      imageAlt: 'Sheer rosewater pink gel manicure with hand-painted micro botanical nail art and gold leaf',
      summary: 'Hand-painted micro florals suspended over translucent rosewater gel with delicate 24k foil flecks.',
      techniqueNotes:
        'Built over a breathable Japanese builder base, layered with two sheer coats of rosewater tint, detailed with a 5mm liner brush, and sealed under high-clarity no-wipe top coat.',
      shades: [
        { name: 'Rosewater Blush', hex: '#F4DDE3' },
        { name: 'Dusty Rose', hex: '#D99AAE' },
        { name: 'Champagne Gold Foil', hex: '#C5A46D' }
      ],
      featured: true
    },
    {
      id: 'milky-pearl-soft-gel',
      title: 'Milky Pearl Soft Gel',
      category: 'Soft Gel',
      service: 'Soft Gel Nail Extensions',
      artist: 'Riya',
      duration: '90 min',
      price: 2500,
      season: 'Minimalist Edit',
      shape: 'Tapered Almond',
      image: 'images/look_soft_gel_extensions_1796897063111.jpg',
      imageAlt: 'Milky sheer soft gel nail extensions with subtle glazed pearl finish',
      summary: 'Featherlight soak-off extensions finished in an iridescent porcelain glaze for effortless daily wear.',
      techniqueNotes:
        'Full-cover soft gel tips tailored to each nail bed, apex-balanced for flexibility, and burnished with ultra-fine pearl pigment before top-sealing.',
      shades: [
        { name: 'Warm Ivory', hex: '#FFF9F5' },
        { name: 'Blush Silk', hex: '#F4DDE3' },
        { name: 'Pearl Glaze', hex: '#F3ECE8' }
      ]
    },
    {
      id: 'rosewood-micro-french',
      title: 'Rosewood Micro-French Poly Gel',
      category: 'Poly Gel',
      service: 'Poly Gel Nails',
      artist: 'Anika',
      duration: '90 min',
      price: 2200,
      season: 'Architectural Line',
      shape: 'Soft Squoval',
      image: 'images/look_poly_gel_french_1796897065793.jpg',
      imageAlt: 'Sculpted poly gel nails with razor-thin warm rosewood French tips',
      summary: 'Crisp architectural squoval extensions framed by razor-thin deep plum and rosewood smile lines.',
      techniqueNotes:
        'Form-sculpted poly gel overlay offering rigid strength without heat spike, filed to crisp parallel sidewalls and finished with a 1mm micro-French edge.',
      shades: [
        { name: 'Natural Blush Base', hex: '#F0D7DD' },
        { name: 'Deep Plum Tip', hex: '#543448' },
        { name: 'Rose Petal', hex: '#D99AAE' }
      ]
    },
    {
      id: 'champagne-bridal-pearl',
      title: 'Champagne Organza Bridal Set',
      category: 'Bridal',
      service: 'Soft Gel Nail Extensions',
      artist: 'Sneha',
      duration: '105 min',
      price: 2500,
      season: 'Bridal Trousseau',
      shape: 'Classic Almond',
      image: 'images/look_bridal_pearl_set_1796897063574.jpg',
      imageAlt: 'Champagne ivory bridal gel nails accented with miniature pearls and silk shimmer',
      summary: 'Luminous champagne-silk ombré anchored with hand-placed freshwater micro pearls.',
      techniqueNotes:
        'Custom-blended ivory champagne velvet shimmer cured in thin layers, accented with recessed micro-pearls encapsulated cleanly along the lunula.',
      shades: [
        { name: 'Champagne Veil', hex: '#EBD9C8' },
        { name: 'Warm Ivory', hex: '#FFF9F5' },
        { name: 'Gilded Pearl', hex: '#C5A46D' }
      ]
    },
    {
      id: 'espresso-glazed-chrome',
      title: 'Plum & Mauve Glazed Chrome',
      category: 'Chrome',
      service: 'Plain Gel Polish',
      artist: 'Riya',
      duration: '45 min',
      price: 850,
      season: 'Atelier Edit',
      shape: 'Short Oval',
      image: 'images/look_chrome_glazed_set_1796897063812.jpg',
      imageAlt: 'Deep plum and muted mauve chrome glazed manicure on short oval nails',
      summary: 'Rich plum-cocoa and muted mauve tones veiled under a liquid mirror chrome finish.',
      techniqueNotes:
        'Alternating tonal deep plum and dusty rose gel coats rubbed with warm mirror dust and double-capped for 3-week chip resistance.',
      shades: [
        { name: 'Deep Plum', hex: '#543448' },
        { name: 'Mauve Mist', hex: '#9D7B8F' },
        { name: 'Rose Chrome', hex: '#D99AAE' }
      ]
    },
    {
      id: 'atelier-bespoke-presson',
      title: 'Bespoke Temporary Couture Set',
      category: 'Gel Art',
      service: 'Temporary Nail Extensions',
      artist: 'Anika',
      duration: '60 min',
      price: 1800,
      season: 'Custom Fitted',
      shape: 'Custom Length',
      image: null,
      imageAlt: 'Custom-measured reusable nail extension studio fitting',
      summary: 'Precision-measured, reusable couture nail sets crafted for travel, shoots, and weekend celebrations.',
      techniqueNotes:
        'Each nail plate is individually sized in studio, custom-painted to match your outfit palette, and delivered in a keepsake linen case.',
      shades: [
        { name: 'Blush Quartz', hex: '#F4DDE3' },
        { name: 'Sage Mist', hex: '#78977F' },
        { name: 'Deep Plum', hex: '#543448' }
      ]
    }
  ];

  protected readonly artists: StudioArtist[] = [
    {
      id: 'sneha',
      name: 'Sneha Deolay',
      initials: 'SD',
      role: 'Founder & Lead Nail Artist',
      experience: '7 yrs experience',
      specialty: 'Botanical line art · Bridal trousseau sets',
      bio: 'Founder of Nail Bloom Studio in Vidyanayan Nagar Bavdhan, Pune. Known for ultra-fine hand-painted botanical motifs, healthy cuticle-first prep, and bespoke bridal manicures tailored to each client.',
      highlights: [
        'Certified Japanese Gel & Nail Health Educator',
        '650+ bridal and editorial nail sets designed',
        'Featured in Pune Lifestyle & Beauty Edit'
      ],
      tone: 'rose'
    },
    {
      id: 'riya',
      name: 'Riya Verma',
      initials: 'RV',
      role: 'Senior Extensions Specialist',
      experience: '5 yrs experience',
      specialty: 'Soft gel extensions · Chrome glazes',
      bio: 'Specializes in ultra-natural apex sculpting with soak-off soft gel systems and luminous mirror chrome finishes built for long-lasting everyday comfort.',
      highlights: [
        'Specialist in soft gel extension architecture',
        '98% retention rate at 3-week infill appointments',
        'Lead artist for seasonal glaze palettes'
      ],
      tone: 'gold'
    },
    {
      id: 'anika',
      name: 'Anika Nair',
      initials: 'AN',
      role: 'Poly Gel & Couture Artist',
      experience: '4 yrs experience',
      specialty: 'Sculpted poly gel · Micro-French & custom sets',
      bio: 'Combines architectural symmetry with understated warmth—crafting paper-form poly gel extensions, razor-sharp micro-French lines, and reusable couture sets.',
      highlights: [
        'Precision form-sculpting without plastic tips',
        'Creator of the Atelier Bespoke Press-On line',
        'Minimalist geometric & editorial design lead'
      ],
      tone: 'sage'
    }
  ];

  protected readonly filteredLooks = computed(() => {
    const category = this.selectedCategory();
    const query = this.searchQuery().trim().toLowerCase();

    return this.looks
      .filter((look) => category === 'All Works' || look.category === category)
      .filter((look) => {
        if (!query) return true;
        return [
          look.title,
          look.category,
          look.service,
          look.artist,
          look.shape,
          look.summary,
          ...look.shades.map((shade) => shade.name)
        ].some((value) => value.toLowerCase().includes(query));
      });
  });

  protected readonly activeLook = computed(() => {
    const id = this.activeLookId();
    if (!id) return null;
    return this.looks.find((look) => look.id === id) ?? null;
  });

  protected readonly activeLookPosition = computed(() => {
    const id = this.activeLookId();
    const list = this.filteredLooks();
    if (!id || list.length === 0) return null;
    const index = list.findIndex((item) => item.id === id);
    if (index === -1) return null;
    return { index: index + 1, total: list.length };
  });

  protected readonly activeArtist = computed(() => {
    const id = this.activeArtistId();
    if (!id) return null;
    return this.artists.find((artist) => artist.id === id) ?? null;
  });

  protected readonly activeArtistLooks = computed(() => {
    const artist = this.activeArtist();
    if (!artist) return [];
    const firstName = artist.name.split(' ')[0];
    return this.looks.filter((look) => look.artist === firstName);
  });

  protected readonly filteredClientWorks = computed(() => {
    const category = this.workCategoryFilter();
    const query = this.workSearchQuery().trim().toLowerCase();

    return this.api.clientWorks()
      .filter((work) => category === 'All' || work.category === category)
      .filter((work) => {
        if (!query) return true;
        return [
          work.title,
          work.category,
          work.artistName,
          work.clientName,
          work.serviceName,
          work.nailShape,
          work.shadeNotes,
          work.caption,
        ].some((val) => val.toLowerCase().includes(query));
      });
  });

  protected readonly activeClientWork = computed(() => {
    const id = this.activeWorkId();
    if (!id) return null;
    return this.api.clientWorks().find((work) => work.id === id) ?? null;
  });

  protected readonly activeClientWorkPosition = computed(() => {
    const id = this.activeWorkId();
    const list = this.filteredClientWorks();
    if (!id || list.length === 0) return null;
    const index = list.findIndex((item) => item.id === id);
    if (index === -1) return null;
    return { index: index + 1, total: list.length };
  });

  protected readonly availableArtists = computed(() => {
    const staffNames = this.api.staff().map((s) => s.fullName);
    return staffNames.length > 0 ? staffNames : this.artists.map((a) => a.name);
  });

  protected readonly filteredReviews = computed(() => {
    const starFilter = this.reviewRatingFilter();
    const scope = this.reviewScopeFilter();
    return this.api.reviews()
      .filter((review) => starFilter === null || review.rating === starFilter)
      .filter((review) => scope === 'all' || review.canEdit);
  });

  protected readonly ownReviewsCount = computed(
    () => this.api.reviews().filter((review) => review.canEdit).length
  );

  protected readonly activeComposerTier = computed(() => {
    const score = this.hoveredRating() ?? this.composerRating();
    return this.getRatingTier(score);
  });

  protected readonly activeEditTier = computed(() => {
    const score = this.editHoveredRating() ?? this.editRating();
    return this.getRatingTier(score);
  });

  protected readonly studioSummaryScoreRounded = computed(() =>
    Math.min(5, Math.max(1, Math.round(this.api.studioRatingSummary().average)))
  );

  @HostListener('document:keydown', ['$event'])
  protected handleKeydown(event: KeyboardEvent): void {
    if (this.deleteWorkTarget() || this.deleteReviewTarget()) return;

    const hasModal = Boolean(
      this.activeLookId() ||
      this.activeArtistId() ||
      this.activeWorkId() ||
      this.uploadDialogOpen() ||
      this.editingReview()
    );
    if (!hasModal) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      if (this.editingReview()) {
        this.closeEditReview();
      } else if (this.uploadDialogOpen()) {
        this.closeUploadDialog();
      } else if (this.activeWorkId()) {
        this.closeClientWork();
      } else if (this.activeLookId()) {
        this.closeLook();
      } else if (this.activeArtistId()) {
        this.closeArtist();
      }
      return;
    }

    if (event.key === 'Tab') {
      this.trapModalFocus(event);
      return;
    }

    if (this.activeLookId()) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        this.stepLook(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        this.stepLook(-1);
      }
    } else if (this.activeWorkId()) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        this.stepClientWork(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        this.stepClientWork(-1);
      }
    }
  }

  protected selectCategory(category: PortfolioCategory): void {
    this.selectedCategory.set(category);
    const count = this.filteredLooks().length;
    this.liveAnnouncement.set(`Showing ${count} ${count === 1 ? 'look' : 'looks'} in ${category}.`);
  }

  protected updateSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchQuery.set(event.target.value);
      const count = this.filteredLooks().length;
      this.liveAnnouncement.set(`${count} ${count === 1 ? 'look' : 'looks'} match your filter.`);
    }
  }

  protected resetLookbookFilters(): void {
    this.selectedCategory.set('All Works');
    this.searchQuery.set('');
    this.liveAnnouncement.set(`Showing all ${this.looks.length} studio looks.`);
  }

  protected clearLookSearch(): void {
    this.searchQuery.set('');
    this.liveAnnouncement.set(`Cleared lookbook search.`);
  }

  protected clearWorkSearch(): void {
    this.workSearchQuery.set('');
    this.liveAnnouncement.set(`Cleared client work search.`);
  }

  protected onLightboxTouchStart(event: TouchEvent): void {
    const touch = event.touches?.[0];
    if (!touch) return;
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
  }

  protected onLightboxTouchEnd(event: TouchEvent, kind: 'look' | 'work'): void {
    if (this.touchStartX === null || this.touchStartY === null) return;
    const touch = event.changedTouches?.[0];
    const startX = this.touchStartX;
    const startY = this.touchStartY;
    this.touchStartX = null;
    this.touchStartY = null;
    if (!touch) return;

    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const delta = dx < 0 ? 1 : -1;
    if (kind === 'look') {
      this.stepLook(delta);
    } else {
      this.stepClientWork(delta);
    }
  }

  protected toggleShade(shadeName: string): void {
    const next = this.selectedShade() === shadeName ? null : shadeName;
    this.selectedShade.set(next);
    this.liveAnnouncement.set(next ? `Selected preferred shade: ${next}.` : 'Cleared shade preference.');
  }

  protected openLook(lookId: string): void {
    if (!this.activeLookId() && !this.activeArtistId()) {
      this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    this.activeArtistId.set(null);
    this.selectedShade.set(null);
    this.activeLookId.set(lookId);
    this.focusModalCloseButton();
  }

  protected closeLook(): void {
    this.activeLookId.set(null);
    this.selectedShade.set(null);
    this.restoreFocus();
  }

  protected stepLook(delta: number): void {
    const currentId = this.activeLookId();
    const list = this.filteredLooks();
    if (!currentId || list.length === 0) return;
    const currentIndex = list.findIndex((item) => item.id === currentId);
    const baseIndex = currentIndex === -1 ? 0 : currentIndex;
    const nextIndex = (baseIndex + delta + list.length) % list.length;
    const nextLook = list[nextIndex];
    this.selectedShade.set(null);
    this.activeLookId.set(nextLook.id);
  }

  protected openArtist(artistId: string): void {
    if (!this.activeLookId() && !this.activeArtistId()) {
      this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    this.activeLookId.set(null);
    this.activeArtistId.set(artistId);
    this.focusModalCloseButton();
  }

  protected closeArtist(): void {
    this.activeArtistId.set(null);
    this.restoreFocus();
  }

  protected markImageFailed(key: string): void {
    this.failedImages.update((prev) => ({ ...prev, [key]: true }));
  }

  protected isImageAvailable(key: string, src: string | null): boolean {
    return Boolean(src) && !this.failedImages()[key];
  }

  protected linkedLookForService(serviceName: string): string {
    const match = this.looks.find((l) => l.service.toLowerCase() === serviceName.toLowerCase());
    return match?.id ?? this.looks[0].id;
  }

  protected bookPortfolioLook(look: PortfolioLook): void {
    const shade = this.selectedShade();
    const shadeNote = shade ? ` · Preferred shade: ${shade}` : '';
    this.activeLookId.set(null);
    this.selectedShade.set(null);
    this.bookLook.emit({
      serviceName: look.service,
      staffName: look.artist,
      notes: `Portfolio look: ${look.title} (${look.shape})${shadeNote}`
    });
  }

  protected bookServiceItem(item: NailServiceRecord): void {
    const linked = this.looks.find((look) => look.service.toLowerCase() === item.name.toLowerCase());
    this.bookLook.emit({
      serviceId: item.id,
      serviceName: item.name,
      staffName: linked?.artist ?? 'Sneha',
      notes: `Service selection from studio menu (${item.durationMinutes} min)`
    });
  }

  protected bookWithArtist(artist: StudioArtist): void {
    const firstName = artist.name.split(' ')[0];
    const signature = this.looks.find((look) => look.artist === firstName);
    this.activeArtistId.set(null);
    this.bookLook.emit({
      serviceName: signature?.service ?? 'Gel Polish with Nail Art',
      staffName: firstName,
      notes: `Requested artist: ${artist.name}`
    });
  }

  protected scrollToSection(id: string): void {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Client Work Library handlers
  protected selectWorkCategory(category: WorkLibraryFilter): void {
    this.workCategoryFilter.set(category);
    const count = this.filteredClientWorks().length;
    this.liveAnnouncement.set(`Showing ${count} client ${count === 1 ? 'work' : 'works'} in ${category}.`);
  }

  protected updateWorkSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.workSearchQuery.set(event.target.value);
      const count = this.filteredClientWorks().length;
      this.liveAnnouncement.set(`${count} client ${count === 1 ? 'work' : 'works'} match your filter.`);
    }
  }

  protected resetWorkFilters(): void {
    this.workCategoryFilter.set('All');
    this.workSearchQuery.set('');
  }

  protected openClientWork(id: string): void {
    if (!this.activeLookId() && !this.activeArtistId() && !this.activeWorkId() && !this.uploadDialogOpen()) {
      this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    this.activeLookId.set(null);
    this.activeArtistId.set(null);
    this.uploadDialogOpen.set(false);
    this.activeWorkId.set(id);
    this.focusModalCloseButton();
  }

  protected closeClientWork(): void {
    this.activeWorkId.set(null);
    this.restoreFocus();
  }

  protected stepClientWork(delta: number): void {
    const currentId = this.activeWorkId();
    const list = this.filteredClientWorks();
    if (!currentId || list.length === 0) return;
    const currentIndex = list.findIndex((item) => item.id === currentId);
    const baseIndex = currentIndex === -1 ? 0 : currentIndex;
    const nextIndex = (baseIndex + delta + list.length) % list.length;
    this.activeWorkId.set(list[nextIndex].id);
  }

  protected bookClientWork(work: ClientWorkRecord): void {
    this.activeWorkId.set(null);
    const shadePart = work.shadeNotes ? ` · Shades: ${work.shadeNotes}` : '';
    this.bookLook.emit({
      serviceName: work.serviceName || 'Gel Polish with Nail Art',
      staffName: work.artistName.split(' ')[0],
      notes: `Inspired by client work: ${work.title} (${work.nailShape})${shadePart}`
    });
  }

  protected openUploadDialog(): void {
    this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.activeLookId.set(null);
    this.activeArtistId.set(null);
    this.activeWorkId.set(null);
    this.uploadError.set(null);
    this.dragOverUpload.set(false);
    this.previewImageDataUrl.set(null);
    this.uploadedFileMeta.set('');

    const defaultArtist = this.availableArtists()[0] ?? 'Sneha Deolay';
    const defaultService = this.api.activeServices()[0]?.name ?? 'Gel Polish with Nail Art';
    this.uploadForm.reset({
      title: '',
      category: 'Gel Art',
      artistName: defaultArtist,
      serviceName: defaultService,
      nailShape: 'Soft Almond',
      clientName: '',
      capturedDate: new Date().toISOString().slice(0, 10),
      shadeNotes: '',
      caption: '',
    });

    this.uploadDialogOpen.set(true);
    this.focusModalCloseButton();
  }

  protected closeUploadDialog(): void {
    this.uploadDialogOpen.set(false);
    this.uploadError.set(null);
    this.restoreFocus();
  }

  protected onUploadDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOverUpload.set(true);
  }

  protected onUploadDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragOverUpload.set(false);
  }

  protected async onUploadDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.dragOverUpload.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      await this.processImageFile(file);
    }
  }

  protected async onFileSelected(event: Event): Promise<void> {
    const inputEl = event.target instanceof HTMLInputElement ? event.target : null;
    const file = inputEl?.files?.[0];
    if (file) {
      await this.processImageFile(file);
    }
    if (inputEl) {
      inputEl.value = '';
    }
  }

  protected clearUploadedPreview(): void {
    this.previewImageDataUrl.set(null);
    this.uploadedFileMeta.set('');
    this.uploadError.set(null);
  }

  protected async submitClientWork(): Promise<void> {
    this.uploadForm.markAllAsTouched();
    this.uploadError.set(null);

    const imageDataUrl = this.previewImageDataUrl();
    if (!imageDataUrl) {
      this.uploadError.set('Please select or drop a client manicure photo (JPEG, PNG, or WebP).');
      return;
    }

    if (this.uploadForm.invalid) {
      this.uploadError.set('Please enter a set title, category, and artist name.');
      return;
    }

    const val = this.uploadForm.getRawValue();
    try {
      await this.api.createClientWork({
        title: val.title.trim(),
        category: val.category,
        artistName: val.artistName.trim(),
        serviceName: val.serviceName.trim(),
        nailShape: val.nailShape.trim(),
        clientName: val.clientName.trim(),
        capturedDate: val.capturedDate,
        shadeNotes: val.shadeNotes.trim(),
        caption: val.caption.trim(),
        imageDataUrl,
      });
      this.workCategoryFilter.set('All');
      this.workSearchQuery.set('');
      this.uploadDialogOpen.set(false);
      this.previewImageDataUrl.set(null);
      this.uploadedFileMeta.set('');
      this.liveAnnouncement.set(`Published ${val.title.trim()} to Latest Client Work Library.`);
      this.restoreFocus();
    } catch (error) {
      this.uploadError.set(error instanceof Error ? error.message : 'Could not publish client work.');
    }
  }

  protected async confirmDeleteWork(): Promise<void> {
    const target = this.deleteWorkTarget();
    if (!target) return;
    try {
      await this.api.deleteClientWork(target.id);
      if (this.activeWorkId() === target.id) {
        this.activeWorkId.set(null);
      }
      this.deleteWorkTarget.set(null);
    } catch {
      this.deleteWorkTarget.set(null);
    }
  }

  protected formatWorkDate(dateStr: string): string {
    if (!dateStr) return 'Recent';
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // Studio Ratings & Reviews handlers
  protected getRatingTier(score: number): RatingTier {
    const rounded = Math.min(5, Math.max(1, Math.round(score || 5)));
    return this.ratingTiers.find((t) => t.score === rounded) ?? this.ratingTiers[4];
  }

  protected setReviewRating(score: number): void {
    this.composerRating.set(score);
    this.reviewForm.controls.rating.setValue(score);
    const tier = this.getRatingTier(score);
    this.liveAnnouncement.set(`Selected ${score} out of 5 stars: ${tier.label}.`);
  }

  protected setEditReviewRating(score: number): void {
    this.editRating.set(score);
    this.editReviewForm.controls.rating.setValue(score);
  }

  protected onRatingRadiogroupKeydown(event: KeyboardEvent, target: 'composer' | 'edit'): void {
    const current = target === 'composer' ? this.composerRating() : this.editRating();
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      next = current >= 5 ? 1 : current + 1;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      next = current <= 1 ? 5 : current - 1;
    } else if (event.key === 'Home') {
      next = 1;
    } else if (event.key === 'End') {
      next = 5;
    }
    if (next === null) return;

    event.preventDefault();
    if (target === 'composer') {
      this.setReviewRating(next);
    } else {
      this.setEditReviewRating(next);
    }

    const group = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const radioButtons = group?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    radioButtons?.[next - 1]?.focus();
  }

  protected toggleStarFilter(stars: number): void {
    this.reviewRatingFilter.update((current) => (current === stars ? null : stars));
  }

  protected setReviewScope(scope: 'all' | 'mine'): void {
    this.reviewScopeFilter.set(scope);
  }

  protected async switchViewerMode(mode: ReviewViewerMode): Promise<void> {
    if (this.api.reviewViewerMode() === mode) return;
    if (mode === 'other') {
      this.editingReview.set(null);
      if (this.reviewScopeFilter() === 'mine') {
        this.reviewScopeFilter.set('all');
      }
    }
    try {
      await this.api.setReviewViewerMode(mode);
      this.liveAnnouncement.set(
        mode === 'other'
          ? 'Previewing studio reviews as another customer (all reviews read-only).'
          : 'Switched back to author view (your added reviews are editable).'
      );
    } catch {
      // Handled via toast notification
    }
  }

  protected async submitReview(): Promise<void> {
    this.reviewForm.markAllAsTouched();
    this.reviewSubmitError.set(null);

    if (this.reviewForm.invalid) {
      this.reviewSubmitError.set(
        'Please enter your name (2+ characters), pick a smiley star rating, and write a brief review (8+ characters).'
      );
      return;
    }

    const val = this.reviewForm.getRawValue();
    try {
      const created = await this.api.createReview({
        authorName: val.authorName.trim(),
        serviceName: val.serviceName.trim(),
        artistName: val.artistName.trim(),
        rating: Number(val.rating),
        headline: val.headline.trim(),
        comment: val.comment.trim(),
      });
      this.reviewRatingFilter.set(null);
      this.reviewScopeFilter.set('all');
      this.composerRating.set(5);
      this.reviewForm.reset({
        authorName: val.authorName.trim(),
        serviceName: this.api.activeServices()[0]?.name ?? 'Gel Polish with Nail Art',
        artistName: this.availableArtists()[0] ?? 'Sneha Deolay',
        rating: 5,
        headline: '',
        comment: '',
      });
      this.pulseHighlightedReview(created.id);
      this.liveAnnouncement.set('Your studio review has been published and is editable by you.');
    } catch (error) {
      this.reviewSubmitError.set(
        error instanceof Error ? error.message : 'Unable to publish your review.'
      );
    }
  }

  protected openEditReview(review: StudioReviewRecord): void {
    if (!review.canEdit) return;
    this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.editReviewError.set(null);
    this.editHoveredRating.set(null);
    this.editRating.set(review.rating);
    this.editReviewForm.reset({
      authorName: review.authorName,
      serviceName: review.serviceName || 'Gel Polish with Nail Art',
      artistName: review.artistName || 'Sneha Deolay',
      rating: review.rating,
      headline: review.headline,
      comment: review.comment,
    });
    this.editingReview.set(review);
    this.focusModalCloseButton();
  }

  protected closeEditReview(): void {
    this.editingReview.set(null);
    this.editReviewError.set(null);
    this.restoreFocus();
  }

  protected async submitEditReview(): Promise<void> {
    const target = this.editingReview();
    if (!target) return;
    this.editReviewForm.markAllAsTouched();
    this.editReviewError.set(null);

    if (this.editReviewForm.invalid) {
      this.editReviewError.set('Please check your name, rating, and review text (at least 8 characters).');
      return;
    }

    const val = this.editReviewForm.getRawValue();
    try {
      const updated = await this.api.updateReview(target.id, {
        authorName: val.authorName.trim(),
        serviceName: val.serviceName.trim(),
        artistName: val.artistName.trim(),
        rating: Number(val.rating),
        headline: val.headline.trim(),
        comment: val.comment.trim(),
      });
      this.editingReview.set(null);
      this.pulseHighlightedReview(updated.id);
      this.liveAnnouncement.set('Your review has been updated.');
      this.restoreFocus();
    } catch (error) {
      this.editReviewError.set(
        error instanceof Error ? error.message : 'Unable to update this review.'
      );
    }
  }

  private pulseHighlightedReview(id: string): void {
    if (this.highlightTimer) {
      clearTimeout(this.highlightTimer);
    }
    this.highlightedReviewId.set(id);
    this.highlightTimer = setTimeout(() => {
      this.highlightedReviewId.set(null);
      this.highlightTimer = null;
    }, 2200);
  }

  protected async confirmDeleteReview(): Promise<void> {
    const target = this.deleteReviewTarget();
    if (!target) return;
    try {
      await this.api.deleteReview(target.id);
      if (this.editingReview()?.id === target.id) {
        this.editingReview.set(null);
      }
      this.deleteReviewTarget.set(null);
      this.liveAnnouncement.set('Your review was deleted.');
    } catch {
      this.deleteReviewTarget.set(null);
    }
  }

  protected authorInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'NB';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  protected formatReviewDate(iso: string): string {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return 'Recently';
    return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  private async processImageFile(file: File): Promise<void> {
    this.uploadError.set(null);
    const allowedTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
    if (!allowedTypes.has(file.type.toLowerCase())) {
      this.uploadError.set('Unsupported file type. Please choose a JPEG, PNG, or WebP photo.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      this.uploadError.set('Photo is larger than 15 MB. Please choose a smaller file.');
      return;
    }

    this.processingImage.set(true);
    try {
      const optimized = await this.readAndOptimizeImage(file);
      this.previewImageDataUrl.set(optimized.dataUrl);
      this.uploadedFileMeta.set(`${file.name} · ${optimized.label}`);
    } catch {
      this.uploadError.set('Could not read the selected photo. Please try another JPEG, PNG, or WebP file.');
    } finally {
      this.processingImage.set(false);
    }
  }

  private readAndOptimizeImage(file: File): Promise<{ dataUrl: string; label: string }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('File read error'));
      reader.onload = () => {
        const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!rawDataUrl) {
          reject(new Error('Empty image data'));
          return;
        }

        const img = new Image();
        img.onerror = () => {
          // Fallback to raw data URL if under 4.5MB
          if (file.size <= 4.5 * 1024 * 1024) {
            resolve({ dataUrl: rawDataUrl, label: `${Math.max(1, Math.round(file.size / 1024))} KB` });
          } else {
            reject(new Error('Unsupported image format'));
          }
        };
        img.onload = () => {
          const maxDim = 1600;
          const needsResize = img.width > maxDim || img.height > maxDim || file.size > 2.2 * 1024 * 1024;
          if (!needsResize && file.size <= 4.5 * 1024 * 1024) {
            resolve({
              dataUrl: rawDataUrl,
              label: `${img.width}×${img.height} · ${Math.max(1, Math.round(file.size / 1024))} KB`,
            });
            return;
          }

          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({ dataUrl: rawDataUrl, label: `${Math.max(1, Math.round(file.size / 1024))} KB` });
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const outputMime = file.type === 'image/png' && file.size <= 2 * 1024 * 1024 ? 'image/png' : 'image/jpeg';
          const outUrl = canvas.toDataURL(outputMime, 0.88);
          const approxKb = Math.max(1, Math.round((outUrl.length * 3) / 4 / 1024));
          resolve({
            dataUrl: outUrl,
            label: `${targetW}×${targetH} · ${approxKb} KB`,
          });
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  private focusModalCloseButton(): void {
    setTimeout(() => {
      const root = this.hostEl.nativeElement as HTMLElement;
      const dialog = root.querySelector('[role="dialog"]');
      const firstFocusable = dialog?.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (firstFocusable instanceof HTMLElement) {
        firstFocusable.focus();
      }
    }, 0);
  }

  private trapModalFocus(event: KeyboardEvent): void {
    const root = this.hostEl.nativeElement as HTMLElement;
    const dialog = root.querySelector('[role="dialog"]');
    if (!dialog) return;
    const focusables = Array.from(
      dialog.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el): el is HTMLElement => el instanceof HTMLElement);
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private restoreFocus(): void {
    const target = this.lastFocusedElement;
    this.lastFocusedElement = null;
    if (target && target.isConnected) {
      setTimeout(() => target.focus(), 0);
    }
  }
}

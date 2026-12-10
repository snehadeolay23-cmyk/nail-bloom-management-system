import { Component, computed, ElementRef, HostListener, inject, input, output, signal } from '@angular/core';
import { type BookingPreset, NailBloomApiService, type NailServiceRecord } from '../../services/nail-bloom-api.service';
import { LucideIcon } from '../ui/lucide-icon.component';

export type PortfolioCategory = 'All Works' | 'Gel Art' | 'Soft Gel' | 'Poly Gel' | 'Bridal' | 'Chrome';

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
  imports: [LucideIcon],
  templateUrl: './studio-portfolio.html',
  styleUrl: './studio-portfolio.scss'
})
export class StudioPortfolio {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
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

  protected readonly selectedCategory = signal<PortfolioCategory>('All Works');
  protected readonly searchQuery = signal('');
  protected readonly selectedShade = signal<string | null>(null);
  protected readonly liveAnnouncement = signal('');
  protected readonly activeLookId = signal<string | null>(null);
  protected readonly activeArtistId = signal<string | null>(null);
  protected readonly failedImages = signal<Record<string, boolean>>({});

  private lastFocusedElement: HTMLElement | null = null;
  protected readonly heroImage = 'images/hero_nail_bloom_atelier_1796897062561.jpg';

  protected readonly studioMetrics = computed(() => [
    { value: '1,400+', label: 'Signature sets sculpted' },
    { value: String(this.api.activeServices().length || 5), label: 'Active nail treatments' },
    { value: String(this.api.activeStaff().length || 3), label: 'Resident nail artists' },
    { value: '4.9 / 5', label: 'Client satisfaction across Bengaluru' }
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
      bio: 'Founder of Nail Bloom Studio in Indiranagar. Known for ultra-fine hand-painted botanical motifs, healthy cuticle-first prep, and bespoke bridal manicures tailored to each client.',
      highlights: [
        'Certified Japanese Gel & Nail Health Educator',
        '650+ bridal and editorial nail sets designed',
        'Featured in Bengaluru Lifestyle & Beauty Edit'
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

  @HostListener('document:keydown', ['$event'])
  protected handleKeydown(event: KeyboardEvent): void {
    const hasModal = Boolean(this.activeLookId() || this.activeArtistId());
    if (!hasModal) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      if (this.activeLookId()) {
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

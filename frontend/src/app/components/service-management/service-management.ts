import { Component, computed, HostListener, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  type BookingPreset,
  NailBloomApiService,
  type NailServiceRecord,
} from '../../services/nail-bloom-api.service';
import { ConfirmDialog } from '../ui/confirm-dialog.component';
import { DialogFocusDirective } from '../ui/dialog-focus.directive';
import { LucideIcon } from '../ui/lucide-icon.component';
import { StatusBadge } from '../ui/status-badge.component';

@Component({
  selector: 'app-service-management',
  standalone: true,
  imports: [ReactiveFormsModule, LucideIcon, StatusBadge, ConfirmDialog, DialogFocusDirective],
  templateUrl: './service-management.html',
  styleUrl: './service-management.scss'
})
export class ServiceManagement {
  protected readonly api = inject(NailBloomApiService);
  private readonly fb = inject(FormBuilder);

  readonly initialTab = input<'services' | 'staff'>('services');
  readonly bookService = output<BookingPreset>();

  protected readonly searchTerm = signal('');
  protected readonly categoryFilter = signal('All');
  protected readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  protected readonly formOpen = signal(false);
  protected readonly editingService = signal<NailServiceRecord | null>(null);
  protected readonly deleteTarget = signal<NailServiceRecord | null>(null);
  protected readonly formError = signal<string | null>(null);

  protected readonly imagePresets = [
    { label: 'Botanical Rosewater Art', url: 'images/look_botanical_gel_art_1796897063102.jpg' },
    { label: 'Milky Pearl Soft Gel', url: 'images/look_soft_gel_extensions_1796897063111.jpg' },
    { label: 'Rosewood Micro-French', url: 'images/look_poly_gel_french_1796897065793.jpg' },
    { label: 'Champagne Bridal Pearl', url: 'images/look_bridal_pearl_set_1796897063574.jpg' },
    { label: 'Espresso & Mauve Chrome', url: 'images/look_chrome_glazed_set_1796897063812.jpg' },
  ];

  protected readonly serviceForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    category: ['Gel Care', Validators.required],
    durationMinutes: [60, [Validators.required, Validators.min(15)]],
    price: [1200, [Validators.required, Validators.min(0)]],
    availability: ['Mon–Sat · 09:00–19:00', Validators.required],
    imageUrl: ['images/look_botanical_gel_art_1796897063102.jpg'],
    description: [''],
    active: [true],
  });

  constructor() {
    this.serviceForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.formError()) {
        this.formError.set(null);
      }
    });
  }

  protected readonly categories = computed(() => {
    const unique = new Set(this.api.services().map((s) => s.category || 'Nail Care'));
    return ['All', ...Array.from(unique)];
  });

  protected readonly filteredServices = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const category = this.categoryFilter();
    const status = this.statusFilter();

    return this.api.services()
      .filter((s) => category === 'All' || s.category === category)
      .filter((s) => {
        if (status === 'active') return s.active;
        if (status === 'inactive') return !s.active;
        return true;
      })
      .filter((s) => {
        if (!query) return true;
        return [s.name, s.category, s.description, s.availability]
          .some((v) => v.toLowerCase().includes(query));
      });
  });

  protected readonly staffSchedules = computed(() => {
    const avail = this.api.availabilities();
    return this.api.staff().map((member) => {
      const days = avail.filter((a) => a.staffId === member.id);
      return {
        ...member,
        daysLabel: days.length > 0
          ? `${days.length} days / week · ${days[0].startTime.slice(0, 5)}–${days[0].endTime.slice(0, 5)}`
          : 'Schedule on request',
        upcomingCount: this.api.appointments().filter(
          (a) => a.staffId === member.id && a.status !== 'CANCELLED' && a.status !== 'COMPLETED' && a.status !== 'NO_SHOW'
        ).length,
      };
    });
  });

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.deleteTarget()) {
      this.deleteTarget.set(null);
    } else if (this.formOpen()) {
      this.closeForm();
    }
  }

  protected setSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }

  protected setCategory(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.categoryFilter.set(event.target.value);
    }
  }

  protected setStatus(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.statusFilter.set(event.target.value as 'all' | 'active' | 'inactive');
    }
  }

  protected openCreate(): void {
    this.editingService.set(null);
    this.formError.set(null);
    this.serviceForm.reset({
      name: '',
      category: 'Artistry',
      durationMinutes: 60,
      price: 1200,
      availability: 'Mon–Sat · 09:00–19:00',
      imageUrl: 'images/look_botanical_gel_art_1796897063102.jpg',
      description: '',
      active: true,
    });
    this.formOpen.set(true);
  }

  protected openEdit(service: NailServiceRecord): void {
    this.editingService.set(service);
    this.formError.set(null);
    this.serviceForm.reset({
      name: service.name,
      category: service.category || 'Nail Care',
      durationMinutes: service.durationMinutes,
      price: service.price,
      availability: service.availability || 'Mon–Sat · 09:00–19:00',
      imageUrl: service.imageUrl || 'images/look_botanical_gel_art_1796897063102.jpg',
      description: service.description || '',
      active: service.active,
    });
    this.formOpen.set(true);
  }

  protected closeForm(): void {
    this.formOpen.set(false);
    this.editingService.set(null);
    this.formError.set(null);
  }

  protected async saveService(): Promise<void> {
    if (this.serviceForm.invalid) {
      this.serviceForm.markAllAsTouched();
      this.formError.set('Please complete all required service fields.');
      return;
    }

    const raw = this.serviceForm.getRawValue();
    const payload = {
      name: raw.name.trim(),
      category: raw.category.trim(),
      durationMinutes: Number(raw.durationMinutes),
      price: Number(raw.price),
      availability: raw.availability.trim(),
      imageUrl: raw.imageUrl.trim(),
      description: raw.description.trim(),
      active: raw.active,
    };

    try {
      const editing = this.editingService();
      if (editing) {
        await this.api.updateService(editing.id, payload);
      } else {
        await this.api.createService(payload);
      }
      this.closeForm();
    } catch (err) {
      this.formError.set(err instanceof Error ? err.message : 'Unable to save service.');
    }
  }

  protected async toggleActive(service: NailServiceRecord): Promise<void> {
    await this.api.updateService(
      service.id,
      {
        name: service.name,
        category: service.category,
        description: service.description,
        durationMinutes: service.durationMinutes,
        price: service.price,
        availability: service.availability,
        imageUrl: service.imageUrl,
        active: !service.active,
      },
      true
    );
  }

  protected async confirmDelete(): Promise<void> {
    const target = this.deleteTarget();
    if (!target) return;
    try {
      await this.api.deleteService(target.id);
    } finally {
      this.deleteTarget.set(null);
    }
  }
}

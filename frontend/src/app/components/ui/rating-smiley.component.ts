import { Component, input } from '@angular/core';

@Component({
  selector: 'app-rating-smiley',
  standalone: true,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      [attr.data-tier]="normalizedRating()"
    >
      @switch (normalizedRating()) {
        @case (1) {
          <!-- 1 Star: Needs care (Soft crimson blush face + empathetic frown + tear) -->
          <circle cx="16" cy="16" r="13.5" fill="#FDE4E8" stroke="#C94A5A" stroke-width="1.8" />
          <path d="M9.5 11.8l3 1.4" stroke="#8F2433" stroke-width="1.8" stroke-linecap="round" />
          <path d="M22.5 11.8l-3 1.4" stroke="#8F2433" stroke-width="1.8" stroke-linecap="round" />
          <circle cx="11.2" cy="15" r="1.4" fill="#8F2433" />
          <circle cx="20.8" cy="15" r="1.4" fill="#8F2433" />
          <path d="M11.2 22c1.2-2 2.8-2.9 4.8-2.9s3.6.9 4.8 2.9" stroke="#8F2433" stroke-width="2" stroke-linecap="round" />
          <path d="M22.6 17.5c0 1.2-.9 2-1.8 2s-1.7-.8-1.7-2c0-.9.9-1.9 1.7-2.8.9.9 1.8 1.9 1.8 2.8z" fill="#E36D7E" />
        }
        @case (2) {
          <!-- 2 Stars: Fair (Warm amber face + unsure mouth + raised brow) -->
          <circle cx="16" cy="16" r="13.5" fill="#FFF0DB" stroke="#D97724" stroke-width="1.8" />
          <path d="M9.5 11.5c1-.7 2-.8 3-.3" stroke="#944B0E" stroke-width="1.7" stroke-linecap="round" />
          <path d="M19.5 12.2h3" stroke="#944B0E" stroke-width="1.7" stroke-linecap="round" />
          <circle cx="11.3" cy="15" r="1.45" fill="#944B0E" />
          <circle cx="20.7" cy="15" r="1.45" fill="#944B0E" />
          <path d="M11 20.5c1.8-.4 3.4-.5 5.2-.3 1.6.1 3.1.5 4.8 1" stroke="#944B0E" stroke-width="2" stroke-linecap="round" />
        }
        @case (3) {
          <!-- 3 Stars: Pleasant (Fresh sage-mint glow + warm gentle smile + rosy cheeks) -->
          <circle cx="16" cy="16" r="13.5" fill="#E9F6EC" stroke="#4F8A5B" stroke-width="1.8" />
          <ellipse cx="9.2" cy="17.8" rx="2" ry="1.2" fill="#9FD3AA" />
          <ellipse cx="22.8" cy="17.8" rx="2" ry="1.2" fill="#9FD3AA" />
          <circle cx="11.4" cy="14.2" r="1.5" fill="#2E6139" />
          <circle cx="20.6" cy="14.2" r="1.5" fill="#2E6139" />
          <path d="M11.2 19.2c1.4 1.7 3 2.4 4.8 2.4s3.4-.7 4.8-2.4" stroke="#2E6139" stroke-width="2" stroke-linecap="round" />
        }
        @case (4) {
          <!-- 4 Stars: Loved it (Rose-petal blush + joyful arched eyes + beaming grin) -->
          <circle cx="16" cy="16" r="13.5" fill="#FCE8F0" stroke="#D6577B" stroke-width="1.8" />
          <ellipse cx="8.8" cy="17.4" rx="2.3" ry="1.3" fill="#F29DB6" />
          <ellipse cx="23.2" cy="17.4" rx="2.3" ry="1.3" fill="#F29DB6" />
          <path d="M9.6 14.2c.8-1.4 2.4-1.4 3.2 0" stroke="#7E213D" stroke-width="2" stroke-linecap="round" />
          <path d="M19.2 14.2c.8-1.4 2.4-1.4 3.2 0" stroke="#7E213D" stroke-width="2" stroke-linecap="round" />
          <path d="M10.4 18.4c1.3 2.8 3.3 4.1 5.6 4.1s4.3-1.3 5.6-4.1z" fill="#FFFFFF" stroke="#7E213D" stroke-width="1.75" stroke-linejoin="round" />
        }
        @default {
          <!-- 5 Stars: Obsessed (Radiant gold glow + joyful crescent/star eyes + celebratory open smile + sparkles) -->
          <circle cx="16" cy="16" r="13.5" fill="#FFF3C9" stroke="#E59A1A" stroke-width="1.85" />
          <ellipse cx="8.6" cy="17.3" rx="2.4" ry="1.35" fill="#F4A8BC" />
          <ellipse cx="23.4" cy="17.3" rx="2.4" ry="1.35" fill="#F4A8BC" />
          <path d="M11.3 11.2l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z" fill="#6B4705" />
          <path d="M20.7 11.2l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z" fill="#6B4705" />
          <path d="M10.2 18.2c1.2 3.1 3.3 4.6 5.8 4.6s4.6-1.5 5.8-4.6z" fill="#FFFFFF" stroke="#6B4705" stroke-width="1.75" stroke-linejoin="round" />
          <path d="M12.5 21.4c1 .8 2.2 1.2 3.5 1.2s2.5-.4 3.5-1.2" stroke="#D6577B" stroke-width="1.5" stroke-linecap="round" />
          <path d="M26.5 4.5l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z" fill="#E59A1A" />
          <path d="M5.2 5.2l.5 1.1 1.1.5-1.1.5-.5 1.1-.5-1.1-1.1-.5 1.1-.5z" fill="#D6577B" />
        }
      }
    </svg>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
      flex-shrink: 0;
    }
  `]
})
export class RatingSmiley {
  readonly rating = input.required<number>();
  readonly size = input<number>(28);

  protected normalizedRating(): 1 | 2 | 3 | 4 | 5 {
    const rounded = Math.round(this.rating() || 5);
    if (rounded <= 1) return 1;
    if (rounded === 2) return 2;
    if (rounded === 3) return 3;
    if (rounded === 4) return 4;
    return 5;
  }
}

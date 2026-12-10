import { Component, inject } from '@angular/core';
import { NailBloomApiService } from '../../services/nail-bloom-api.service';
import { LucideIcon } from './lucide-icon.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [LucideIcon],
  template: `
    <div class="toast-stack" role="region" aria-label="Notifications" aria-live="polite">
      @for (toast of api.toasts(); track toast.id) {
        <div
          [class]="'toast-item ' + toast.kind"
          role="status"
          (mouseenter)="api.pauseToast(toast.id)"
          (mouseleave)="api.resumeToast(toast.id)"
          (focusin)="api.pauseToast(toast.id)"
          (focusout)="api.resumeToast(toast.id)"
        >
          <app-lucide-icon
            [name]="toast.kind === 'error' ? 'alert-circle' : (toast.kind === 'info' ? 'info' : 'check-circle-2')"
            [size]="20"
          />
          <div class="toast-copy">
            <strong>{{ toast.title }}</strong>
            @if (toast.detail) {
              <span>{{ toast.detail }}</span>
            }
          </div>
          <button
            type="button"
            class="toast-dismiss"
            aria-label="Dismiss notification"
            (click)="api.dismissToast(toast.id)"
          >
            <app-lucide-icon name="x" [size]="16" />
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      z-index: 90;
      right: 24px;
      bottom: 24px;
      display: grid;
      gap: 10px;
      width: min(380px, calc(100vw - 32px));
      pointer-events: none;
    }
    .toast-item {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 14px 16px;
      border: 1px solid #EADCE0;
      border-radius: 12px;
      background: #FFFFFF;
      color: #543448;
      box-shadow: 0 12px 28px rgba(84, 52, 72, 0.14);
      animation: nb-toast-in 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      transition: transform 0.16s ease, box-shadow 0.16s ease;
    }
    .toast-item:hover {
      transform: translateY(-1px);
      box-shadow: 0 14px 32px rgba(84, 52, 72, 0.18);
    }
    @keyframes nb-toast-in {
      from {
        opacity: 0;
        transform: translateY(10px) scale(0.97);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
    .toast-item.success { border-color: #C7D8CB; color: #2E5238; }
    .toast-item.info { border-color: #E3C9D1; color: #543448; }
    .toast-item.error { border-color: #E7BFC7; color: #843643; }
    .toast-copy { display: grid; gap: 2px; flex: 1; min-width: 0; }
    .toast-copy strong { font-size: 14px; font-weight: 600; color: #543448; }
    .toast-copy span { font-size: 13px; color: #77717A; }
    .toast-dismiss {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: 6px;
      color: #77717A;
      background: transparent;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .toast-dismiss:hover { background: #F4DDE3; color: #543448; }
    @media (max-width: 900px) {
      .toast-stack {
        bottom: 84px;
        right: 12px;
        left: 12px;
        width: auto;
      }
    }
  `]
})
export class ToastContainer {
  protected readonly api = inject(NailBloomApiService);
}

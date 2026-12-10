import { Component, HostListener, input, output } from '@angular/core';
import { DialogFocusDirective } from './dialog-focus.directive';
import { LucideIcon } from './lucide-icon.component';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [LucideIcon, DialogFocusDirective],
  template: `
    @if (open()) {
      <div class="nb-modal-backdrop" (click)="cancelled.emit()">
        <section
          class="nb-confirm-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="nb-confirm-title"
          appDialogFocus
          (click)="$event.stopPropagation()"
        >
          <div class="confirm-badge" aria-hidden="true">
            <app-lucide-icon name="alert-circle" [size]="22" />
          </div>
          <h2 id="nb-confirm-title">{{ title() }}</h2>
          <p>{{ message() }}</p>
          <div class="nb-dialog-actions center">
            <button class="nb-btn nb-btn-secondary" type="button" (click)="cancelled.emit()">
              {{ cancelLabel() }}
            </button>
            <button class="nb-btn nb-btn-danger" type="button" [disabled]="busy()" (click)="confirmed.emit()">
              {{ busy() ? 'Working...' : confirmLabel() }}
            </button>
          </div>
        </section>
      </div>
    }
  `,
  styles: [`
    .nb-confirm-dialog {
      width: min(100%, 440px);
      padding: 28px;
      border: 1px solid #EADCE0;
      border-radius: 16px;
      background: #FFFFFF;
      text-align: center;
      box-shadow: 0 20px 56px rgba(84, 52, 72, 0.22);
    }
    .confirm-badge {
      display: grid;
      width: 48px;
      height: 48px;
      margin: 0 auto 14px;
      place-items: center;
      border-radius: 50%;
      color: #843643;
      background: #FCEBEE;
    }
    h2 {
      margin: 0;
      color: #543448;
      font-family: 'Playfair Display', Georgia, serif;
      font-size: 22px;
      font-weight: 600;
    }
    p {
      margin: 10px 0 22px;
      color: #77717A;
      font-size: 14px;
      line-height: 1.55;
    }
    .nb-dialog-actions.center {
      display: flex;
      justify-content: center;
      gap: 12px;
    }
    @media (max-width: 600px) {
      .nb-confirm-dialog {
        padding: 22px 16px;
      }
      .nb-dialog-actions.center {
        flex-direction: column-reverse;
        align-items: stretch;
      }
    }
  `]
})
export class ConfirmDialog {
  readonly open = input(false);
  readonly title = input('Confirm action');
  readonly message = input('');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Keep');
  readonly busy = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.cancelled.emit();
    }
  }
}

import { Directive, ElementRef, HostListener, inject, OnDestroy, OnInit } from '@angular/core';

const FOCUSABLE_SELECTOR = [
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'button:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

@Directive({
  selector: '[appDialogFocus]',
  standalone: true,
})
export class DialogFocusDirective implements OnInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private previousActive: HTMLElement | null = null;
  private rafId: number | null = null;

  ngOnInit(): void {
    this.previousActive =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    this.rafId = requestAnimationFrame(() => {
      const host = this.el.nativeElement;
      if (!host.isConnected) return;

      // Prefer the first form field or primary interactive button (not just the close X button when inputs exist)
      const firstFormField = host.querySelector(
        'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])'
      );
      if (firstFormField instanceof HTMLElement) {
        firstFormField.focus({ preventScroll: true });
        return;
      }

      const firstFocusable = host.querySelector(FOCUSABLE_SELECTOR);
      if (firstFocusable instanceof HTMLElement) {
        firstFocusable.focus({ preventScroll: true });
      }
    });
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const host = this.el.nativeElement;
    const focusables = Array.from(host.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      (node): node is HTMLElement =>
        node instanceof HTMLElement &&
        (node.offsetParent !== null || getComputedStyle(node).position === 'fixed')
    );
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

  ngOnDestroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    const target = this.previousActive;
    this.previousActive = null;
    if (target && target.isConnected) {
      requestAnimationFrame(() => {
        if (target.isConnected) {
          target.focus({ preventScroll: true });
        }
      });
    }
  }
}

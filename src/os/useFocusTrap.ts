import { useEffect, type RefObject } from 'react';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Minimal Tab trap for modal dialogs (P1 a11y fix): while `active`, Tab /
 * Shift+Tab cycle through the focusable descendants of `ref` instead of
 * escaping behind the overlay. Extracted from ConfirmPopover's inline trap
 * so AboutDialog / Spotlight / ActivitiesOverview / IslandPanel share one
 * behaviour. Elements with tabindex="-1" (combobox options, panel shell)
 * stay programmatically focusable but out of the Tab order.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    if (!active) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;
      const root = ref.current;
      if (!root) return;
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      const index = focusables.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey
        ? focusables[index <= 0 ? focusables.length - 1 : index - 1]
        : focusables[index < 0 || index === focusables.length - 1 ? 0 : index + 1];
      next?.focus();
    }
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [ref, active]);
}

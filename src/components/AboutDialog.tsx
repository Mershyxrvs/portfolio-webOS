import { useEffect, useRef } from 'react';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { useFocusTrap } from '../os/useFocusTrap';

export function AboutDialog({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, true);

  useEffect(() => {
    // Focus the OK button on open; restore focus to whoever opened the
    // dialog (the logo menu button) when it closes, instead of <body>.
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/30 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={content.copy.shell.aboutDialogHeading}
        className="glass glass-scrim w-full max-w-sm rounded-[var(--os-radius-lg)] p-6 text-center"
      >
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-pink-400 text-xl font-semibold text-white">
          {content.identity.avatarInitials}
        </div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          {content.identity.name}
        </h2>
        <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">{content.identity.role}</p>
        <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
          {content.copy.shell.aboutDialogHeading}
        </p>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          {fillTemplate(content.copy.shell.versionLabel, { version: content.version })}
        </p>
        <button
          ref={closeRef}
          type="button"
          aria-label={content.copy.shell.closeAboutDialogLabel}
          onClick={onClose}
          className="mt-5 rounded-lg bg-blue-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          {content.copy.shell.okButton}
        </button>
      </div>
    </div>
  );
}

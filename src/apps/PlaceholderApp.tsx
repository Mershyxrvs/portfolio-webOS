import type { AppEntry } from './registry';

export function PlaceholderApp({ app }: { app: AppEntry }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-neutral-700 dark:text-neutral-200">
      <span aria-hidden="true" className="text-5xl">{app.glyph}</span>
      <h3 className="text-lg font-semibold">{app.title}</h3>
      <p className="max-w-sm text-sm opacity-80">
        This window is a placeholder in the desktop shell. Its real content arrives in a later ticket;
        the window itself (open, drag, minimize, maximize, close) already works.
      </p>
    </div>
  );
}

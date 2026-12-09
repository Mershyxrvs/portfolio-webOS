import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import type { AppEntry, AppId } from '../apps/registry';
import type { WindowState } from '../os/windowManager';
import { useMotionDisabled } from '../os/motion';
import { content } from '../content/content';
import { AppIcon } from './AppIcon';

export interface OverviewPreview {
  app: AppEntry;
  win: WindowState;
}

interface Props {
  previews: OverviewPreview[];
  onSelect: (appId: AppId) => void;
  onClose: () => void;
}

/**
 * GNOME-style Activities overview (v2 ticket 03): stylized preview cards
 * (icon, title, mini titlebar, glass tint) built from registry + WM state —
 * deliberately not live window clones. Esc/backdrop closes with no WM
 * change; selecting a preview restores/focuses via the caller's WM actions.
 * Focus follows the Spotlight/AboutDialog pattern: first preview (or the
 * container when empty) on open, opener restored on unmount.
 */
export function ActivitiesOverview({ previews, onSelect, onClose }: Props) {
  const motionDisabled = useMotionDisabled();
  const containerRef = useRef<HTMLDivElement>(null);
  const firstPreviewRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (firstPreviewRef.current) firstPreviewRef.current.focus();
    else containerRef.current?.focus();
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

  const transition = motionDisabled ? { duration: 0 } : { type: 'spring' as const, stiffness: 320, damping: 26 };

  return (
    <motion.div
      data-testid="activities-backdrop"
      data-motion-disabled={motionDisabled ? 'true' : 'false'}
      initial={motionDisabled ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={transition}
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/45 p-6 pt-[10vh] backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={content.copy.shell.activitiesButton}
        data-testid="activities-overview"
        className="w-full max-w-3xl outline-none"
      >
        {previews.length > 0 ? (
          <ul className="grid list-none grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4 p-0">
            {previews.map(({ app, win }, i) => (
              <li key={app.id}>
                <motion.button
                  ref={i === 0 ? firstPreviewRef : undefined}
                  type="button"
                  data-testid={`overview-preview-${app.id}`}
                  data-status={win.status}
                  data-app-id={app.id}
                  aria-label={content.copy.shell.activitiesPreviewLabel.replace('{title}', app.title)}
                  onClick={() => onSelect(app.id)}
                  initial={motionDisabled ? { opacity: 1 } : { opacity: 0, scale: 0.92, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={motionDisabled ? { duration: 0 } : { type: 'spring' as const, stiffness: 320, damping: 24, delay: i * 0.03 }}
                  className="glass-window flex w-full flex-col overflow-hidden rounded-xl text-left shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {/* Mini titlebar */}
                  <span className="flex h-7 shrink-0 items-center gap-1.5 px-2.5" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-[#ff5f57] ring-1 ring-black/15" />
                    <span className="h-2 w-2 rounded-full bg-[#febc2e] ring-1 ring-black/15" />
                    <span className="h-2 w-2 rounded-full bg-[#28c840] ring-1 ring-black/15" />
                    <span className="font-mono-os ml-1 truncate text-[10px] text-neutral-600 dark:text-neutral-300">
                      {app.windowPath}
                    </span>
                  </span>
                  <span className="flex flex-col items-center gap-2 px-3 py-5">
                    <AppIcon app={app} className="h-14 w-14 rounded-[14px]" iconClassName="h-7 w-7" />
                    <span className="text-sm font-medium text-neutral-800 dark:text-neutral-100">{app.title}</span>
                    {win.status === 'minimized' && (
                      <span className="rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-medium text-white">
                        {content.copy.shell.activitiesMinimized}
                      </span>
                    )}
                  </span>
                </motion.button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="glass rounded-xl px-4 py-6 text-center text-sm text-neutral-700 dark:text-neutral-200">
            {content.copy.shell.activitiesEmptyState}
          </p>
        )}
      </div>
    </motion.div>
  );
}

import { APPS, type AppId } from '../apps/registry';
import { AppIcon } from './AppIcon';

export function DesktopIcons({ onOpenApp }: { onOpenApp: (id: AppId, source?: 'dock' | 'desktop') => void }) {
  return (
    <div className="fixed left-3 top-12 z-[1] flex flex-col gap-4" aria-label="Desktop icons">
      {APPS.map((app) => (
        <button
          key={app.id}
          type="button"
          aria-label={`Open ${app.title}`}
          data-desktop-app={app.id}
          onClick={() => onOpenApp(app.id, 'desktop')}
          className="group flex w-[76px] flex-col items-center gap-1 rounded-lg p-1.5 text-white drop-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span className="transition group-hover:brightness-110">
            <AppIcon app={app} variant="folder" />
          </span>
          {/* Dark pill keeps white label text legible over bright wallpaper areas. */}
          <span className="rounded bg-black/45 px-1 text-[11px] font-medium leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]">
            {app.title}
          </span>
        </button>
      ))}
    </div>
  );
}

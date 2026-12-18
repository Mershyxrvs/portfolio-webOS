import { Moon, Sun } from 'lucide-react';
import { content } from '../content/content';
import type { Theme } from '../os/theme';

interface Props {
  theme: Theme;
  onToggleTheme: () => void;
  /** `circle`: mobile glass header button. `compact`: menu-bar button. */
  variant?: 'circle' | 'compact';
}

/** Shared theme-toggle button used by the menu bar and the mobile shell. */
export function ThemeToggleButton({ theme, onToggleTheme, variant = 'circle' }: Props) {
  const { shell } = content.copy;
  const className =
    variant === 'compact'
      ? 'rounded-md px-2 py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500'
      : 'glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500';
  return (
    <button
      type="button"
      aria-label={shell.toggleThemeLabel}
      onClick={onToggleTheme}
      title={theme === 'dark' ? shell.switchToLight : shell.switchToDark}
      className={className}
    >
      {theme === 'dark' ? (
        <Sun aria-hidden="true" className="h-4 w-4" />
      ) : (
        <Moon aria-hidden="true" className="h-4 w-4" />
      )}
    </button>
  );
}

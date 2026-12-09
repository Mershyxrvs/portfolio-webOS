import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import type { Theme } from '../os/theme';
import type { Point } from '../os/motion';
import type { AppId } from './registry';
import type { ShellAppRef, TerminalSeams } from './terminalShell';

export type TerminalSessionStatus = 'open' | 'minimized' | 'closed';

export interface TerminalContextValue {
  seams: TerminalSeams;
  closeSelf(): void;
  lines: string[];
  setLines: (update: string[] | ((prev: string[]) => string[])) => void;
  history: string[];
  setHistory: (update: string[] | ((prev: string[]) => string[])) => void;
}

const TerminalContext = createContext<TerminalContextValue | null>(null);

/** Welcome line for a fresh session — copy from the content module. */
export function terminalWelcomeLines(): string[] {
  return [fillTemplate(content.copy.terminal.welcomeLine, { name: content.identity.name })];
}

interface ProviderProps {
  theme: Theme;
  setTheme(theme: Theme): void;
  openApp(id: AppId, originPoint?: Point | null): void;
  closeApp(id: AppId, originPoint?: Point | null): void;
  closeSelf(): void;
  apps: ShellAppRef[];
  /**
   * Window-manager (desktop) or sheet (mobile) status of the terminal.
   * The provider stays mounted while the window is minimized (the window
   * itself unmounts), so output/history survive minimize/restore here;
   * a transition into 'closed' resets to a fresh session.
   */
  sessionStatus: TerminalSessionStatus;
  children: ReactNode;
}

export function TerminalProvider({
  theme, setTheme, openApp, closeApp, closeSelf, apps, sessionStatus, children,
}: ProviderProps) {
  const [lines, setLines] = useState<string[]>(terminalWelcomeLines);
  const [history, setHistory] = useState<string[]>([]);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const prevStatus = useRef(sessionStatus);

  useEffect(() => {
    if (sessionStatus === 'closed' && prevStatus.current !== 'closed') {
      setLines(terminalWelcomeLines());
      setHistory([]);
    }
    prevStatus.current = sessionStatus;
  }, [sessionStatus]);

  const seams = useMemo<TerminalSeams>(
    () => ({
      apps,
      getTheme: () => themeRef.current,
      setTheme,
      openApp,
      closeApp,
    }),
    [apps, setTheme, openApp, closeApp],
  );

  const value = useMemo<TerminalContextValue>(
    () => ({ seams, closeSelf, lines, setLines, history, setHistory }),
    [seams, closeSelf, lines, history],
  );

  return <TerminalContext.Provider value={value}>{children}</TerminalContext.Provider>;
}

export function useTerminalContext(): TerminalContextValue | null {
  return useContext(TerminalContext);
}

/** Stable no-op callbacks for use when no provider is mounted (standalone render). */
export function useStableNoop(): () => void {
  return useCallback(() => {}, []);
}

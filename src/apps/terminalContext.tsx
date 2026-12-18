import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';
import type { Theme } from '../os/theme';
import type { Point } from '../os/motion';
import type { AppId } from './registry';
import { neofetchLinesFor, type ShellAppRef, type TerminalSeams } from './terminalShell';

export type TerminalSessionStatus = 'open' | 'minimized' | 'closed';

export interface TerminalContextValue {
  seams: TerminalSeams;
  closeSelf(): void;
  lines: string[];
  setLines: (update: string[] | ((prev: string[]) => string[])) => void;
  history: string[];
  setHistory: (update: string[] | ((prev: string[]) => string[])) => void;
  /** When the current session started (epoch ms); uptime derives from it. */
  sessionStartedAt: number;
}

const TerminalContext = createContext<TerminalContextValue | null>(null);

interface ProviderProps {
  theme: Theme;
  setTheme(theme: Theme): void;
  openApp(id: AppId, originPoint?: Point | null): void;
  closeApp(id: AppId, originPoint?: Point | null): void;
  /** Open a project detail (`demoexam`); optional so standalone renders keep working. */
  openProject?(projectId: string, originPoint?: Point | null): void;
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
  theme, setTheme, openApp, closeApp, openProject, closeSelf, apps, sessionStatus, children,
}: ProviderProps) {
  const [sessionStartedAt, setSessionStartedAt] = useState<number>(() => Date.now());
  // Fresh session (v4-05): banner + neofetch block via the one direct
  // function, uptime pinned at session start so it reads `0s`.
  const [lines, setLines] = useState<string[]>(() =>
    neofetchLinesFor({ sessionStartedAt, now: () => sessionStartedAt }),
  );
  const [history, setHistory] = useState<string[]>([]);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const prevStatus = useRef(sessionStatus);

  useEffect(() => {
    if (sessionStatus === 'closed' && prevStatus.current !== 'closed') {
      // Fresh session: new clock + banner reprinted (uptime back to 0s).
      // Minimize never reaches here, so restore never reprints.
      const startedAt = Date.now();
      setSessionStartedAt(startedAt);
      setLines(neofetchLinesFor({ sessionStartedAt: startedAt, now: () => startedAt }));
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
      openProject,
      sessionStartedAt,
      now: () => Date.now(),
    }),
    [apps, setTheme, openApp, closeApp, openProject, sessionStartedAt],
  );

  const value = useMemo<TerminalContextValue>(
    () => ({ seams, closeSelf, lines, setLines, history, setHistory, sessionStartedAt }),
    [seams, closeSelf, lines, history, sessionStartedAt],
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

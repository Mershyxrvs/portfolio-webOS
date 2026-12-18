import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { content } from '../content/content';
import {
  completeInput, executeCommand, neofetchLinesFor, pushHistory, type TerminalSeams,
} from './terminalShell';
import { useStableNoop, useTerminalContext } from './terminalContext';
import { dockIconSelector, measureElementCenter } from '../os/motion';

const FALLBACK_SEAMS: TerminalSeams = {
  apps: [],
  getTheme: () => 'light',
  setTheme: () => {},
  openApp: () => {},
  closeApp: () => {},
};

type OutputSegment =
  | { kind: 'banner'; lines: string[] }
  | { kind: 'line'; text: string };

/**
 * Group contiguous runs equal to the copy ASCII banner (fresh-session print
 * and every `neofetch` reprint) so they render as one scalable <pre>; all
 * other lines render as before. Matching is by content-copy equality, so
 * the grouping needs no extra state in the line list.
 */
function segmentOutput(lines: string[], asciiArt: string[]): OutputSegment[] {
  const segments: OutputSegment[] = [];
  let i = 0;
  while (i < lines.length) {
    const isBannerStart =
      asciiArt.length > 0 &&
      lines.slice(i, i + asciiArt.length).every((l, j) => l === asciiArt[j]);
    if (isBannerStart) {
      segments.push({ kind: 'banner', lines: lines.slice(i, i + asciiArt.length) });
      i += asciiArt.length;
    } else {
      segments.push({ kind: 'line', text: lines[i] ?? '' });
      i += 1;
    }
  }
  return segments;
}

/**
 * Simulated terminal window. Input is a real <input> after the prompt for
 * a11y/keyboard support. Session lines/history come from the provider
 * above the window frame so they survive minimize (window unmounts) and
 * reset on close; without a provider, local state is used as a fallback.
 */
export function TerminalWindow() {
  const copy = content.copy.terminal;
  const ctx = useTerminalContext();
  const noopCloseSelf = useStableNoop();

  const fallbackStartedAt = useRef(Date.now()).current;
  const [localLines, setLocalLines] = useState<string[]>(() =>
    neofetchLinesFor({ sessionStartedAt: fallbackStartedAt, now: () => fallbackStartedAt }),
  );
  const [localHistory, setLocalHistory] = useState<string[]>([]);
  const lines = ctx?.lines ?? localLines;
  const setLines = ctx?.setLines ?? setLocalLines;
  const history = ctx?.history ?? localHistory;
  const setHistory = ctx?.setHistory ?? setLocalHistory;
  const seams = ctx?.seams ?? {
    ...FALLBACK_SEAMS,
    sessionStartedAt: fallbackStartedAt,
    now: () => Date.now(),
  };
  const closeSelf = ctx?.closeSelf ?? noopCloseSelf;

  const [input, setInput] = useState('');
  const [navIndex, setNavIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = input;
    const nextHistory = pushHistory(history, value);
    // Origin for `open`/`close` launches: this terminal window's center,
    // measured before any dispatch unmounts/moves windows.
    const originPoint = measureElementCenter('[data-app-id="terminal"]');
    const result = executeCommand(value, seams, nextHistory, originPoint);
    if (result.clear) {
      setLines([]);
    } else {
      const echoLine = value.trim() ? `${copy.prompt} ${value}` : copy.prompt;
      setLines((prev) => [...prev, echoLine, ...result.lines]);
    }
    setHistory(nextHistory);
    setInput('');
    setNavIndex(null);
    setDraft('');
    if (result.exit || result.closesTerminal) {
      // The input unmounts with the window; land focus on the terminal's
      // persistent dock button (WindowFrame's keyboard-close target) instead
      // of dropping it to <body>. On mobile the sheet-close focus restore
      // to the home grid runs after this and wins.
      document.querySelector<HTMLElement>(dockIconSelector('terminal'))?.focus();
    }
    if (result.exit) closeSelf();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      if (navIndex === null) {
        setDraft(input);
        setNavIndex(history.length - 1);
        setInput(history[history.length - 1] ?? '');
      } else if (navIndex > 0) {
        const next = navIndex - 1;
        setNavIndex(next);
        setInput(history[next] ?? '');
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (navIndex === null) return;
      if (navIndex < history.length - 1) {
        const next = navIndex + 1;
        setNavIndex(next);
        setInput(history[next] ?? '');
      } else {
        setNavIndex(null);
        setInput(draft);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      setInput((prev) => completeInput(prev, seams.apps.map((a) => a.id)));
    }
  }

  // Dark terminal surface in both themes (Linux-styled); text contrast kept high.
  return (
    <div
      data-testid="terminal"
      className="flex h-full min-h-0 flex-col bg-neutral-950 font-mono text-[13px] leading-relaxed text-neutral-200"
      onPointerDown={() => inputRef.current?.focus()}
    >
      {/* container-type makes the banner's cqw sizing track this terminal's
          width (desktop window or mobile sheet), not the viewport. */}
      <div ref={scrollRef} data-testid="terminal-scroll" className="min-h-0 flex-1 overflow-y-auto p-3 [container-type:inline-size]">
        <div data-testid="terminal-output" role="log" aria-live="polite" aria-atomic="false" aria-label={copy.outputLabel}>
          {segmentOutput(lines, copy.asciiArt).map((segment, i) =>
            segment.kind === 'banner' ? (
              <pre
                key={i}
                data-testid="terminal-banner"
                aria-hidden="true"
                className="max-w-full overflow-x-auto whitespace-pre font-mono leading-tight text-green-300"
                style={{ fontSize: 'clamp(5px, 2.4cqw, 13px)' }}
              >
                {segment.lines.join('\n')}
              </pre>
            ) : (
              <div key={i} className="whitespace-pre-wrap break-words">{segment.text || ' '}</div>
            ),
          )}
        </div>
      </div>
      {/* Prompt+input row is pinned below the scrolling output (not inside
          it), so it stays visible/reachable in a mobile sheet when the soft
          keyboard opens; output autoscrolls to the newest line above. */}
      <form onSubmit={submit} className="flex min-h-11 shrink-0 items-baseline gap-2 px-3 pb-3 pt-1 max-md:items-center">
        <span aria-hidden="true" className="shrink-0 select-none text-green-400">{copy.prompt}</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (navIndex !== null) { setNavIndex(null); setDraft(''); }
          }}
          onKeyDown={onKeyDown}
          onFocus={(e) => {
            try { e.currentTarget.scrollIntoView({ block: 'nearest' }); } catch { /* jsdom/no-op */ }
          }}
          aria-label={copy.inputLabel}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          enterKeyHint="go"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-[16px] text-neutral-100 caret-green-300 outline-none max-md:min-h-11 md:text-[13px]"
        />
      </form>
    </div>
  );
}

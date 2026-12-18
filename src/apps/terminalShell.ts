import { content } from '../content/content';
import type { Theme } from '../os/theme';
import type { Point } from '../os/motion';
import type { AppId } from './registry';

/**
 * Pure mini-shell for the Terminal app. A closed switch over command
 * handlers operating on injected seams (apps/theme) and the content
 * module — no eval/exec/Function and no filesystem access anywhere.
 */

export const COMMAND_NAMES = [
  'help', 'about', 'open', 'close', 'ls', 'cat', 'projects', 'demoexam', 'socials',
  'theme', 'neofetch', 'echo', 'history', 'clear', 'exit', 'sudo',
] as const;

export const CAT_FILES = ['about', 'skills', 'readme'] as const;

/**
 * Legacy app-name aliases (v3 ticket 02): the merged-away Resume and
 * Certifications apps resolve to Experience for `open`/`close`, so v2
 * muscle memory keeps working. Only applied when the target is registered.
 */
export const APP_ALIASES: Record<string, AppId> = {
  resume: 'experience',
  certifications: 'experience',
};

export interface ShellAppRef { id: AppId; title: string }

export interface TerminalSeams {
  apps: ShellAppRef[];
  getTheme(): Theme;
  setTheme(theme: Theme): void;
  /** `originPoint` is the launch origin (terminal window center) when measured. */
  openApp(id: AppId, originPoint?: Point | null): void;
  closeApp(id: AppId, originPoint?: Point | null): void;
  /**
   * Open a project's detail document (v5-11). Optional: without it the
   * `demoexam` command falls back to opening the Projects app.
   */
  openProject?(projectId: string, originPoint?: Point | null): void;
  /**
   * Session clock (v4-05): when this terminal session started, and how to
   * read the current time. Optional so standalone/fallback seams keep working
   * (uptime then reads `0s`); the provider always supplies both.
   */
  sessionStartedAt?: number;
  now?: () => number;
}

export interface ShellResult {
  lines: string[];
  clear?: boolean;
  exit?: boolean;
  /** True when the command closed the terminal itself (`close terminal`). */
  closesTerminal?: boolean;
}

export function parseCommand(line: string): { name: string; args: string[] } {
  const trimmed = line.trim();
  if (!trimmed) return { name: '', args: [] };
  const parts = trimmed.split(/\s+/);
  return { name: (parts[0] ?? '').toLowerCase(), args: parts.slice(1) };
}

export function pushHistory(history: readonly string[], line: string): string[] {
  const trimmed = line.trim();
  if (!trimmed || history[history.length - 1] === trimmed) return [...history];
  return [...history, trimmed];
}

/**
 * Deterministic elapsed-time format (v4-05): `42s`, `3m 12s`, `1h 5m`,
 * `1d 2h`. Seconds are dropped once hours/days are shown; negative or
 * sub-second values clamp to `0s`. No ticking — recomputed at print time.
 */
export function formatUptime(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  if (minutes < 60) return `${minutes}m ${totalSeconds % 60}s`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

function sessionUptime(seams?: Pick<TerminalSeams, 'sessionStartedAt' | 'now'>): string {
  if (seams?.sessionStartedAt === undefined) return formatUptime(0);
  const now = seams.now ? seams.now() : Date.now();
  return formatUptime(now - seams.sessionStartedAt);
}

/**
 * Banner + neofetch identity block (v4-05). Every printed string comes from
 * content copy; identity-driven slots (`{userHost}`, `{location}`, `{role}`,
 * `{uptime}`) are filled from the content module / session clock here, with
 * no personal strings hard-coded in shell code.
 */
export function neofetchLinesFor(
  seams?: Pick<TerminalSeams, 'sessionStartedAt' | 'now'>,
): string[] {
  const t = content.copy.terminal;
  const { identity } = content;
  const vars: Record<string, string | number> = {
    name: identity.name,
    user: identity.name.toLowerCase(),
    host: identity.location.toLowerCase(),
    userHost: `${identity.name.toLowerCase()}@${identity.location.toLowerCase()}`,
    location: identity.location,
    role: identity.role,
    uptime: sessionUptime(seams),
  };
  return [
    ...t.asciiArt,
    ...t.neofetchLines.map((l) => fill(l, vars)),
  ];
}

function fill(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.split(`{${k}}`).join(String(v)),
    template,
  );
}

function longestCommonPrefix(values: string[]): string {
  if (values.length === 0) return '';
  let prefix = values[0] ?? '';
  for (const v of values.slice(1)) {
    while (prefix && !v.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  return prefix;
}

/**
 * Tab completion (deterministic): complete the last token against command
 * names (first token), app ids (after open/close), cat files, or theme
 * values. A single match completes (plus a trailing space for commands);
 * multiple matches complete only their longest common prefix.
 */
export function completeInput(input: string, appIds: readonly string[]): string {
  const tokenStart = input.lastIndexOf(' ') + 1;
  const prefix = input.slice(tokenStart);
  const head = input.slice(0, tokenStart).trim().split(/\s+/).filter(Boolean);
  const isFirst = head.length === 0;
  let candidates: readonly string[];
  if (isFirst) {
    candidates = COMMAND_NAMES;
  } else {
    const cmd = (head[0] ?? '').toLowerCase();
    if (cmd === 'open' || cmd === 'close') candidates = appIds;
    else if (cmd === 'cat') candidates = CAT_FILES;
    else if (cmd === 'theme') candidates = ['dark', 'light'];
    else return input;
  }
  const matches = candidates.filter((c) => c.startsWith(prefix.toLowerCase()));
  if (matches.length === 0) return input;
  if (matches.length === 1) {
    return input.slice(0, tokenStart) + (matches[0] ?? prefix) + (isFirst ? ' ' : '');
  }
  const lcp = longestCommonPrefix([...matches]);
  if (lcp.length <= prefix.length) return input;
  return input.slice(0, tokenStart) + lcp;
}

function aboutLines(): string[] {
  const { identity } = content;
  return [
    `${identity.name} — ${identity.role}`,
    identity.tagline,
    ...identity.bio,
    fill(content.copy.terminal.emailLine, { email: identity.email }),
  ];
}

function skillsLines(): string[] {
  const t = content.copy.terminal;
  const lines = content.identity.skills.map(
    (g) => `${g.heading}: ${g.skills.join(', ')}`,
  );
  if (content.identity.tools.length > 0) {
    lines.push(fill(t.toolsLine, { tools: content.identity.tools.join(', ') }));
  }
  return lines;
}

export function executeCommand(
  line: string,
  seams: TerminalSeams,
  history: readonly string[],
  originPoint?: Point | null,
): ShellResult {
  const { name, args } = parseCommand(line);
  const t = content.copy.terminal;
  const appIdsLine = seams.apps.map((a) => a.id).join(', ');
  const findApp = (raw: string | undefined) => {
    if (!raw) return undefined;
    const id = raw.toLowerCase();
    const direct = seams.apps.find((a) => a.id === id);
    if (direct) return direct;
    const alias = APP_ALIASES[id];
    return alias ? seams.apps.find((a) => a.id === alias) : undefined;
  };

  switch (name) {
    case '':
      return { lines: [] };
    case 'help':
      return { lines: t.helpLines.map((l) => fill(l, { name: content.identity.name })) };
    case 'about':
      return { lines: aboutLines() };
    case 'open': {
      const app = findApp(args[0]);
      if (!app) {
        return { lines: [args[0]
          ? fill(t.usageOpenLine, { apps: appIdsLine }) + fill(t.unknownAppLine, { app: args[0] })
          : fill(t.usageOpenLine, { apps: appIdsLine })] };
      }
      seams.openApp(app.id, originPoint);
      return { lines: [fill(t.openedLine, { app: app.id })] };
    }
    case 'close': {
      const app = findApp(args[0]);
      if (!app) {
        return { lines: [args[0]
          ? fill(t.usageCloseLine, { apps: appIdsLine }) + fill(t.unknownAppLine, { app: args[0] })
          : fill(t.usageCloseLine, { apps: appIdsLine })] };
      }
      seams.closeApp(app.id, originPoint);
      return {
        lines: [fill(t.closedLine, { app: app.id })],
        ...(app.id === 'terminal' ? { closesTerminal: true } : {}),
      };
    }
    case 'ls':
      return {
        lines: [
          fill(t.lsFilesLine, { files: CAT_FILES.join('  ') }),
          fill(t.lsAppsLine, { apps: seams.apps.map((a) => a.id).join('  ') }),
        ],
      };
    case 'cat': {
      const file = (args[0] ?? '').toLowerCase();
      if (file === 'about') return { lines: aboutLines() };
      if (file === 'skills') return { lines: skillsLines() };
      if (file === 'readme') return { lines: [...t.readmeLines] };
      if (!file) return { lines: [t.usageCatLine] };
      return { lines: [fill(t.catUnknownLine, { file: args[0] ?? '' })] };
    }
    case 'projects': {
      const lines: string[] = [];
      content.projects.forEach((p, i) => {
        lines.push(`${i + 1}. ${p.title}`);
        lines.push(p.description);
        lines.push(fill(t.techLine, { tech: p.technologies.join(', ') }));
        if (p.githubUrl) lines.push(p.githubUrl);
        if (p.liveUrl) lines.push(p.liveUrl);
      });
      return { lines };
    }
    case 'demoexam': {
      const project = content.projects.find((p) => p.id === 'demoexam');
      if (project && seams.openProject) {
        seams.openProject(project.id, originPoint);
        return { lines: [fill(t.demoexamOpenedLine, { project: project.title })] };
      }
      // No project seam (standalone shell) or content changed: open the app.
      seams.openApp('projects', originPoint);
      return { lines: [fill(t.openedLine, { app: 'projects' })] };
    }
    case 'socials':
      return { lines: content.identity.socials.map((s) => `${s.label}: ${s.url}`) };
    case 'theme': {
      const value = (args[0] ?? '').toLowerCase();
      if (!value) return { lines: [fill(t.themeStateLine, { theme: seams.getTheme() })] };
      if ((value === 'dark' || value === 'light') && args.length === 1) {
        seams.setTheme(value);
        return { lines: [fill(t.themeChangedLine, { theme: value })] };
      }
      return { lines: [fill(t.themeUsageLine, { theme: seams.getTheme() })] };
    }
    case 'neofetch':
      return { lines: neofetchLinesFor(seams) };
    case 'echo':
      return { lines: [args.join(' ')] };
    case 'history':
      if (history.length === 0) return { lines: [t.historyEmptyLine] };
      return { lines: history.map((h, i) => `${i + 1}  ${h}`) };
    case 'clear':
      return { lines: [], clear: true };
    case 'exit':
      return { lines: [t.exitLine], exit: true };
    case 'sudo':
      return { lines: [t.sudoLine] };
    default:
      return { lines: [fill(t.unknownLine, { cmd: name })] };
  }
}

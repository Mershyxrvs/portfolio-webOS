import { describe, expect, it, vi } from 'vitest';
import { content, flattenSkillGroups } from '../content/content';
import {
  COMMAND_NAMES,
  completeInput,
  executeCommand,
  formatUptime,
  neofetchLinesFor,
  parseCommand,
  pushHistory,
  type TerminalSeams,
} from './terminalShell';

function makeSeams(overrides: Partial<TerminalSeams> = {}): TerminalSeams & {
  opened: string[]; openedProjects: string[]; closed: string[]; themes: string[];
} {
  const opened: string[] = []; const openedProjects: string[] = []; const closed: string[] = []; const themes: string[] = [];
  let theme = 'light';
  return {
    opened, openedProjects, closed, themes,
    apps: [
      { id: 'about-me', title: 'About Me' },
      { id: 'projects', title: 'Projects' },
      { id: 'experience', title: 'Experience' },
      { id: 'terminal', title: 'Terminal' },
    ],
    getTheme: () => theme as 'light' | 'dark',
    setTheme: (t) => { theme = t; themes.push(t); },
    openApp: (id) => { opened.push(id); },
    openProject: (id) => { openedProjects.push(id); },
    closeApp: (id) => { closed.push(id); },
    ...overrides,
  };
}

describe('parseCommand', () => {
  it('lowercases the command name and splits args, preserving arg case', () => {
    expect(parseCommand('  EcHo Hello  World ')).toEqual({ name: 'echo', args: ['Hello', 'World'] });
  });
  it('empty line parses to no command', () => {
    expect(parseCommand('   ')).toEqual({ name: '', args: [] });
  });
});

describe('executeCommand', () => {
  it('empty line produces no output', () => {
    expect(executeCommand('   ', makeSeams(), [])).toEqual({ lines: [] });
  });

  it('help lists every command', () => {
    const r = executeCommand('help', makeSeams(), []);
    const text = r.lines.join('\n');
    for (const cmd of COMMAND_NAMES) expect(text, cmd).toContain(cmd);
  });

  it('about prints identity data from the content module', () => {
    const text = executeCommand('about', makeSeams(), []).lines.join('\n');
    expect(text).toContain(content.identity.name);
    expect(text).toContain(content.identity.role);
    expect(text).toContain(content.identity.tagline);
    expect(text).toContain(content.identity.email);
    for (const para of content.identity.bio) expect(text).toContain(para);
  });

  it('projects prints every project title and tech from content', () => {
    const text = executeCommand('projects', makeSeams(), []).lines.join('\n');
    for (const p of content.projects) {
      expect(text).toContain(p.title);
      expect(text).toContain(p.description);
      for (const t of p.technologies) expect(text).toContain(t);
    }
  });

  it('socials prints every social label and url from content', () => {
    const text = executeCommand('socials', makeSeams(), []).lines.join('\n');
    for (const s of content.identity.socials) {
      expect(text).toContain(s.label);
      expect(text).toContain(s.url);
    }
  });

  it('ls shows the fake files and app ids', () => {
    const text = executeCommand('ls', makeSeams(), []).lines.join('\n');
    for (const f of ['about', 'skills', 'readme']) expect(text).toContain(f);
    for (const a of ['about-me', 'projects', 'experience', 'terminal']) expect(text).toContain(a);
  });

  it('cat skills prints grouped skills (and tools, when shipped) from content', () => {
    const text = executeCommand('cat skills', makeSeams(), []).lines.join('\n');
    for (const g of content.identity.skills) {
      expect(text).toContain(g.heading);
      for (const s of g.skills) expect(text).toContain(s);
    }
    for (const t of content.identity.tools) expect(text).toContain(t);
    expect(flattenSkillGroups(content.identity.skills)).toContain('Terraform');
  });

  it('cat about prints identity bio; cat readme prints readme copy', () => {
    expect(executeCommand('cat about', makeSeams(), []).lines.join('\n')).toContain(content.identity.bio[0]);
    const readme = executeCommand('cat readme', makeSeams(), []).lines.join('\n');
    for (const line of content.copy.terminal.readmeLines) expect(readme).toContain(line);
  });

  it('cat with no/invalid file errors helpfully', () => {
    expect(executeCommand('cat', makeSeams(), []).lines.join('\n')).toContain('help');
    const bad = executeCommand('cat nope', makeSeams(), []).lines.join('\n');
    expect(bad).toContain('nope');
    expect(bad).toContain('about');
  });

  it('open <app> dispatches the seam; invalid/missing app errors and lists apps', () => {
    const seams = makeSeams();
    const r = executeCommand('open projects', seams, []);
    expect(seams.opened).toEqual(['projects']);
    expect(r.lines.join('\n')).toContain('projects');
    const bad = executeCommand('open nope-app', seams, []);
    expect(seams.opened).toEqual(['projects']);
    expect(bad.lines.join('\n')).toContain('nope-app');
    expect(bad.lines.join('\n')).toContain('projects');
    expect(executeCommand('open', seams, []).lines.join('\n').length).toBeGreaterThan(0);
  });

  it('demoexam opens the flagship project detail via the project seam', () => {
    const seams = makeSeams();
    const flagship = content.projects.find((p) => p.id === 'demoexam');
    expect(flagship).toBeDefined();
    const r = executeCommand('demoexam', seams, []);
    expect(seams.openedProjects).toEqual(['demoexam']);
    // The command targets the detail, not just the Projects list.
    expect(seams.opened).toEqual([]);
    expect(r.lines.join('\n')).toContain(flagship?.title as string);
  });

  it('demoexam falls back to opening Projects when no project seam is supplied', () => {
    const seams = makeSeams({ openProject: undefined });
    const r = executeCommand('demoexam', seams, []);
    expect(seams.opened).toEqual(['projects']);
    expect(r.lines.join('\n')).toContain('projects');
  });

  // v3 ticket 02: superseded — resume/certifications apps merged into Experience.
  // `open`/`close` accept `resume` and `certifications` as aliases for `experience`.
  it('open resume / open certifications alias to experience; open experience works', () => {
    const seams = makeSeams();
    expect(executeCommand('open resume', seams, []).lines.join('\n')).toContain('experience');
    expect(executeCommand('open certifications', seams, []).lines.join('\n')).toContain('experience');
    expect(executeCommand('open experience', seams, []).lines.join('\n')).toContain('experience');
    expect(seams.opened).toEqual(['experience', 'experience', 'experience']);
  });

  it('close resume / close certifications alias to experience', () => {
    const seams = makeSeams();
    executeCommand('close resume', seams, []);
    executeCommand('close certifications', seams, []);
    expect(seams.closed).toEqual(['experience', 'experience']);
  });

  it('help mentions experience and the resume/certifications aliases', () => {
    const text = executeCommand('help', makeSeams(), []).lines.join('\n');
    expect(text).toContain('experience');
    expect(text).toContain('resume');
    expect(text).toContain('certifications');
  });

  it('unknown app still errors helpfully and lists experience among available apps', () => {
    const seams = makeSeams();
    const bad = executeCommand('open nope-app', seams, []).lines.join('\n');
    expect(seams.opened).toEqual([]);
    expect(bad).toContain('nope-app');
    expect(bad).toContain('experience');
  });

  it('close <app> dispatches the seam; invalid app errors', () => {
    const seams = makeSeams();
    executeCommand('close projects', seams, []);
    expect(seams.closed).toEqual(['projects']);
    const bad = executeCommand('close nope', seams, []);
    expect(seams.closed).toEqual(['projects']);
    expect(bad.lines.join('\n')).toContain('nope');
  });

  it('theme bare reports state; theme dark/light flips via seam; invalid errors', () => {
    const seams = makeSeams();
    expect(executeCommand('theme', seams, []).lines.join('\n')).toContain('light');
    const r = executeCommand('theme dark', seams, []);
    expect(seams.themes).toEqual(['dark']);
    expect(r.lines.join('\n')).toContain('dark');
    expect(executeCommand('theme', seams, []).lines.join('\n')).toContain('dark');
    const bad = executeCommand('theme blue', seams, []);
    expect(seams.themes).toEqual(['dark']);
    expect(bad.lines.join('\n')).toContain('dark');
    expect(bad.lines.join('\n')).toContain('light');
  });

  // v4-05 supersedes the v1-v3 neofetch readout (name/version/theme/projects/
  // skills/email): banner first, then the ticket's identity lines with live uptime.
  it('neofetch prints banner then identity lines (v4-05)', () => {
    const seams = makeSeams({ sessionStartedAt: 10_000, now: () => 10_000 });
    const { lines } = executeCommand('neofetch', seams, []);
    const art = content.copy.terminal.asciiArt;
    expect(lines.slice(0, art.length)).toEqual(art);
    const info = lines.slice(art.length);
    expect(info[0]).toBe('mershy@bangkok');
    expect(info).toContain('OS: PortfolioOS web');
    expect(info).toContain('Host: Bangkok, Thailand');
    expect(info).toContain('Kernel: liquid-glass');
    expect(info).toContain('Shell: mershy-sh');
    expect(info).toContain('DE: Liquid Glass + wobbly motion');
    expect(info).toContain('Uptime: 0s');
    expect(info).toContain('Stack: Terraform · AWS · Docker · CI/CD');
    expect(info).toContain(`Role: ${content.identity.role}`);
  });

  it('neofetch recomputes uptime from session start (mocked time)', () => {
    const at = (now: number) =>
      executeCommand('neofetch', makeSeams({ sessionStartedAt: 10_000, now: () => now }), [])
        .lines.find((l) => l.startsWith('Uptime:'));
    expect(at(10_000)).toBe('Uptime: 0s');
    expect(at(52_000)).toBe('Uptime: 42s');
    expect(at(70_000)).toBe('Uptime: 1m 0s');
    expect(at(202_000)).toBe('Uptime: 3m 12s');
    expect(at(10_000 + 3_900_000)).toBe('Uptime: 1h 5m');
    // Clock before session start never goes negative.
    expect(at(5_000)).toBe('Uptime: 0s');
  });

  it('neofetch defaults to 0s uptime with no session clock on the seams', () => {
    const text = executeCommand('neofetch', makeSeams(), []).lines.join('\n');
    expect(text).toContain('Uptime: 0s');
    expect(text).toContain('mershy@bangkok');
  });

  it('echo prints its args joined; bare echo prints an empty line', () => {
    expect(executeCommand('echo hello there', makeSeams(), []).lines).toEqual(['hello there']);
    expect(executeCommand('echo', makeSeams(), []).lines).toEqual(['']);
  });

  it('history lists numbered entries (including itself when pushed first)', () => {
    const text = executeCommand('history', makeSeams(), ['about', 'history']).lines.join('\n');
    expect(text).toContain('about');
    expect(text).toContain('history');
    expect(executeCommand('history', makeSeams(), []).lines.join('\n').length).toBeGreaterThan(0);
  });

  it('clear flags clear with no lines; exit flags exit', () => {
    expect(executeCommand('clear', makeSeams(), [])).toEqual({ lines: [], clear: true });
    const r = executeCommand('exit', makeSeams(), []);
    expect(r.exit).toBe(true);
    expect(r.lines.join('\n').length).toBeGreaterThan(0);
  });

  it('sudo prints the easter egg line from copy', () => {
    expect(executeCommand('sudo make me a sandwich', makeSeams(), []).lines)
      .toEqual([content.copy.terminal.sudoLine]);
  });

  it('unknown command errors and suggests help', () => {
    const text = executeCommand('frobnicate', makeSeams(), []).lines.join('\n');
    expect(text).toContain('frobnicate');
    expect(text).toContain('help');
  });
});

describe('formatUptime (v4-05)', () => {
  it('formats elapsed ms deterministically across boundaries', () => {
    expect(formatUptime(0)).toBe('0s');
    expect(formatUptime(999)).toBe('0s');
    expect(formatUptime(42_000)).toBe('42s');
    expect(formatUptime(59_000)).toBe('59s');
    expect(formatUptime(60_000)).toBe('1m 0s');
    expect(formatUptime(192_000)).toBe('3m 12s');
    expect(formatUptime(3_600_000)).toBe('1h 0m');
    expect(formatUptime(3_900_000)).toBe('1h 5m');
    expect(formatUptime(3_661_000)).toBe('1h 1m');
    expect(formatUptime(86_400_000)).toBe('1d 0h');
    expect(formatUptime(-5_000)).toBe('0s');
  });
});

describe('session start lines (v4-05)', () => {
  it('fresh session prints asciiArt then neofetch info (single direct function)', () => {
    const seams = makeSeams({ sessionStartedAt: 10_000, now: () => 10_000 });
    const fresh = neofetchLinesFor(seams);
    expect(fresh.slice(0, content.copy.terminal.asciiArt.length))
      .toEqual(content.copy.terminal.asciiArt);
    expect(fresh[fresh.length - 1]).toContain(content.identity.role);
  });

  it('asciiArt in copy is a uniform-width block-letter banner (~34 cols)', () => {
    const art = content.copy.terminal.asciiArt;
    expect(art.length).toBeGreaterThanOrEqual(5);
    const widths = art.map((l) => l.length);
    expect(new Set(widths).size).toBe(1);
    expect(Math.max(...widths)).toBeLessThanOrEqual(36);
    expect(Math.max(...widths)).toBeGreaterThanOrEqual(30);
    for (const row of art) expect(row.trim().length).toBeGreaterThan(0);
  });
});

describe('pushHistory', () => {
  it('appends trimmed commands, skips empty and consecutive duplicates', () => {
    expect(pushHistory([], '  about ')).toEqual(['about']);
    expect(pushHistory(['about'], 'about')).toEqual(['about']);
    expect(pushHistory(['about'], '   ')).toEqual(['about']);
    expect(pushHistory(['about'], 'ls')).toEqual(['about', 'ls']);
    // non-consecutive duplicate is kept
    expect(pushHistory(['about', 'ls'], 'about')).toEqual(['about', 'ls', 'about']);
  });
});

describe('completeInput', () => {
  const appIds = ['about-me', 'projects', 'terminal'];
  it('single command match completes with a trailing space', () => {
    expect(completeInput('the', appIds)).toBe('theme ');
    expect(completeInput('neof', appIds)).toBe('neofetch ');
    expect(completeInput('demo', appIds)).toBe('demoexam ');
  });
  it('multiple matches complete only the longest common prefix', () => {
    expect(completeInput('c', appIds)).toBe('c');
    expect(completeInput('cl', appIds)).toBe('cl');
    expect(completeInput('cle', appIds)).toBe('clear ');
  });
  it('no match and empty prefix stay unchanged', () => {
    expect(completeInput('zz', appIds)).toBe('zz');
    expect(completeInput('', appIds)).toBe('');
  });
  it('completes app names after open/close', () => {
    expect(completeInput('open proj', appIds)).toBe('open projects');
    expect(completeInput('open ', appIds)).toBe('open ');
    expect(completeInput('close term', appIds)).toBe('close terminal');
  });
  it('completes cat files and theme values', () => {
    expect(completeInput('cat sk', appIds)).toBe('cat skills');
    expect(completeInput('theme d', appIds)).toBe('theme dark');
  });
  it('does not complete args for other commands', () => {
    expect(completeInput('echo he', appIds)).toBe('echo he');
  });
});

describe('copy wiring', () => {
  it('terminal copy has a prompt and no empty strings', () => {
    const t = content.copy.terminal;
    // v4-01 supersedes the visitor prompt: identity-bearing prompt copy.
    expect(t.prompt).toBe('mershy@bangkok:~$');
    for (const v of Object.values(t)) {
      if (typeof v === 'string') expect(v.trim().length).toBeGreaterThan(0);
      if (Array.isArray(v)) expect(v.length).toBeGreaterThan(0);
    }
  });
  it('seams object is not mutated by vi.fn sanity (openApp is injectable)', () => {
    const seams = makeSeams({ openApp: vi.fn() });
    executeCommand('open about-me', seams, []);
    expect(seams.openApp).toHaveBeenCalledWith('about-me', undefined);
  });
});

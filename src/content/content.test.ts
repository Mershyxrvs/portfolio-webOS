import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { content, assetPaths, flattenSkillGroups, isWellFormedUrl } from './content';
import { APP_IDS, APPS } from '../apps/registry';

function assertUnique(ids: string[], label: string) {
  expect(new Set(ids).size, `${label} ids unique`).toBe(ids.length);
  for (const id of ids) expect(id.trim().length).toBeGreaterThan(0);
}

describe('content contract', () => {
  // v4-01 supersedes the placeholder-identity assertions: Mershy's real
  // details (name/title/location/email/initials/bio) drive every surface.
  it('identity has required fields (v4: Mershy, Bangkok, real email)', () => {
    const i = content.identity;
    for (const v of [i.name, i.role, i.tagline, i.location, i.avatarInitials, i.avatarPath, i.faviconPath, i.email]) {
      expect(v.trim().length).toBeGreaterThan(0);
    }
    expect(i.name).toBe('Mershy');
    expect(i.role).toBe('Junior DevOps / Cloud Engineer');
    expect(i.location).toBe('Bangkok');
    expect(i.avatarInitials).toBe('M');
    expect(i.email).toBe('iforgetmyemail001@gmail.com');
    expect(i.bio.join(' ')).toContain('ICT graduate with 1.5 years of hands-on cloud and DevOps practice');
    expect(i.bio.join(' ')).toContain('production flight-ticket booking platform');
    expect(i.skills.length).toBeGreaterThan(0);
    expect(i.email).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
  });

  it('skills are grouped (v4-01) with the six owner groups, single-sourced', () => {
    expect(content.identity.skills.map((g) => g.heading)).toEqual([
      'Cloud', 'IaC & CI/CD', 'Containers & OS', 'Monitoring', 'Languages', 'Concepts',
    ]);
    for (const g of content.identity.skills) {
      expect(g.heading.trim()).toBeTruthy();
      expect(g.skills.length).toBeGreaterThan(0);
      for (const s of g.skills) expect(s.trim()).toBeTruthy();
    }
    const flat = flattenSkillGroups(content.identity.skills);
    for (const s of ['Terraform', 'Docker', 'Prometheus', 'Grafana', 'Python', 'GitHub Actions', 'Linux']) {
      expect(flat).toContain(s);
    }
    // Experience reuses the same grouped source (no duplicated skills field).
    expect(content.experience).not.toHaveProperty('skills');
  });

  it('languages list Burmese/English/Japanese N4 (v4-01)', () => {
    expect(content.identity.languages).toEqual([
      { name: 'Burmese', proficiency: 'native' },
      { name: 'English', proficiency: 'proficient' },
      { name: 'Japanese', proficiency: 'N4' },
    ]);
  });

  it('socials have unique ids, labels and well-formed https urls', () => {
    assertUnique(content.identity.socials.map((s) => s.id), 'social');
    for (const s of content.identity.socials) {
      expect(s.label.trim()).toBeTruthy();
      expect(isWellFormedUrl(s.url)).toBe(true);
    }
    expect(content.identity.socials.length).toBeGreaterThan(0);
  });

  it('projects/certs/feeds have unique ids and required fields', () => {
    assertUnique(content.projects.map((p) => p.id), 'project');
    assertUnique(content.certifications.map((c) => c.id), 'cert');
    assertUnique(content.feedPosts.map((f) => f.id), 'feed');
    for (const p of content.projects) {
      expect(p.title.trim()).toBeTruthy();
      expect(p.description.trim()).toBeTruthy();
      expect(p.thumbnailPath).toMatch(/^\//);
      expect(p.thumbnailPath.trim()).toBe(p.thumbnailPath);
      for (const tech of p.technologies) expect(tech.trim()).toBeTruthy();
      // Optional links: absent is canonical; empty string is invalid.
      if (p.githubUrl !== undefined) {
        expect(p.githubUrl.trim().length).toBeGreaterThan(0);
        expect(isWellFormedUrl(p.githubUrl)).toBe(true);
      }
      if (p.liveUrl !== undefined) {
        expect(p.liveUrl.trim().length).toBeGreaterThan(0);
        expect(isWellFormedUrl(p.liveUrl)).toBe(true);
      }
    }
    for (const c of content.certifications) {
      expect(c.title.trim()).toBeTruthy();
      expect(c.issuer.trim()).toBeTruthy();
      // v4-01: an in-progress cert may omit its (not-yet-earned) date.
      if (c.date !== undefined) expect(c.date.trim()).toBeTruthy();
      if (c.credentialUrl !== undefined) {
        expect(c.credentialUrl.trim().length).toBeGreaterThan(0);
        expect(isWellFormedUrl(c.credentialUrl)).toBe(true);
      }
    }
    // v4-01 shipped certs: AWS CCP in progress (no date, no verify URL);
    // OCI Generative AI Associate earned 2025 (no invented verify URL).
    expect(content.certifications).toHaveLength(2);
    const [aws, oci] = content.certifications;
    expect(aws.title).toBe('AWS Certified Cloud Practitioner');
    expect(aws.inProgress).toBe(true);
    expect(aws.credentialUrl).toBeUndefined();
    expect(aws.date).toBeUndefined();
    expect(oci.title).toContain('Generative AI Associate');
    expect(oci.issuer).toContain('Oracle');
    expect(oci.date).toBe('2025');
    expect(oci.inProgress).toBeUndefined();
    expect(oci.credentialUrl).toBeUndefined();
    for (const f of content.feedPosts) {
      expect(f.imagePath).toMatch(/^\//);
      expect(f.caption.trim()).toBeTruthy();
      expect(f.date.trim()).toBeTruthy();
      // v3-06: every post ships a base like count (integer >= 0).
      expect(Number.isInteger(f.likes), `feed ${f.id} likes integer`).toBe(true);
      expect(f.likes, `feed ${f.id} likes >= 0`).toBeGreaterThanOrEqual(0);
    }
    // Enough placeholders to demo pagination (initial 4 + at least one more batch).
    expect(content.feedPosts.length).toBeGreaterThan(8);
  });

  it('every shipped project carries placeholder detail fields with well-formed architecture steps (v3-04)', () => {
    expect(content.projects.length).toBeGreaterThan(0);
    for (const p of content.projects) {
      expect(p.overview?.trim(), `${p.id} overview present`).toBeTruthy();
      expect(p.highlights?.length, `${p.id} highlights present`).toBeGreaterThan(0);
      for (const h of p.highlights ?? []) expect(h.trim()).toBeTruthy();
      expect(p.architecture?.length, `${p.id} architecture present`).toBeGreaterThan(0);
      for (const step of p.architecture ?? []) {
        expect(step.title.trim(), `${p.id} step title`).toBeTruthy();
        expect(step.description.trim(), `${p.id} step description`).toBeTruthy();
        // Optional per-step tech: when present it must be a non-empty string.
        if (step.tech !== undefined) expect(step.tech.trim()).toBeTruthy();
      }
    }
    // Project ids stay unique (unchanged by the detail-field addition).
    assertUnique(content.projects.map((p) => p.id), 'project');
    // Detail chrome copy is present (checked in bulk by the ui-copy test too).
    const cp = content.copy.projects;
    for (const v of [cp.backLabel, cp.overviewHeading, cp.highlightsHeading, cp.architectureHeading, cp.techStackHeading, cp.viewLiveLink]) {
      expect(v.trim().length).toBeGreaterThan(0);
    }
    expect(cp.viewProjectLabel).toContain('{title}');
    expect(cp.viewLiveAriaLabel).toContain('{title}');
    expect(cp.architectureLabel).toContain('{title}');
    expect(cp.detailLabel).toContain('{title}');
  });

  // v3-02 supersedes the v2 'resume section' assertion: the same data now
  // lives under `experience` (additive migration; resume/certifications alias it).
  it('experience section (migrated resume) has summary and well-formed experience/education entries', () => {
    expect(content.experience.summary.trim()).toBeTruthy();
    expect(content.experience.summary).toBe(content.resume.summary);
    expect(content.experience.experience).toBe(content.resume.experience);
    expect(content.experience.education).toBe(content.resume.education);
    expect(content.experience.certifications).toBe(content.certifications);
    assertUnique(content.resume.experience.map((e) => e.id), 'resume experience');
    for (const job of content.resume.experience) {
      expect(job.role.trim()).toBeTruthy();
      expect(job.organization.trim()).toBeTruthy();
      expect(job.period.trim()).toBeTruthy();
      if (job.location !== undefined) expect(job.location.trim()).toBeTruthy();
      for (const h of job.highlights) expect(h.trim()).toBeTruthy();
    }
    assertUnique(content.resume.education.map((e) => e.id), 'resume education');
    for (const edu of content.resume.education) {
      expect(edu.institution.trim()).toBeTruthy();
      expect(edu.qualification.trim()).toBeTruthy();
      expect(edu.period.trim()).toBeTruthy();
      if (edu.details !== undefined) expect(edu.details.trim()).toBeTruthy();
    }
    // Skills are single-sourced on identity (reused by Experience), not duplicated.
    expect(content.identity.skills.length).toBeGreaterThan(0);
    expect(content.experience).not.toHaveProperty('skills');
  });

  // v4-01 supersedes placeholder resume assertions: one real role
  // (Infinity Digital / flyqm.com), Rangsit ICT education, owner bio summary.
  it('experience/education are Mershy\'s real entries (v4-01)', () => {
    expect(content.resume.summary).toBe(content.identity.bio[0]);
    expect(content.resume.experience).toHaveLength(1);
    const job = content.resume.experience[0];
    expect(job.role).toBe('DevOps Engineer Intern');
    expect(job.organization).toBe('Infinity Digital LLC · flyqm.com');
    expect(job.period).toBe('Jan 2026 – Apr 2026');
    expect(job.highlights).toHaveLength(4);
    expect(job.highlights[0]).toContain('CI/CD pipelines');
    expect(job.highlights[0]).toContain('FastAPI');
    expect(job.highlights[2]).toContain('Prometheus');
    expect(job.highlights[2]).toContain('Grafana');
    expect(content.resume.education).toHaveLength(1);
    const edu = content.resume.education[0];
    expect(edu.institution).toBe('Rangsit University');
    expect(edu.qualification).toContain('Information and Communication Technology');
    expect(edu.period).toBe('2026');
  });

  // v4-01 supersedes the placeholder project set: four real projects with
  // authored detail content and NO outbound URLs (popover paths cover them).
  it('projects are the four real slugs with detail content and no URLs (v4-01)', () => {
    expect(content.projects.map((p) => p.id)).toEqual([
      'serverless-url-shortener', 'news-aggregator', 'askmydoc', 'portfolio-site',
    ]);
    for (const p of content.projects) {
      expect(p.githubUrl, `${p.id} githubUrl absent`).toBeUndefined();
      expect(p.liveUrl, `${p.id} liveUrl absent`).toBeUndefined();
      expect(p.overview?.trim()).toBeTruthy();
      expect(p.highlights?.length).toBeGreaterThan(0);
      expect(p.architecture?.length).toBeGreaterThan(0);
      expect(p.technologies.length).toBeGreaterThan(0);
    }
    expect(content.projects[0].technologies).toContain('Terraform');
    expect(content.projects[2].title).toBe('askmydoc');
  });

  // v4-01 supersedes placeholder feed copy: DevOps captions, 2026 dates,
  // base likes preserved per post position.
  it('feed posts are DevOps-recaptioned with 2026 dates and preserved likes (v4-01)', () => {
    expect(content.feedPosts).toHaveLength(9);
    expect(content.feedPosts.map((f) => f.likes)).toEqual([128, 84, 46, 58, 91, 17, 73, 26, 0]);
    for (const f of content.feedPosts) {
      expect(f.date.startsWith('2026-'), `${f.id} dated 2026`).toBe(true);
    }
    const captions = content.feedPosts.map((f) => f.caption).join(' ');
    expect(captions).toMatch(/Terraform/);
    expect(captions).toMatch(/Docker/);
    expect(captions).toMatch(/Grafana/);
    expect(captions).toMatch(/CI\/CD/);
  });

  it('contact config: email well-formed; endpoint empty (mailto fallback) or an https URL', () => {
    expect(content.identity.email).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
    const endpoint = content.contactFormEndpoint;
    if (endpoint.trim().length > 0) {
      expect(endpoint.startsWith('https://')).toBe(true);
      expect(isWellFormedUrl(endpoint)).toBe(true);
    }
  });

  it('resume PDF asset is a real PDF file (%PDF magic)', () => {
    const rel = content.identity.resumePath.replace(/^\//, '');
    const head = readFileSync(join(process.cwd(), 'public', rel)).subarray(0, 5).toString('ascii');
    expect(head).toBe('%PDF-');
  });

  it('feed posts have valid ISO YYYY-MM-DD dates and existing image assets', () => {
    for (const f of content.feedPosts) {
      expect(f.date, `feed ${f.id} date is ISO`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const [y, mo, d] = f.date.split('-').map(Number);
      const parsed = new Date(Date.UTC(y, mo - 1, d));
      expect(parsed.getUTCFullYear(), `feed ${f.id} year valid`).toBe(y);
      expect(parsed.getUTCMonth(), `feed ${f.id} month valid`).toBe(mo - 1);
      expect(parsed.getUTCDate(), `feed ${f.id} day valid`).toBe(d);
      const rel = f.imagePath.replace(/^\//, '');
      expect(existsSync(join(process.cwd(), 'public', rel)), `feed asset exists: ${f.imagePath}`).toBe(true);
    }
  });

  it('certification dates are valid ISO dates (full, or year-only when only the year is known)', () => {
    for (const c of content.certifications) {
      if (c.date === undefined) {
        // Only an in-progress cert may omit its date.
        expect(c.inProgress, `${c.id} dateless cert is in-progress`).toBe(true);
        continue;
      }
      expect(c.date, `${c.id} date`).toMatch(/^\d{4}(-\d{2}-\d{2})?$/);
      if (c.date.length === 10) {
        const parsed = new Date(`${c.date}T00:00:00Z`);
        expect(Number.isNaN(parsed.getTime())).toBe(false);
        // Round-trip guards against overflow dates like 2024-02-31.
        expect(parsed.toISOString().slice(0, 10)).toBe(c.date);
      }
    }
  });

  it('resume path and all referenced assets exist under public/', () => {
    expect(content.identity.resumePath).toMatch(/^\//);
    for (const p of assetPaths(content)) {
      const rel = p.replace(/^\//, '');
      expect(existsSync(join(process.cwd(), 'public', rel)), `asset exists: ${p}`).toBe(true);
    }
  });

  it('ships one day and one night alpine wallpaper within the v5 size budget', () => {
    const { wallpaperDayPath, wallpaperNightPath } = content.identity;
    expect(wallpaperDayPath).toBe('/assets/wallpaper-day.webp');
    expect(wallpaperNightPath).toBe('/assets/wallpaper-night.webp');
    expect(wallpaperDayPath).not.toBe(wallpaperNightPath);
    let totalBytes = 0;
    for (const p of [wallpaperDayPath, wallpaperNightPath]) {
      const file = join(process.cwd(), 'public', p.replace(/^\//, ''));
      expect(existsSync(file), `wallpaper exists: ${p}`).toBe(true);
      const bytes = readFileSync(file);
      expect(bytes.subarray(0, 4).toString('ascii'), `${p} is RIFF`).toBe('RIFF');
      expect(bytes.subarray(8, 12).toString('ascii'), `${p} is WEBP`).toBe('WEBP');
      totalBytes += statSync(file).size;
    }
    // Roughly 1.5 MB combined budget (small headroom for format overhead).
    expect(totalBytes).toBeLessThanOrEqual(1_600_000);
  });

  it('ui copy is present for every window/shell section and templates keep their placeholders', () => {
    const { copy } = content;
    for (const section of [copy.aboutMe, copy.projects, copy.certifications, copy.resume, copy.experience, copy.feeds, copy.contact, copy.shell]) {
      for (const value of Object.values(section)) {
        if (typeof value === 'string') expect(value.trim().length).toBeGreaterThan(0);
      }
    }
    for (const value of Object.values(copy.contact.validation)) {
      expect(value.trim().length).toBeGreaterThan(0);
    }
    expect(copy.contact.mailtoStatus).toContain('{email}');
    expect(copy.feeds.postsCount).toContain('{count}');
    expect(copy.shell.versionLabel).toContain('{version}');
    // Terminal unknown-app error template keeps its {app} placeholder.
    expect(copy.terminal.unknownAppLine).toContain('{app}');
    expect(copy.terminal.unknownAppLine.trim().length).toBeGreaterThan(0);
  });

  // v3-02 supersedes the seven-app assertion: Resume + Certifications merge
  // into Experience, leaving six apps; Projects/Experience are desktop folders.
  it('registry ids cover exactly the six apps (Experience replaces resume+certifications) and include about-me', () => {
    assertUnique([...APP_IDS], 'app');
    expect([...APP_IDS].sort()).toEqual(
      ['about-me', 'contact', 'experience', 'feeds', 'projects', 'terminal'].sort(),
    );
    expect(APP_IDS).not.toContain('resume');
    expect(APP_IDS).not.toContain('certifications');
    // APPS imported above
    for (const app of APPS) {
      expect(app.desktopKind, app.id).toBe(
        app.id === 'projects' || app.id === 'experience' ? 'folder' : 'app',
      );
    }
  });
});

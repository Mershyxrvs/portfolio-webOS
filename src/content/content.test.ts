import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { content, assetPaths, isWellFormedUrl } from './content';
import { APP_IDS } from '../apps/registry';

function assertUnique(ids: string[], label: string) {
  expect(new Set(ids).size, `${label} ids unique`).toBe(ids.length);
  for (const id of ids) expect(id.trim().length).toBeGreaterThan(0);
}

describe('content contract', () => {
  it('identity has required fields', () => {
    const i = content.identity;
    for (const v of [i.name, i.role, i.tagline, i.avatarInitials, i.avatarPath, i.faviconPath, i.email]) {
      expect(v.trim().length).toBeGreaterThan(0);
    }
    expect(i.bio.length).toBeGreaterThan(0);
    expect(i.skills.length).toBeGreaterThan(0);
    expect(i.tools.length).toBeGreaterThan(0);
    expect(i.email).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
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
      expect(c.date.trim()).toBeTruthy();
      if (c.credentialUrl !== undefined) {
        expect(c.credentialUrl.trim().length).toBeGreaterThan(0);
        expect(isWellFormedUrl(c.credentialUrl)).toBe(true);
      }
    }
    for (const f of content.feedPosts) {
      expect(f.imagePath).toMatch(/^\//);
      expect(f.caption.trim()).toBeTruthy();
      expect(f.date.trim()).toBeTruthy();
    }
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

  it('certification dates are valid ISO YYYY-MM-DD dates', () => {
    for (const c of content.certifications) {
      expect(c.date, `${c.id} date`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const parsed = new Date(`${c.date}T00:00:00Z`);
      expect(Number.isNaN(parsed.getTime())).toBe(false);
      // Round-trip guards against overflow dates like 2024-02-31.
      expect(parsed.toISOString().slice(0, 10)).toBe(c.date);
    }
  });

  it('resume path and all referenced assets exist under public/', () => {
    expect(content.identity.resumePath).toMatch(/^\//);
    for (const p of assetPaths(content)) {
      const rel = p.replace(/^\//, '');
      expect(existsSync(join(process.cwd(), 'public', rel)), `asset exists: ${p}`).toBe(true);
    }
  });

  it('registry ids cover exactly the six apps and include about-me', () => {
    assertUnique([...APP_IDS], 'app');
    expect([...APP_IDS].sort()).toEqual(
      ['about-me', 'certifications', 'contact', 'feeds', 'projects', 'resume'].sort(),
    );
  });
});

import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { content, assetPaths, flattenSkillGroups, isWellFormedUrl, resolveProjectStatus } from './content';
import { APP_IDS } from '../apps/registry';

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
    expect(i.email).toBe('soymershy101@gmail.com');
    expect(i.bio.join(' ')).toContain('ICT graduate with 1.5 years of hands-on cloud and DevOps practice');
    expect(i.bio.join(' ')).toContain('production flight-ticket booking platform');
    expect(i.skills.length).toBeGreaterThan(0);
    expect(i.email).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
  });

  it('skills are grouped (v4-01) with the owner groups, single-sourced', () => {
    expect(content.identity.skills.map((g) => g.heading)).toEqual([
      'Cloud', 'IaC & CI/CD', 'Kubernetes & GitOps', 'Containers & OS', 'Monitoring',
      'Application stack & databases', 'Languages', 'Concepts',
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

  // final-fixes 02: every CORE SKILLS entry in public/assets/resume.pdf must
  // appear in the grouped skills, so About/Experience agree with the PDF.
  it('skill groups cover every core skill named in the résumé PDF (final-fixes 02)', () => {
    const flat = flattenSkillGroups(content.identity.skills);
    for (const s of ['FastAPI', 'React', 'PostgreSQL', 'Redis', 'GHCR', 'Trivy', 'Git']) {
      expect(flat, s).toContain(s);
    }
    // Independent list transcribed from the PDF's CORE SKILLS section.
    // Normalised (case/spacing stripped) so prefixed chips cover the bare
    // name: 'AWS Lambda' covers Lambda, 'Route53' covers Route 53,
    // 'TypeScript/JavaScript' covers both, 'AWS CodePipeline' covers CodePipeline.
    const joined = flat.join(' ').toLowerCase().replace(/[^a-z0-9]/g, '');
    const pdfCoreSkills = [
      'Linux', 'Bash', 'Python', 'SQL',
      'S3', 'Lambda', 'API Gateway', 'DynamoDB', 'Cognito', 'IAM', 'CloudFront', 'Route 53', 'CloudWatch', 'floci',
      'Kubernetes', 'Helm', 'Argo CD', 'Ingress',
      'GitHub Actions', 'CodePipeline', 'CodeBuild', 'CodeDeploy', 'Docker', 'Docker Compose', 'GHCR', 'Trivy',
      'Prometheus', 'Grafana',
      'PostgreSQL', 'Redis',
      'Terraform', 'FastAPI', 'React', 'TypeScript', 'JavaScript',
    ];
    for (const token of pdfCoreSkills) {
      expect(joined, token).toContain(token.toLowerCase().replace(/[^a-z0-9]/g, ''));
    }
  });

  it('identity footer facts are truthful and consistent with the bio and role (v5 parity)', () => {
    const i = content.identity;
    expect(i.handsOnExperience).toMatch(/^\d+(\.\d+)? years?$/);
    expect(i.bio.join(' ')).toContain(i.handsOnExperience);
    expect(i.focusArea.trim().length).toBeGreaterThan(0);
    for (const part of i.focusArea.split(/\s*&\s*/)) {
      expect(i.role).toContain(part);
    }
  });

  it('languages list Myanmar/English/Japanese N4 (v4-01, résumé names)', () => {
    expect(content.identity.languages).toEqual([
      { name: 'Myanmar', proficiency: 'native' },
      { name: 'English', proficiency: 'proficient' },
      { name: 'Japanese', proficiency: 'N4' },
    ]);
  });

  // v5-01: the placeholder person is gone for good. This contract fails the
  // moment a stale handle/email/social returns anywhere in the content tree.
  it('contains no placeholder identity values (v5-01)', () => {
    const serialized = JSON.stringify(content);
    for (const forbidden of [/alex-morgan/i, /alexmorgan/i, /iforgetmyemail001/i, /twitter/i, /x\.com/i]) {
      expect(serialized, `placeholder ${forbidden} absent`).not.toMatch(forbidden);
    }
  });

  it('socials are GitHub, LinkedIn and Email with the real URLs (v5-01)', () => {
    assertUnique(content.identity.socials.map((s) => s.id), 'social');
    for (const s of content.identity.socials) {
      expect(s.label.trim()).toBeTruthy();
      expect(isWellFormedUrl(s.url)).toBe(true);
    }
    expect(content.identity.socials.map((s) => s.id)).toEqual(['github', 'linkedin', 'email']);
    expect(content.identity.socials.find((s) => s.id === 'github')?.url).toBe('https://github.com/Mershyxrvs');
    expect(content.identity.socials.find((s) => s.id === 'linkedin')?.url).toBe(
      'https://www.linkedin.com/in/kaung-khant-thaw-694134339',
    );
    expect(content.identity.socials.find((s) => s.id === 'email')?.url).toBe(
      'mailto:soymershy101@gmail.com',
    );
  });

  // v5-01: the shipped avatar and résumé asset must not carry the old
  // placeholder person either (avatar initials, PDF title line).
  it('shipped identity assets carry Mershy, not placeholder initials or name (v5-01)', () => {
    const avatar = readFileSync(join(process.cwd(), 'public', content.identity.avatarPath.replace(/^\//, '')), 'utf8');
    expect(avatar).not.toMatch(/>\s*AM\s*</);
    expect(avatar).toMatch(/>\s*M\s*</);
    const resume = readFileSync(join(process.cwd(), 'public', content.identity.resumePath.replace(/^\//, '')), 'latin1');
    expect(resume).not.toMatch(/Alex Morgan/i);
    expect(resume).toMatch(/Mershy/);
  });

  it('projects/certs/feeds have unique ids and required fields', () => {
    assertUnique(content.projects.map((p) => p.id), 'project');
    assertUnique(content.certifications.map((c) => c.id), 'cert');
    assertUnique(content.feedPosts.map((f) => f.id), 'feed');
    for (const p of content.projects) {
      expect(p.title.trim()).toBeTruthy();
      expect(p.description.trim()).toBeTruthy();
      if (p.thumbnailPath !== undefined) {
        expect(p.thumbnailPath).toMatch(/^\//);
        expect(p.thumbnailPath.trim()).toBe(p.thumbnailPath);
      }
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
    // Shipped certs match the résumé: AWS SAA in progress (no date, no verify
    // URL); OCI Generative AI Foundation and API Security Fundamentals earned
    // 2025 (no invented verify URLs).
    expect(content.certifications).toHaveLength(3);
    const [aws, oci, apisec] = content.certifications;
    expect(aws.title).toBe('AWS Certified Solutions Architect – Associate');
    expect(aws.inProgress).toBe(true);
    expect(aws.credentialUrl).toBeUndefined();
    expect(aws.date).toBeUndefined();
    expect(oci.title).toContain('Generative AI Foundation');
    expect(oci.issuer).toContain('Oracle');
    expect(oci.date).toBe('2025');
    expect(oci.inProgress).toBeUndefined();
    expect(oci.credentialUrl).toBeUndefined();
    expect(apisec.title).toBe('API Security Fundamentals');
    expect(apisec.issuer).toBe('APIsec University');
    expect(apisec.date).toBe('2025');
    expect(apisec.inProgress).toBeUndefined();
    expect(apisec.credentialUrl).toBeUndefined();
    for (const f of content.feedPosts) {
      // v5-08: exactly one cover representation per post.
      if (f.cover.kind === 'image') expect(f.cover.src).toMatch(/^\//);
      else expect(f.cover.title.trim()).toBeTruthy();
      expect(f.caption.trim()).toBeTruthy();
      expect(f.date.trim()).toBeTruthy();
      // v5-01: posts declare their type; likes are per-visitor only, so no
      // fabricated global count is stored in content.
      expect(['activities', 'guides', 'projects'], `feed ${f.id} type`).toContain(f.type);
      expect(f, `feed ${f.id} has no global likes`).not.toHaveProperty('likes');
    }
    // Enough posts to demo pagination (initial batch + at least one more).
    expect(content.feedPosts.length).toBeGreaterThan(4);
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
  // (InfinityDigital / airqm.com), Rangsit ICT education, owner bio summary.
  it('experience/education are Mershy\'s real entries (v4-01)', () => {
    expect(content.resume.summary).toBe(content.identity.bio[0]);
    expect(content.resume.experience).toHaveLength(1);
    const job = content.resume.experience[0];
    expect(job.role).toBe('DevOps Engineer Intern');
    expect(job.organization).toBe('InfinityDigital LLC · airqm.com');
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

  // v5-01 supersedes the v4 project set: demoexam leads as an honest Case
  // study, every project declares a status + filter categories, and no
  // project can claim "Live" without a verified live URL.
  it('projects are the five window-media slugs, demoexam first and Live (wm-03)', () => {
    expect(content.projects.map((p) => p.id)).toEqual([
      'demoexam', 'trimly', 'news-aggregator', 'askmydoc', 'portfolio-site',
    ]);
    expect(content.projects.map((p) => p.title)).not.toContain('Serverless URL Shortener');
    const trimly = content.projects.find((p) => p.id === 'trimly')!;
    expect(trimly.status).toBe('live');
    expect(trimly.liveUrl).toBe('https://trimly.mershy.space');
    expect(trimly.githubUrl).toBe('https://github.com/Mershyxrvs/Trimly-url-shortener');
    expect(trimly.description).toBe(
      'Full-stack URL shortener. React + Vite + Supabase, Docker, Caddy HTTPS, GitHub Actions CI to GHCR.',
    );
    expect(trimly.technologies).toEqual(['React', 'Vite', 'Supabase', 'Docker', 'Caddy', 'GitHub Actions', 'GHCR']);
    expect(trimly.thumbnailPath).toBe('/assets/feeds/trimly/01-problem.webp');
    expect(trimly.gallery).toEqual([
      '/assets/feeds/trimly/02-architecture.webp',
      '/assets/feeds/trimly/03-features.webp',
      '/assets/feeds/trimly/04-security.webp',
      '/assets/feeds/trimly/05-observability.webp',
      '/assets/feeds/trimly/06-lessons.webp',
    ]);
    const trimlyText = [
      trimly.description,
      trimly.overview ?? '',
      ...(trimly.highlights ?? []),
      ...(trimly.architecture ?? []).flatMap((s) => [s.title, s.description, s.tech ?? '']),
      ...trimly.technologies,
    ].join(' ');
    expect(trimlyText).toMatch(/QR codes/);
    expect(trimlyText).toMatch(/click analytics/);
    expect(trimlyText).toMatch(/row-level security/);
    expect(trimlyText).not.toMatch(/API Gateway|Lambda|DynamoDB|Terraform|floci|Cognito|Serverless URL Shortener/);
    expect(trimly.architecture?.map((s) => s.title)).toEqual(['Client', 'Data & security', 'Packaging', 'Delivery']);
    const demo = content.projects[0];
    expect(demo.title).toBe('demoexam');
    expect(demo.status).toBe('live');
    expect(demo.liveUrl).toBe('https://demoexam.mershy.space');
    expect(demo.githubUrl).toBeUndefined();
    expect(demo.technologies).toEqual(
      expect.arrayContaining(['Vanilla JS', 'Express', 'PostgreSQL', 'Docker', 'GitHub Actions', 'Caddy']),
    );
    for (const p of content.projects) {
      expect(['live', 'in-progress', 'case-study'], `${p.id} status`).toContain(p.status);
      expect(p.categories.length, `${p.id} categories`).toBeGreaterThan(0);
      for (const category of p.categories) expect(['aws', 'devops', 'ai']).toContain(category);
      // Honest URL-or-status contract: a project without a verified live URL
      // is never labeled Live (an explicit status is always declared).
      if (!p.liveUrl) expect(p.status, `${p.id} not Live without a URL`).not.toBe('live');
      // v5-07: a supplied cover asset is optional; without one the app
      // composes an architecture/topic cover from this same project data.
      if (p.thumbnailPath !== undefined) expect(p.thumbnailPath).toMatch(/^\//);
      expect(p.overview?.trim()).toBeTruthy();
      expect(p.highlights?.length).toBeGreaterThan(0);
      expect(p.architecture?.length).toBeGreaterThan(0);
      expect(p.technologies.length).toBeGreaterThan(0);
    }
    expect(content.projects.filter((p) => p.categories.includes('ai')).map((p) => p.id)).toEqual(['askmydoc']);
  });

  // v5-01 supersedes the v4 like-count assertion: posts keep their DevOps
  // captions and 2026 dates, but no fabricated global like count ships.
  it('feed posts keep 2026 DevOps captions without global like counts (v5-01)', () => {
    expect(content.feedPosts.map((f) => f.id)).toEqual([
      'project-demoexam', 'project-trimly', 'project-news-aggregator',
      'project-askmydoc', 'project-mershy-os', 'guide-terraform-docker-k8s',
    ]);
    const trimlyPost = content.feedPosts.find((f) => f.id === 'project-trimly')!;
    const trimlyProject = content.projects.find((p) => p.id === 'trimly')!;
    expect(trimlyPost.cover).toEqual({ kind: 'image', src: '/assets/feeds/trimly/01-problem.webp' });
    expect(trimlyPost.gallery).toBe(trimlyProject.gallery);
    expect(trimlyPost.caption).toContain('Trimly:');
    expect(content.feedPosts.map((f) => f.caption).join(' ')).not.toMatch(/Serverless URL Shortener/);
    for (const f of content.feedPosts) {
      expect(f.date.startsWith('2026-'), `${f.id} dated 2026`).toBe(true);
    }
    const captions = content.feedPosts.map((f) => f.caption).join(' ');
    expect(captions).toMatch(/Terraform/);
    expect(captions).toMatch(/Docker/);
    expect(captions).toMatch(/GitHub Actions/);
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

  it('feed posts have valid ISO YYYY-MM-DD dates and real covers (v5-08)', () => {
    for (const f of content.feedPosts) {
      expect(f.date, `feed ${f.id} date is ISO`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const [y, mo, d] = f.date.split('-').map(Number);
      const parsed = new Date(Date.UTC(y, mo - 1, d));
      expect(parsed.getUTCFullYear(), `feed ${f.id} year valid`).toBe(y);
      expect(parsed.getUTCMonth(), `feed ${f.id} month valid`).toBe(mo - 1);
      expect(parsed.getUTCDate(), `feed ${f.id} day valid`).toBe(d);
      if (f.cover.kind === 'image') {
        const rel = f.cover.src.replace(/^\//, '');
        expect(existsSync(join(process.cwd(), 'public', rel)), `feed asset exists: ${f.cover.src}`).toBe(true);
      } else {
        // Never the old generic "Feed" placeholder: composed covers are real topics.
        expect(f.cover.title.trim(), `feed ${f.id} cover`).toBeTruthy();
        expect(f.cover.title, `feed ${f.id} not a Feed placeholder`).not.toBe('Feed');
      }
    }
    // The generic feed-*.svg placeholders are no longer shipped as post covers.
    expect(
      content.feedPosts.filter((f) => f.cover.kind === 'image' && /\/feed-\d+\.svg$/.test(f.cover.src)),
    ).toHaveLength(0);
  });

  it('demoexam leads the feed and the 3D avatar is a real shipped asset (v5-08)', () => {
    expect(content.feedPosts[0].id).toBe('project-demoexam');
    expect(content.feedPosts[0].caption).toMatch(/demoexam/i);
    expect(existsSync(join(process.cwd(), 'public', content.identity.avatar3dPath.replace(/^\//, '')))).toBe(true);
    for (const path of assetPaths()) {
      expect(existsSync(join(process.cwd(), 'public', path.replace(/^\//, ''))), `asset exists: ${path}`).toBe(true);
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

  it('assetPaths lists optional covers only when supplied, so absent owner assets never fail the contract', () => {
    const withoutOptional = {
      ...content,
      projects: [{ ...content.projects[0], thumbnailPath: undefined }],
      feedPosts: [{ ...content.feedPosts[0], cover: { kind: 'topic' as const, title: 'Composed cover' } }],
    };
    const absent = assetPaths(withoutOptional);
    expect(absent).not.toContain('/assets/project-demoexam.svg');

    const withOptional = {
      ...content,
      projects: [{ ...content.projects[0], thumbnailPath: '/assets/project-demoexam.svg' }],
      feedPosts: [{ ...content.feedPosts[0], cover: { kind: 'image' as const, src: '/assets/mershy-3d.jpg' } }],
    };
    const supplied = assetPaths(withOptional);
    expect(supplied).toContain('/assets/project-demoexam.svg');
    expect(supplied).toContain('/assets/mershy-3d.jpg');
  });

  it('each project slide set is shared once between its feed post and project, and assetPaths is de-duplicated', () => {
    const paths = assetPaths();
    expect(new Set(paths).size, 'assetPaths contains each path exactly once').toBe(paths.length);

    for (const project of content.projects) {
      if (!project.thumbnailPath) continue;
      const post = content.feedPosts.find((f) => f.cover.kind === 'image' && f.cover.src === project.thumbnailPath);
      expect(post, `${project.id} has a matching feed post`).toBeDefined();
      if (!post || post.cover.kind !== 'image') continue;
      // One declared array: both surfaces reference the very same gallery,
      // in the same slide order after the shared cover.
      expect(post.gallery, `${project.id} gallery is the shared array`).toBe(project.gallery);
      expect([post.cover.src, ...(post.gallery ?? [])]).toEqual([project.thumbnailPath, ...(project.gallery ?? [])]);
    }
  });

  it('résumé and favicon stay at their fixed asset paths (file swap needs no code change)', () => {
    expect(content.identity.resumePath).toBe('/assets/resume.pdf');
    expect(content.identity.faviconPath).toBe('/assets/favicon.svg');
    for (const p of [content.identity.resumePath, content.identity.faviconPath]) {
      expect(existsSync(join(process.cwd(), 'public', p.replace(/^\//, ''))), `asset exists: ${p}`).toBe(true);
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
    for (const token of ['{weekday}', '{day}', '{month}', '{time}']) {
      expect(copy.shell.clockFormat).toContain(token);
    }
    // Terminal unknown-app error template keeps its {app} placeholder.
    expect(copy.terminal.unknownAppLine).toContain('{app}');
    expect(copy.terminal.unknownAppLine.trim().length).toBeGreaterThan(0);
  });

  // v3-02 supersedes the seven-app assertion: Resume + Certifications merge
  // into Experience, leaving six apps.
  it('registry ids cover exactly the six apps (Experience replaces resume+certifications) and include about-me', () => {
    assertUnique([...APP_IDS], 'app');
    expect([...APP_IDS].sort()).toEqual(
      ['about-me', 'contact', 'experience', 'feeds', 'projects', 'terminal'].sort(),
    );
    expect(APP_IDS).not.toContain('resume');
    expect(APP_IDS).not.toContain('certifications');
  });
});

describe('resolveProjectStatus', () => {
  const cases: Array<[string, Parameters<typeof resolveProjectStatus>[0], string]> = [
    ['liveUrl promotes in-progress to live', { status: 'in-progress', liveUrl: 'https://example.com/x' }, 'live'],
    ['liveUrl promotes case-study to live', { status: 'case-study', liveUrl: 'https://example.com/x' }, 'live'],
    ['liveUrl keeps live', { status: 'live', liveUrl: 'https://example.com/x' }, 'live'],
    ['declared live without url demotes to in-progress', { status: 'live' }, 'in-progress'],
    ['declared live with malformed url demotes to in-progress', { status: 'live', liveUrl: 'javascript:alert(1)' }, 'in-progress'],
    ['case-study without url stays case-study', { status: 'case-study' }, 'case-study'],
    ['in-progress without url stays in-progress', { status: 'in-progress' }, 'in-progress'],
  ];
  for (const [name, input, expected] of cases) {
    it(name, () => expect(resolveProjectStatus(input)).toBe(expected));
  }
});

/**
 * Deep-link URL contract (v5 ticket 06).
 *
 * Shareable links address the OS with plain query params, no routing library:
 *
 *   ?app=<app-id>                     open an app at its default view
 *   ?app=projects&project=<project-id> open Projects focused on a project
 *   ?app=feeds&post=<post-id>          open Feeds at a post
 *
 * This module is pure parse/serialize/resolve logic; the shell integration
 * (App.tsx) owns opening windows/sheets and keeping the URL in sync.
 */

/** App id whose window understands the `project` param. */
export const PROJECTS_APP_ID = 'projects';
/** App id whose window understands the `post` param. */
export const FEEDS_APP_ID = 'feeds';

/** Raw, untrusted query values read from the URL (empty values omitted). */
export interface DeepLinkQuery {
  app?: string;
  project?: string;
  post?: string;
}

/** A canonical deep link (what serializeDeepLink writes). */
export interface DeepLinkTarget {
  app: string;
  project?: string;
  post?: string;
}

/**
 * Result of validating a query against the live app/content ids:
 * - `lock`: no usable app id — show the normal lock-screen entry.
 * - `app`: open the app; `project`/`post` are present only when the id is
 *   still valid, so a stale id naturally falls back to the app default view.
 */
export type DeepLinkResolution =
  | { kind: 'lock' }
  | { kind: 'app'; app: string; project?: string; post?: string };

function cleanValue(value: string | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** Parse `?app=…&project=…&post=…` (leading `?` optional, values trimmed). */
export function parseDeepLink(search: string): DeepLinkQuery {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const query: DeepLinkQuery = {};
  const app = cleanValue(params.get('app'));
  const project = cleanValue(params.get('project'));
  const post = cleanValue(params.get('post'));
  if (app) query.app = app;
  if (project) query.project = project;
  if (post) query.post = post;
  return query;
}

/**
 * Serialize a target to the canonical query string (no leading `?`), in
 * contract order: app, project, post. `null`/empty app serializes to ''.
 */
export function serializeDeepLink(target: DeepLinkTarget | null | undefined): string {
  if (!target) return '';
  const app = target.app.trim();
  if (!app) return '';
  const params = new URLSearchParams();
  params.set('app', app);
  const project = target.project?.trim();
  const post = target.post?.trim();
  if (project) params.set('project', project);
  if (post) params.set('post', post);
  return params.toString();
}

/**
 * Validate a parsed query against the ids that currently exist. Unknown apps
 * fall back to the lock-screen entry; stale project/post ids fall back to the
 * app's default view. A project id is only meaningful on Projects and a post
 * id only on Feeds.
 */
export function resolveDeepLink(
  query: DeepLinkQuery,
  validAppIds: readonly string[],
  validProjectIds: readonly string[],
  validPostIds: readonly string[],
): DeepLinkResolution {
  if (!query.app || !validAppIds.includes(query.app)) return { kind: 'lock' };
  const resolved: DeepLinkResolution = { kind: 'app', app: query.app };
  if (query.app === PROJECTS_APP_ID && query.project && validProjectIds.includes(query.project)) {
    resolved.project = query.project;
  }
  if (query.app === FEEDS_APP_ID && query.post && validPostIds.includes(query.post)) {
    resolved.post = query.post;
  }
  return resolved;
}

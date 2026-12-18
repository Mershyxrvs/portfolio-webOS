import { useSyncExternalStore } from 'react';

/**
 * In-app location shared by the windows and the shell's URL sync (v5-06).
 *
 * A window reports what it is showing (`project` detail on Projects, the
 * focused `post` on Feeds); App turns that into the deep-link query so the
 * address bar always describes the current view and can be copied/shared.
 * Kept outside React so registry-rendered windows need no props.
 */
export interface AppLocation {
  project?: string;
  post?: string;
}

let location: AppLocation = {};
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function getAppLocation(): AppLocation {
  return location;
}

/** Merge a patch; `undefined` clears that key. No-op when nothing changed. */
export function setAppLocation(patch: AppLocation): void {
  const next: AppLocation = { ...location, ...patch };
  if (!next.project) delete next.project;
  if (!next.post) delete next.post;
  if (next.project === location.project && next.post === location.post) return;
  location = next;
  emit();
}

export function subscribeAppLocation(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** React view of the location (windows and the shell subscribe here). */
export function useAppLocation(): AppLocation {
  return useSyncExternalStore(subscribeAppLocation, getAppLocation, getAppLocation);
}

/** Test seam: forget the location between renders. */
export function resetAppLocationForTests(): void {
  location = {};
  emit();
}

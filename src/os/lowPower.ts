/**
 * Conservative low-powered-device detection (spec story 30, code-review #9).
 *
 * Pure capability check over the navigator signals that may (or may not)
 * exist: `hardwareConcurrency` (logical cores) and `deviceMemory`
 * (approximate GB, Chromium-only). A device is low-power only on a strong
 * weak signal (<= 2 cores or <= 2 GB); absent/unknown signals default to
 * full effects so modern devices are never degraded by missing data.
 */
export interface DeviceCapabilitySnapshot {
  hardwareConcurrency?: number;
  deviceMemory?: number;
}

export const LOW_POWER_MAX_CORES = 2;
export const LOW_POWER_MAX_MEMORY_GB = 2;

function isUsableSignal(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function isLowPowerDevice(snapshot: DeviceCapabilitySnapshot): boolean {
  if (isUsableSignal(snapshot.hardwareConcurrency) && snapshot.hardwareConcurrency <= LOW_POWER_MAX_CORES) {
    return true;
  }
  if (isUsableSignal(snapshot.deviceMemory) && snapshot.deviceMemory <= LOW_POWER_MAX_MEMORY_GB) {
    return true;
  }
  return false;
}

/** Snapshot the live navigator where available; absent signals stay undefined. */
export function deviceCapabilitySnapshot(nav?: Navigator): DeviceCapabilitySnapshot {
  try {
    const source = nav ?? (typeof navigator !== 'undefined' ? navigator : undefined);
    if (!source) return {};
    return {
      hardwareConcurrency: source.hardwareConcurrency,
      deviceMemory: (source as Navigator & { deviceMemory?: number }).deviceMemory,
    };
  } catch {
    return {};
  }
}

export function currentDeviceIsLowPower(): boolean {
  return isLowPowerDevice(deviceCapabilitySnapshot());
}

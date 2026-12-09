import { describe, expect, it } from 'vitest';
import { isLowPowerDevice } from './lowPower';

describe('isLowPowerDevice (conservative capability fallback, story 30)', () => {
  it('flags very few CPU cores as low-power', () => {
    expect(isLowPowerDevice({ hardwareConcurrency: 1 })).toBe(true);
    expect(isLowPowerDevice({ hardwareConcurrency: 2 })).toBe(true);
  });

  it('flags very little device memory (<=2GB) as low-power', () => {
    expect(isLowPowerDevice({ deviceMemory: 1 })).toBe(true);
    expect(isLowPowerDevice({ deviceMemory: 2 })).toBe(true);
  });

  it('does not flag capable devices', () => {
    expect(isLowPowerDevice({ hardwareConcurrency: 8, deviceMemory: 8 })).toBe(false);
    expect(isLowPowerDevice({ hardwareConcurrency: 4, deviceMemory: 4 })).toBe(false);
    expect(isLowPowerDevice({ hardwareConcurrency: 4 })).toBe(false);
    expect(isLowPowerDevice({ deviceMemory: 8 })).toBe(false);
  });

  it('unknown capability (both signals absent) defaults to full effects', () => {
    expect(isLowPowerDevice({})).toBe(false);
    expect(isLowPowerDevice({ hardwareConcurrency: undefined, deviceMemory: undefined })).toBe(false);
  });

  it('a weak signal wins even when the other signal is strong', () => {
    expect(isLowPowerDevice({ hardwareConcurrency: 2, deviceMemory: 16 })).toBe(true);
    expect(isLowPowerDevice({ hardwareConcurrency: 16, deviceMemory: 1 })).toBe(true);
  });

  it('non-positive / NaN signal values are treated as unknown, not low-power', () => {
    expect(isLowPowerDevice({ hardwareConcurrency: 0, deviceMemory: 0 })).toBe(false);
    expect(isLowPowerDevice({ hardwareConcurrency: Number.NaN, deviceMemory: Number.NaN })).toBe(false);
  });
});

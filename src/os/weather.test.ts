import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { content } from '../content/content';
import {
  BANGKOK_WEATHER_URL,
  buildWeatherUrl,
  loadBangkokWeather,
  mapOpenMeteoResponse,
  resetWeatherCacheForTests,
} from './weather';

const okPayload = {
  current: { temperature_2m: 31.4, weather_code: 61 },
  daily: { temperature_2m_max: [34.2], temperature_2m_min: [25.8] },
};

function stubFetch(impl: (url: string, init?: RequestInit) => Promise<unknown>) {
  const fn = vi.fn(impl as never);
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: fn });
  return fn;
}

beforeEach(() => resetWeatherCacheForTests());
afterEach(() => {
  resetWeatherCacheForTests();
  // @ts-expect-error cleanup stub
  delete globalThis.fetch;
  vi.restoreAllMocks();
});

describe('weather pure mapping (WMO subset)', () => {
  it('maps temp/code/hi/lo to a display-ready reading', () => {
    expect(mapOpenMeteoResponse(okPayload)).toEqual({
      temperatureC: 31.4,
      code: 61,
      conditionKey: 'rain',
      hiC: 34.2,
      loC: 25.8,
    });
  });

  it('maps representative WMO codes', () => {
    const key = (code: number) =>
      mapOpenMeteoResponse({ current: { temperature_2m: 30, weather_code: code }, daily: { temperature_2m_max: [33], temperature_2m_min: [26] } })?.conditionKey;
    expect(key(0)).toBe('clear');
    expect(key(2)).toBe('partlyCloudy');
    expect(key(3)).toBe('overcast');
    expect(key(45)).toBe('fog');
    expect(key(51)).toBe('drizzle');
    expect(key(71)).toBe('snow');
    expect(key(80)).toBe('rainShowers');
    expect(key(95)).toBe('thunderstorm');
    expect(key(999)).toBe('unknown');
  });

  it('returns null for malformed payloads instead of throwing', () => {
    expect(mapOpenMeteoResponse(null)).toBeNull();
    expect(mapOpenMeteoResponse({})).toBeNull();
    expect(mapOpenMeteoResponse({ current: { temperature_2m: 'x', weather_code: 0 } })).toBeNull();
    // Missing daily hi/lo is malformed for this widget -> null (placeholder).
    expect(mapOpenMeteoResponse({ current: { temperature_2m: 30, weather_code: 0 } })).toBeNull();
  });
});

describe('weather fetch + session cache', () => {
  it('fetches the fixed Bangkok Open-Meteo URL with an abort signal and returns mapped data', async () => {
    const fetchFn = stubFetch(async () => ({ ok: true, json: async () => okPayload }));
    const result = await loadBangkokWeather();
    expect(result?.temperatureC).toBe(31.4);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(BANGKOK_WEATHER_URL);
    // Built from the content-owned weather config (no code constant).
    expect(url).toBe(buildWeatherUrl(content.weather));
    expect(url.startsWith(content.weather.endpointBase)).toBe(true);
    expect(url).toContain(`latitude=${content.weather.latitude}`);
    expect(url).toContain(`longitude=${content.weather.longitude}`);
    expect(url).toContain('current=temperature_2m,weather_code');
    expect(url).toContain('daily=temperature_2m_max,temperature_2m_min');
    expect(url).toContain('timezone=Asia%2FBangkok');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('caches after first success: second load does not refetch', async () => {
    const fetchFn = stubFetch(async () => ({ ok: true, json: async () => okPayload }));
    await loadBangkokWeather();
    const second = await loadBangkokWeather();
    expect(second?.code).toBe(61);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('failure resolves to null (never rejects) and is NOT cached: next load retries', async () => {
    const fetchFn = stubFetch(async () => { throw new Error('offline'); });
    await expect(loadBangkokWeather()).resolves.toBeNull();
    await expect(loadBangkokWeather()).resolves.toBeNull();
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('non-ok HTTP and malformed JSON resolve to null', async () => {
    stubFetch(async () => ({ ok: false, status: 503, json: async () => ({}) }));
    await expect(loadBangkokWeather()).resolves.toBeNull();
    resetWeatherCacheForTests();
    stubFetch(async () => ({ ok: true, json: async () => { throw new Error('bad json'); } }));
    await expect(loadBangkokWeather()).resolves.toBeNull();
  });
});

/**
 * Bangkok weather for the island (v4 ticket 04): keyless Open-Meteo fetch
 * at fixed coordinates (no geolocation), pure WMO-code mapping, a 4s
 * AbortController timeout, and session caching — a success is cached for
 * the page session (no refetch on later opens); a failure is not cached,
 * so the next island open retries. Failures resolve to null, never reject.
 */

import { content } from '../content/content';

/** Build the Open-Meteo URL from the content-owned weather config (v4 code-review). */
export function buildWeatherUrl(config: typeof content.weather = content.weather): string {
  return (
    `${config.endpointBase}?latitude=${config.latitude}&longitude=${config.longitude}` +
    `&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min` +
    `&timezone=${encodeURIComponent(config.timezone)}`
  );
}

export const BANGKOK_WEATHER_URL = buildWeatherUrl();

export const WEATHER_TIMEOUT_MS = 4000;

export type WeatherConditionKey =
  | 'clear'
  | 'partlyCloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'rainShowers'
  | 'snow'
  | 'thunderstorm'
  | 'unknown';

export interface BangkokWeather {
  temperatureC: number;
  code: number;
  conditionKey: WeatherConditionKey;
  hiC: number;
  loC: number;
}

/** WMO weather-code subset -> condition key (labels live in content copy). */
export function conditionKeyForWmoCode(code: number): WeatherConditionKey {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partlyCloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57) return 'drizzle';
  if (code === 61 || code === 63 || code === 65 || code === 66 || code === 67) return 'rain';
  if (code === 71 || code === 73 || code === 75 || code === 77 || code === 85 || code === 86) return 'snow';
  if (code === 80 || code === 81 || code === 82) return 'rainShowers';
  if (code === 95 || code === 96 || code === 99) return 'thunderstorm';
  return 'unknown';
}

function finiteNumber(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** Pure mapping of an Open-Meteo response payload; malformed -> null. */
export function mapOpenMeteoResponse(payload: unknown): BangkokWeather | null {
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Record<string, unknown>;
  const current = root.current as Record<string, unknown> | undefined;
  const daily = root.daily as Record<string, unknown> | undefined;
  if (!current || !daily) return null;
  const temperatureC = finiteNumber(current.temperature_2m);
  const code = finiteNumber(current.weather_code);
  const maxList = Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max : [];
  const minList = Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min : [];
  const hiC = finiteNumber(maxList[0]);
  const loC = finiteNumber(minList[0]);
  if (temperatureC === null || code === null || hiC === null || loC === null) return null;
  return { temperatureC, code, conditionKey: conditionKeyForWmoCode(code), hiC, loC };
}

let cachedWeather: BangkokWeather | null = null;
let inFlight: Promise<BangkokWeather | null> | null = null;

/** Test seam: forget cached/in-flight weather between renders. */
export function resetWeatherCacheForTests(): void {
  cachedWeather = null;
  inFlight = null;
}

export function loadBangkokWeather(): Promise<BangkokWeather | null> {
  if (cachedWeather) return Promise.resolve(cachedWeather);
  if (inFlight) return inFlight;
  inFlight = (async (): Promise<BangkokWeather | null> => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), WEATHER_TIMEOUT_MS) : null;
    try {
      const res = await fetch(buildWeatherUrl(), controller ? { signal: controller.signal } : undefined);
      if (!res.ok) return null;
      const payload: unknown = await res.json();
      const mapped = mapOpenMeteoResponse(payload);
      if (mapped) cachedWeather = mapped;
      return mapped;
    } catch {
      return null; // offline / timeout / abort — caller renders the placeholder
    } finally {
      if (timer !== null) window.clearTimeout(timer);
      inFlight = null;
    }
  })();
  return inFlight;
}

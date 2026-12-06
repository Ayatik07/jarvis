import 'server-only';
import type { WeatherPlace, WeatherReport } from '@/types/weather';

// ─────────────────────────────────────────────────────────────
// Погода от Open-Meteo: бесплатно, без ключа (для некоммерческого использования).
// Лицензия данных CC BY 4.0 требует указывать источник — это делает модуль Environment.
//
// Запросы идут с НАШЕГО сервера, а не из браузера. Плюсы:
//   • кэш общий для всех вкладок — меньше запросов к Open-Meteo;
//   • если поменяем поставщика погоды, браузерный код не изменится.
// ─────────────────────────────────────────────────────────────

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const CACHE_MS = 10 * 60 * 1000; // погода не меняется каждую секунду — кэшируем на 10 минут

export class WeatherError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
  }
}

// Простой кэш в памяти сервера: ключ → { данные, когда устаревают }
const cache = new Map<string, { data: unknown; expires: number }>();

async function getJSON<T>(url: string): Promise<T> {
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.data as T;

  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(8000) }); // не ждём дольше 8 секунд
  } catch {
    throw new WeatherError('Weather service unreachable');
  }
  if (!res.ok) throw new WeatherError(`Weather service error (${res.status})`);
  const data = (await res.json()) as T;
  cache.set(url, { data, expires: Date.now() + CACHE_MS });
  return data;
}

interface GeoResponse {
  results?: { name: string; country?: string; latitude: number; longitude: number }[];
}

/**
 * Город → координаты. По-русски города часто приходят в предложном падеже
 * («погода в Астане»), поэтому пробуем несколько вариантов: «астане» → «астана» → «астан».
 */
export async function geocode(name: string, lang: 'en' | 'ru'): Promise<WeatherPlace> {
  const base = name.trim().toLowerCase();
  const candidates = [...new Set([base, base.replace(/е$/, 'а'), base.replace(/е$/, '')])].filter(Boolean);

  for (const candidate of candidates) {
    const url = `${GEO_URL}?name=${encodeURIComponent(candidate)}&count=1&language=${lang}&format=json`;
    const data = await getJSON<GeoResponse>(url);
    const r = data.results?.[0];
    if (r) return { name: r.name, country: r.country, lat: r.latitude, lon: r.longitude };
  }
  throw new WeatherError(`City not found: ${name}`, 404);
}

interface ForecastResponse {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
    is_day: number;
  };
  daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[] };
}

export async function forecast(place: WeatherPlace): Promise<WeatherReport> {
  const params = new URLSearchParams({
    latitude: place.lat.toFixed(3),
    longitude: place.lon.toFixed(3),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'auto', // даты прогноза — по местному времени города
    forecast_days: '5',
  });
  const d = await getJSON<ForecastResponse>(`${FORECAST_URL}?${params}`);

  // Переводим ответ Open-Meteo в наш собственный, более простой формат
  return {
    place,
    current: {
      temp: d.current.temperature_2m,
      feelsLike: d.current.apparent_temperature,
      humidity: d.current.relative_humidity_2m,
      wind: d.current.wind_speed_10m,
      code: d.current.weather_code,
      isDay: d.current.is_day === 1,
    },
    daily: d.daily.time.map((date, i) => ({
      date,
      max: d.daily.temperature_2m_max[i],
      min: d.daily.temperature_2m_min[i],
      code: d.daily.weather_code[i],
    })),
    fetchedAt: Date.now(),
  };
}

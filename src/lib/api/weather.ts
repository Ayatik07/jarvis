import type { WeatherReport } from '@/types/weather';

type Query = { city: string; lang?: 'en' | 'ru' } | { lat: number; lon: number };

/** Обёртка над нашим /api/weather. Бросает Error с понятным сообщением. */
export async function getWeather(query: Query): Promise<WeatherReport> {
  const params =
    'city' in query
      ? new URLSearchParams({ city: query.city, lang: query.lang ?? 'en' })
      : new URLSearchParams({ lat: String(query.lat), lon: String(query.lon) });

  const res = await fetch(`/api/weather?${params}`);
  const data: WeatherReport & { error?: string } = await res.json().catch(() => ({ error: 'Bad response' }));
  if (!res.ok || data.error) throw new Error(data.error ?? `Weather error (HTTP ${res.status})`);
  return data;
}

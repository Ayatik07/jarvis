// GET /api/weather?city=Astana          — по названию города
// GET /api/weather?lat=51.18&lon=71.45  — по координатам (геолокация браузера)

import type { NextRequest } from 'next/server';
import { forecast, geocode, WeatherError } from '@/server/weather';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const city = q.get('city')?.trim();
  const lang = q.get('lang') === 'ru' ? 'ru' : 'en';
  const lat = Number(q.get('lat'));
  const lon = Number(q.get('lon'));

  try {
    if (city) {
      if (city.length > 80) return Response.json({ error: 'City name too long' }, { status: 400 });
      const place = await geocode(city, lang);
      return Response.json(await forecast(place));
    }

    // Проверяем, что координаты — настоящие числа в допустимых пределах
    const validCoords = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    if (q.has('lat') && validCoords) {
      return Response.json(await forecast({ name: q.get('name') ?? 'Your location', lat, lon }));
    }

    return Response.json({ error: 'Pass ?city= or ?lat=&lon=' }, { status: 400 });
  } catch (err) {
    if (err instanceof WeatherError) return Response.json({ error: err.message }, { status: err.status });
    console.error('[weather]', err);
    return Response.json({ error: 'Weather lookup failed' }, { status: 500 });
  }
}

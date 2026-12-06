'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, MapPin, Search, Sun, type LucideIcon } from 'lucide-react';
import { HudButton, SourceBadge } from '@/components/hud';
import { getWeather } from '@/lib/api/weather';
import { describeWeather, type WeatherKind } from '@/lib/weather/codes';
import { getSavedCity, saveCity } from '@/lib/weather/savedPlace';
import type { WeatherReport } from '@/types/weather';

const ICON: Record<WeatherKind, LucideIcon> = {
  clear: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};

type Status = { kind: 'idle' } | { kind: 'loading'; what: string } | { kind: 'ok'; report: WeatherReport } | { kind: 'error'; message: string };

const deg = (v: number) => `${Math.round(v)}°`;

/**
 * Модуль погоды. Порядок поиска места:
 *   1) город, о котором спрашивали раньше (сохранён в браузере);
 *   2) геолокация браузера (спросит разрешение);
 *   3) если ничего не вышло — поле ввода города.
 */
export function Environment() {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [city, setCity] = useState('');

  async function loadCity(name: string) {
    setStatus({ kind: 'loading', what: name });
    try {
      const report = await getWeather({ city: name, lang: /[а-яё]/i.test(name) ? 'ru' : 'en' });
      saveCity(report.place.name);
      setStatus({ kind: 'ok', report });
    } catch (err) {
      setStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Weather lookup failed' });
    }
  }

  // При открытии модуля — один раз определяем место.
  // Все setStatus здесь происходят асинхронно (после await или в колбэке геолокации),
  // а не прямо в теле эффекта.
  useEffect(() => {
    let cancelled = false;
    const run = async (fn: () => Promise<WeatherReport>, what: string) => {
      setStatus({ kind: 'loading', what });
      try {
        const report = await fn();
        if (!cancelled) {
          saveCity(report.place.name);
          setStatus({ kind: 'ok', report });
        }
      } catch (err) {
        if (!cancelled) setStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Weather lookup failed' });
      }
    };

    const saved = getSavedCity();
    const timer = setTimeout(() => {
      if (saved) {
        void run(() => getWeather({ city: saved, lang: /[а-яё]/i.test(saved) ? 'ru' : 'en' }), saved);
      } else if (navigator.geolocation) {
        setStatus({ kind: 'loading', what: 'your location' });
        navigator.geolocation.getCurrentPosition(
          (pos) => void run(() => getWeather({ lat: pos.coords.latitude, lon: pos.coords.longitude }), 'your location'),
          () => !cancelled && setStatus({ kind: 'idle' }), // отказали или недоступно — просим ввести город
          { timeout: 8000, maximumAge: 10 * 60 * 1000 },
        );
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (city.trim()) void loadCity(city.trim());
  }

  return (
    <div className="space-y-5">
      {/* Поиск города — всегда сверху, чтобы можно было сменить место */}
      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="City, e.g. Astana"
          aria-label="City"
          maxLength={80}
          className="h-9 min-w-0 flex-1 border border-holo-400/30 bg-void/70 px-3 font-mono text-sm text-ice outline-none placeholder:text-holo-400/40 focus:border-cyan"
        />
        <HudButton type="submit" size="sm" variant="primary" icon={Search} disabled={!city.trim() || status.kind === 'loading'}>
          Scan
        </HudButton>
      </form>

      {status.kind === 'idle' && (
        <p className="py-4 text-center font-mono text-xs text-holo-400/60">Enter a city to scan local conditions.</p>
      )}
      {status.kind === 'loading' && (
        <p className="animate-pulse py-4 text-center font-mono text-xs text-cyan">Scanning atmosphere · {status.what}…</p>
      )}
      {status.kind === 'error' && <p className="border-l-2 border-alert py-1 pl-3 text-sm text-alert">{status.message}</p>}

      {status.kind === 'ok' && <Report report={status.report} />}

      {/* Требование лицензии CC BY 4.0: указать источник данных */}
      <p className="font-mono text-[10px] text-holo-400/50">
        Weather data by{' '}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline hover:text-holo-300">
          Open-Meteo.com
        </a>{' '}
        (CC BY 4.0)
      </p>
    </div>
  );
}

function Report({ report }: { report: WeatherReport }) {
  const { current, place, daily } = report;
  const info = describeWeather(current.code);
  const Icon = ICON[info.kind];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 font-ui text-sm font-semibold tracking-[0.2em] text-holo-300 uppercase">
            <MapPin size={13} strokeWidth={1.5} />
            {place.name}
            {place.country && <span className="text-holo-400/60">· {place.country}</span>}
          </p>
          <p className="mt-2 font-display text-5xl text-ice text-shadow-glow">{deg(current.temp)}</p>
          <p className="mt-1 text-sm text-holo-300 capitalize">{info.en}</p>
        </div>
        <Icon size={64} strokeWidth={1} className="shrink-0 text-cyan drop-shadow-glow" aria-hidden />
      </div>

      <dl className="grid grid-cols-3 gap-3 font-mono text-xs">
        {[
          ['Feels like', deg(current.feelsLike)],
          ['Humidity', `${Math.round(current.humidity)}%`],
          ['Wind', `${Math.round(current.wind)} km/h`],
        ].map(([k, v]) => (
          <div key={k} className="border border-holo-400/15 px-3 py-2">
            <dt className="text-[10px] tracking-widest text-holo-400/60 uppercase">{k}</dt>
            <dd className="mt-1 text-sm text-ice">{v}</dd>
          </div>
        ))}
      </dl>

      {/* Прогноз на 5 дней */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="font-ui text-xs font-semibold tracking-[0.2em] text-holo-300">5-DAY FORECAST</span>
          <SourceBadge source="live" />
        </div>
        <ul className="grid grid-cols-5 gap-2">
          {daily.map((d, i) => {
            const DayIcon = ICON[describeWeather(d.code).kind];
            // 'T12:00' — чтобы дата не «съехала» на день из-за часового пояса
            const label = i === 0 ? 'Today' : new Date(`${d.date}T12:00`).toLocaleDateString('en-GB', { weekday: 'short' });
            return (
              <li key={d.date} className="flex flex-col items-center gap-1 border border-holo-400/15 py-2 font-mono text-xs" title={describeWeather(d.code).en}>
                <span className="text-[10px] text-holo-400/70 uppercase">{label}</span>
                <DayIcon size={20} strokeWidth={1.25} className="text-holo-300" aria-hidden />
                <span className="text-ice">{deg(d.max)}</span>
                <span className="text-holo-400/60">{deg(d.min)}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

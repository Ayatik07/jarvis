// Коды погоды WMO (Всемирная метеорологическая организация), которые отдаёт Open-Meteo.
// Одно число описывает «что за окном»: 0 — ясно, 61 — небольшой дождь, 95 — гроза...

export type WeatherKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

interface CodeInfo {
  kind: WeatherKind;
  en: string;
  ru: string;
}

const TABLE: [codes: number[], info: CodeInfo][] = [
  [[0], { kind: 'clear', en: 'clear sky', ru: 'ясно' }],
  [[1], { kind: 'partly', en: 'mainly clear', ru: 'преимущественно ясно' }],
  [[2], { kind: 'partly', en: 'partly cloudy', ru: 'переменная облачность' }],
  [[3], { kind: 'cloudy', en: 'overcast', ru: 'пасмурно' }],
  [[45, 48], { kind: 'fog', en: 'fog', ru: 'туман' }],
  [[51, 53, 55, 56, 57], { kind: 'drizzle', en: 'drizzle', ru: 'морось' }],
  [[61, 80], { kind: 'rain', en: 'light rain', ru: 'небольшой дождь' }],
  [[63, 65, 66, 67, 81, 82], { kind: 'rain', en: 'rain', ru: 'дождь' }],
  [[71, 85], { kind: 'snow', en: 'light snow', ru: 'небольшой снег' }],
  [[73, 75, 77, 86], { kind: 'snow', en: 'snow', ru: 'снег' }],
  [[95, 96, 99], { kind: 'storm', en: 'thunderstorm', ru: 'гроза' }],
];

export function describeWeather(code: number): CodeInfo {
  return TABLE.find(([codes]) => codes.includes(code))?.[1] ?? { kind: 'cloudy', en: 'unknown conditions', ru: 'неизвестно' };
}

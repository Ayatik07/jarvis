// Формат, в котором НАШ сервер отдаёт погоду браузеру.
// Он проще и стабильнее, чем ответ Open-Meteo: если сменим поставщика погоды,
// браузерный код менять не придётся.

export interface WeatherPlace {
  name: string;
  country?: string;
  lat: number;
  lon: number;
}

export interface WeatherReport {
  place: WeatherPlace;
  current: {
    temp: number; // °C
    feelsLike: number; // °C
    humidity: number; // %
    wind: number; // км/ч
    code: number; // код погоды WMO
    isDay: boolean;
  };
  daily: { date: string; max: number; min: number; code: number }[];
  fetchedAt: number;
}

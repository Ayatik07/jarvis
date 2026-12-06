// Каждая цифра на дашборде знает, откуда она взялась.
// Значок LIVE / SIM будет рисоваться автоматически по полю `source`,
// поэтому показать фейковые данные без пометки просто не получится.

/**
 * live      — настоящие данные из браузера (время, батарея, сеть)
 * estimated — настоящие, но приблизительные (браузер округляет, например память)
 * simulated — выдуманные для атмосферы (загрузка CPU, температура)
 */
export type DataSource = 'live' | 'estimated' | 'simulated';

export interface Metric<T> {
  label: string;
  value: T;
  unit?: string;
  source: DataSource;
}

/** Точка на графике: время (мс) и значение. */
export interface SeriesPoint {
  t: number;
  v: number;
}

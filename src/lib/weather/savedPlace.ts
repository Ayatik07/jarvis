// Последний город, о котором спрашивали, — в localStorage.
// try/catch: в приватном режиме или на сервере localStorage может отсутствовать.

const KEY = 'jarvis-city';

export function getSavedCity(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveCity(city: string): void {
  try {
    localStorage.setItem(KEY, city);
  } catch {
    // не получилось — не страшно, просто не запомним
  }
}

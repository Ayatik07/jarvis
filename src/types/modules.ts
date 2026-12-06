// Список голографических модулей. `as const` превращает массив
// в набор точных строк, а ModuleId выводится из него автоматически —
// добавишь модуль в массив, и тип обновится сам.

export const MODULE_IDS = [
  'status',
  'knowledge',
  'tasks',
  'environment',
  'analysis',
  'conversation',
] as const;

export type ModuleId = (typeof MODULE_IDS)[number];

export interface ModuleMeta {
  id: ModuleId;
  /** Подпись в боковом меню (в стиле HUD — капсом). */
  label: string;
  /** Короткий код для декоративных надписей, например "MOD-01". */
  code: string;
}

export const MODULES: readonly ModuleMeta[] = [
  { id: 'status', label: 'SYSTEM STATUS', code: 'MOD-01' },
  { id: 'knowledge', label: 'KNOWLEDGE CENTER', code: 'MOD-02' },
  { id: 'tasks', label: 'TASK MANAGER', code: 'MOD-03' },
  { id: 'environment', label: 'ENVIRONMENT', code: 'MOD-04' },
  { id: 'analysis', label: 'DATA ANALYSIS', code: 'MOD-05' },
  { id: 'conversation', label: 'AI CONVERSATION', code: 'MOD-06' },
];

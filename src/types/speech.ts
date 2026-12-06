// ─────────────────────────────────────────────────────────────
// Типы для Web Speech API (распознавание речи).
//
// Этот API нестандартный: в Chrome/Edge он называется webkitSpeechRecognition,
// и в стандартной библиотеке TypeScript его нет. Поэтому описываем только то,
// что реально используем. Обрати внимание: мы НЕ трогаем глобальный Window,
// а описываем свой тип WindowWithSpeech — так эти типы не «утекают» в весь проект.
// ─────────────────────────────────────────────────────────────

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

export type SpeechRecognitionErrorCode =
  | 'no-speech'
  | 'aborted'
  | 'audio-capture'
  | 'network'
  | 'not-allowed'
  | 'service-not-allowed'
  | 'language-not-supported'
  | (string & {}); // «любая другая строка», но подсказки для известных кодов сохраняются

export interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: SpeechRecognitionErrorCode;
}

export interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export type WindowWithSpeech = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

/** Язык голоса: распознавание и озвучка. */
export type VoiceLang = 'en-US' | 'ru-RU';

export type SttResult = {
  text: string;
  isFinal: boolean;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

type SttHandlers = {
  onPartial?: (text: string) => void;
  onFinal?: (text: string) => void;
  onError?: (message: string) => void;
};

export type BrowserSpeechRecognizer = {
  supported: boolean;
  start: () => void;
  stop: () => void;
  destroy: () => void;
};

function speechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const root = window as Window & {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return root.SpeechRecognition || root.webkitSpeechRecognition || null;
}

export function isBrowserSpeechSttSupported() {
  return Boolean(speechRecognitionCtor());
}

export function resolveSttLanguage() {
  const languages =
    typeof navigator !== "undefined"
      ? [navigator.language, ...(navigator.languages ?? [])]
      : [];
  for (const language of languages) {
    const code = String(language || "").toLowerCase();
    if (code.startsWith("th")) return "th-TH";
    if (code.startsWith("en")) return "en-US";
  }
  return "th-TH";
}

export function createBrowserSpeechRecognizer(
  handlers: SttHandlers
): BrowserSpeechRecognizer {
  const Ctor = speechRecognitionCtor();
  if (!Ctor) {
    return {
      supported: false,
      start() {},
      stop() {},
      destroy() {},
    };
  }

  let recognition: SpeechRecognitionLike | null = null;
  let wanted = false;
  let stopping = false;

  const attach = (instance: SpeechRecognitionLike) => {
    instance.lang = resolveSttLanguage();
    instance.continuous = true;
    instance.interimResults = true;
    instance.maxAlternatives = 1;
    instance.onresult = (event) => {
      let partial = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const spoken = String(result?.[0]?.transcript || "").trim();
        if (!spoken) continue;
        if (result.isFinal) finalText = spoken;
        else partial = spoken;
      }
      if (partial) {
        console.log("[STT] partial:", partial);
        handlers.onPartial?.(partial);
      }
      if (finalText) {
        console.log("[STT] final:", finalText);
        handlers.onFinal?.(finalText);
      }
    };
    instance.onerror = (event) => {
      const error = String(event.error || "");
      if (error === "aborted" || error === "no-speech") return;
      if (error === "not-allowed") {
        handlers.onError?.(
          "Microphone permission is required for live transcript."
        );
        wanted = false;
        return;
      }
      if (error === "language-not-supported" && instance.lang !== "en-US") {
        instance.lang = "en-US";
      }
    };
    instance.onend = () => {
      if (!wanted || stopping) return;
      window.setTimeout(() => {
        if (!wanted || stopping) return;
        try {
          instance.start();
        } catch {
          // already started
        }
      }, 180);
    };
  };

  const ensure = () => {
    if (recognition) return recognition;
    recognition = new Ctor();
    attach(recognition);
    return recognition;
  };

  return {
    supported: true,
    start() {
      wanted = true;
      stopping = false;
      const instance = ensure();
      try {
        instance.start();
      } catch {
        // already running
      }
    },
    stop() {
      wanted = false;
      stopping = true;
      try {
        recognition?.abort();
      } catch {
        try {
          recognition?.stop();
        } catch {
          // ignore
        }
      }
    },
    destroy() {
      wanted = false;
      stopping = true;
      if (!recognition) return;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.abort();
      } catch {
        try {
          recognition.stop();
        } catch {
          // ignore
        }
      }
      recognition = null;
    },
  };
}

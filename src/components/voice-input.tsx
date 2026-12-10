"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useT } from "@/components/i18n";
import type { Locale } from "@/lib/i18n/config";

// Speech recognition region per app language. US variants where it matters for students here.
const SPEECH_LANG: Record<Locale, string> = { en: "en-US", es: "es-US", fr: "fr-FR", pt: "pt-BR", zh: "zh-CN", hi: "hi-IN", ko: "ko-KR", ar: "ar-SA" };

type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type RecognitionCtor = new () => Recognition;

function getCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Mic button for a text box, using the browser's own speech-to-text. The words land in the
 * box so the person can fix them before sending; nothing is sent on its own. Hidden in
 * browsers without speech recognition (Firefox, for example).
 */
export function VoiceButton({ onText, onStatus, disabled }: { onText: (text: string, final: boolean) => void; onStatus: (message: string, isError: boolean) => void; disabled?: boolean }) {
  const t = useT();
  const locale = useLocale();
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => {
    setSupported(Boolean(getCtor()));
    return () => rec.current?.abort();
  }, []);

  if (!supported) return null;

  const toggle = () => {
    onStatus("", false);
    if (listening) { rec.current?.stop(); return; }
    const Ctor = getCtor();
    if (!Ctor) return;
    const r = new Ctor();
    let failed = false;
    r.lang = SPEECH_LANG[locale];
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      let text = "";
      let final = true;
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i]![0]!.transcript;
        if (!e.results[i]!.isFinal) final = false;
      }
      onText(text.trim(), final);
    };
    r.onerror = (e) => {
      failed = true;
      onStatus(e.error === "not-allowed" || e.error === "service-not-allowed" ? t("voice.blocked") : e.error === "no-speech" ? t("voice.noSpeech") : t("voice.failed"), true);
    };
    r.onend = () => { setListening(false); if (!failed) onStatus("", false); };
    rec.current = r;
    try {
      r.start();
      setListening(true);
      onStatus(t("voice.listening"), false);
    } catch {
      onStatus(t("voice.failed"), true);
    }
  };

  return (
    <button type="button" onClick={toggle} disabled={disabled} aria-pressed={listening}
      title={listening ? t("voice.stop") : t("voice.start")}
      className={`btn-secondary px-3 ${listening ? "border-peach-500 text-peach-700" : ""}`}>
      <span className="sr-only">{listening ? t("voice.stop") : t("voice.start")}</span>
      <svg viewBox="0 0 24 24" className={`h-5 w-5 ${listening ? "animate-pulse" : ""}`} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
        <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
      </svg>
    </button>
  );
}

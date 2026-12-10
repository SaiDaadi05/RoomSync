"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { askAssistantAction, confirmDraftAction, discardDraftAction, type AskResult, type DraftView } from "@/app/actions/assistant";

type Draft = DraftView & { state: "pending" | "busy" | "done" | "discarded" | "error"; link?: string | null; error?: string };
type Turn = { role: "user" | "assistant"; text: string; photo?: boolean; drafts?: Draft[]; error?: boolean };
type Photo = { mediaType: "image/jpeg"; base64: string; preview: string };

const PLACEHOLDERS = [
  "split the $12 pizza with Sam",
  "add oat milk and dish soap",
  "trash every Tuesday, Jordan",
  "I paid $60 for internet, split it",
];

/** Shrink a phone photo to at most 1600px on the long side, as JPEG. Big enough to read a receipt, small enough to send. */
async function shrinkPhoto(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const preview = canvas.toDataURL("image/jpeg", 0.82);
  return { mediaType: "image/jpeg", base64: preview.slice(preview.indexOf(",") + 1), preview };
}

/**
 * Home's quick-add box when AI is on. Plain words or a receipt photo go to Claude, which
 * answers with drafts. Nothing is saved until the person taps Confirm on a draft.
 */
export function AiQuickAdd({ initialDrafts, today }: { initialDrafts: DraftView[]; today: string }) {
  const [turns, setTurns] = useState<Turn[]>(
    initialDrafts.length ? [{ role: "assistant", text: "Still waiting for you from earlier:", drafts: initialDrafts.map((d) => ({ ...d, state: "pending" })) }] : [],
  );
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const placeholder = `e.g. ${PLACEHOLDERS[new Date(today).getUTCDate() % PLACEHOLDERS.length]}`;

  const pickPhoto = async (file: File | undefined) => {
    setPhotoError("");
    if (!file) return;
    try {
      setPhoto(await shrinkPhoto(file));
    } catch {
      setPhotoError("That photo couldn't be opened. Try a JPEG or PNG.");
    }
    if (fileInput.current) fileInput.current.value = "";
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const msg = text.trim();
    if ((!msg && !photo) || busy) return;
    const history = turns.filter((t) => !t.error && t.text).map((t) => ({ role: t.role, text: t.text }));
    const sentPhoto = photo;
    setTurns((ts) => [...ts, { role: "user", text: msg || "Receipt photo", photo: Boolean(sentPhoto) }]);
    setText("");
    setPhoto(null);
    setBusy(true);
    const r: AskResult = await askAssistantAction(msg, history, sentPhoto ? { mediaType: sentPhoto.mediaType, base64: sentPhoto.base64 } : null)
      .catch(() => ({ error: "Couldn't reach the server. Check your connection." }));
    setBusy(false);
    setTurns((ts) => [...ts, r.error
      ? { role: "assistant", text: r.error, error: true }
      : { role: "assistant", text: r.reply ?? "", drafts: (r.drafts ?? []).map((d) => ({ ...d, state: "pending" as const })) }]);
  };

  const updateDraft = (id: string, patch: Partial<Draft>) =>
    setTurns((ts) => ts.map((t) => (t.drafts ? { ...t, drafts: t.drafts.map((d) => (d.id === id ? { ...d, ...patch } : d)) } : t)));
  const confirm = async (id: string) => {
    updateDraft(id, { state: "busy", error: undefined });
    const r = await confirmDraftAction(id).catch(() => ({ error: "Couldn't reach the server." }));
    if ("error" in r && r.error) updateDraft(id, { state: "error", error: r.error });
    else updateDraft(id, { state: "done", link: "link" in r ? r.link : null });
  };
  const discard = async (id: string) => {
    updateDraft(id, { state: "busy" });
    await discardDraftAction(id).catch(() => null);
    updateDraft(id, { state: "discarded" });
  };

  return (
    <div className="card p-3">
      <form onSubmit={send}>
        <div className="flex gap-2">
          <label htmlFor="qa" className="sr-only">Add a chore, shopping item or cost in plain words</label>
          <input id="qa" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={placeholder}
            autoComplete="off" aria-describedby="qa-hint" className="input min-w-0 flex-1" />
          <label className="btn-secondary cursor-pointer px-3" title="Snap a receipt">
            <span className="sr-only">Add a receipt photo</span>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" strokeLinejoin="round" /><circle cx="12" cy="13" r="3.5" />
            </svg>
            <input ref={fileInput} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
          </label>
          <button type="submit" disabled={busy || (!text.trim() && !photo)} className="btn-primary">{busy ? "Reading…" : photo ? "Read" : "Add"}</button>
        </div>
        {photo && (
          <div className="mt-2 flex items-center gap-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.preview} alt="Receipt to read" className="h-14 w-11 rounded border border-slate-300 object-cover" />
            <span className="flex-1 text-muted">Receipt ready. Add a note if something isn&apos;t shared, like &ldquo;the shampoo is mine&rdquo;.</span>
            <button type="button" onClick={() => setPhoto(null)} className="text-xs font-semibold underline underline-offset-2">Remove</button>
          </div>
        )}
        {photoError && <p role="alert" className="mt-2 text-xs text-red-700">{photoError}</p>}
        <p id="qa-hint" className="mt-2 text-xs text-muted">
          Type it the way you&apos;d text a roommate, or snap a receipt. Claude drafts it and nothing saves until you confirm.{" "}
          <Link href="/ai" className="underline underline-offset-2">What Claude sees</Link>
        </p>
      </form>

      {(turns.length > 0 || busy) && (
        <ol className="mt-3 space-y-3 border-t border-slate-300 pt-3 text-sm" aria-live="polite">
          {turns.map((t, i) => (
            <li key={i}>
              {t.role === "user" ? (
                <p className="font-semibold">{t.photo && <span className="mr-1 text-muted">[photo]</span>}{t.text}</p>
              ) : (
                t.text && <p className={t.error ? "text-red-700" : "text-slate-700"}>{t.text}</p>
              )}
              {t.drafts?.map((d) => <DraftCard key={d.id} d={d} onConfirm={confirm} onDiscard={discard} />)}
            </li>
          ))}
          {busy && <li className="text-muted">Reading that…</li>}
        </ol>
      )}
      {turns.length > 0 && !busy && (
        <button type="button" onClick={() => setTurns([])} className="mt-3 text-xs font-semibold text-muted underline underline-offset-2">Clear</button>
      )}
    </div>
  );
}

function DraftCard({ d, onConfirm, onDiscard }: { d: Draft; onConfirm: (id: string) => void; onDiscard: (id: string) => void }) {
  const tone = d.state === "done" ? "border-emerald-300 bg-emerald-50" : d.state === "discarded" ? "border-slate-300 bg-slate-50 text-muted" : "border-amber-300 bg-amber-50";
  return (
    <div className={`mt-2 rounded-lg border p-3 ${tone}`} data-draft>
      <p className="text-xs font-semibold text-muted">{d.state === "done" ? "Saved" : d.state === "discarded" ? "Discarded" : "Draft, not saved yet"}</p>
      <p className="mt-1 whitespace-pre-line text-ink">{d.summary}</p>
      {d.error && <p role="alert" className="mt-2 text-red-700">{d.error}</p>}
      {(d.state === "pending" || d.state === "busy" || d.state === "error") && (
        <div className="mt-2 flex gap-2">
          <button type="button" disabled={d.state === "busy"} onClick={() => onConfirm(d.id)} className="btn-primary min-h-9 flex-1 text-xs">{d.state === "busy" ? "Saving…" : "Confirm"}</button>
          <button type="button" disabled={d.state === "busy"} onClick={() => onDiscard(d.id)} className="btn-secondary min-h-9 flex-1 text-xs">Discard</button>
        </div>
      )}
      {d.state === "done" && d.link && <Link href={d.link} className="mt-2 inline-block text-xs font-semibold underline underline-offset-2">View</Link>}
    </div>
  );
}

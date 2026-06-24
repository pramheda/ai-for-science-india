"use client";

import { useState } from "react";

interface Props {
  target: { id: string; name: string; kind: "org" | "investor" } | null;
  onClose: () => void;
}

export default function ReportModal({ target, onClose }: Props) {
  const [kind, setKind] = useState<"correction" | "new-org" | "new-investor">(
    target ? "correction" : "new-org"
  );
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">(
    "idle"
  );
  const [msg, setMsg] = useState("");

  async function submit() {
    setState("sending");
    setMsg("");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          targetId: target?.id ?? null,
          note,
          email: email || undefined,
          payload: kind === "correction" ? { note } : { name, website, note },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");
      setState("done");
      setMsg(
        "Received. An automated evidence check will review this against public sources before any change goes live — claims aren't published on trust."
      );
    } catch (e) {
      setState("error");
      setMsg(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  const inputCls =
    "focus-ring w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-[14px] text-ink placeholder:text-ink-muted";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-md border border-border bg-surface p-5 shadow-float sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <h3 className="font-serif text-[20px] font-semibold text-ink">
            {target ? "Report an error" : "Add to the map"}
          </h3>
          <button
            onClick={onClose}
            className="focus-ring rounded-sm p-1 text-ink-muted hover:bg-surface-sunken"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {target && (
          <p className="mb-4 text-[13px] text-ink-muted">
            Regarding <span className="text-ink">{target.name}</span>
          </p>
        )}

        {state === "done" ? (
          <div className="space-y-5">
            <p className="text-[14px] leading-relaxed text-ink-secondary">
              {msg}
            </p>
            <button
              onClick={onClose}
              className="focus-ring h-9 w-full rounded-sm bg-accent px-4 text-[14px] font-medium text-white hover:bg-accent-hover"
            >
              Close
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {!target && (
              <div className="flex gap-1.5">
                {(["new-org", "new-investor"] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => setKind(k)}
                    className={`h-7 rounded-sm border px-3 text-[12px] font-medium ${
                      kind === k
                        ? "border-accent bg-accent-wash text-accent"
                        : "border-border text-ink-secondary hover:bg-surface-sunken"
                    }`}
                  >
                    {k === "new-org" ? "Organization" : "Investor"}
                  </button>
                ))}
              </div>
            )}

            {!target && (
              <>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name"
                  className={inputCls}
                />
                <input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="Website (https://…)"
                  className={inputCls}
                />
              </>
            )}

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                target
                  ? "What's wrong or out of date? A source link speeds up verification."
                  : "What do they do in AI for science? A source link speeds up verification."
              }
              rows={4}
              className={`${inputCls} resize-none`}
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (optional)"
              className={inputCls}
            />

            {state === "error" && (
              <p className="text-[12px] text-warning">{msg}</p>
            )}

            <p className="text-[12px] leading-relaxed text-ink-muted">
              Submissions aren't published directly. An automated evidence check
              cross-references public sources and only applies changes it can
              verify; everything else is queued for review.
            </p>

            <button
              disabled={state === "sending" || (!note && !name)}
              onClick={submit}
              className="focus-ring h-9 w-full rounded-sm bg-accent px-4 text-[14px] font-medium text-white hover:bg-accent-hover disabled:opacity-40"
            >
              {state === "sending" ? "Sending…" : "Submit for evidence check"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

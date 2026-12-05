"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Flag, X } from "lucide-react";
import { useDialog } from "@/lib/useDialog";

const reasons = ["Event concern", "Misleading information", "Payment concern", "Venue mismatch", "Cancellation issue"];

const field = "mt-2 w-full rounded-md border border-line bg-bg px-4 text-sm text-ink outline-none focus:border-silver";

export default function ReportDialog({ event }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(reasons[0]);
  const [details, setDetails] = useState("");
  const [state, setState] = useState("");
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDialog(open, dialogRef, close);

  const submit = async (submitEvent) => {
    submitEvent.preventDefault();
    setSaving(true);
    setState("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetType: "event", targetId: String(event.id), reason, details }),
      });
      if (response.status === 401) {
        window.location.href = `/auth?callbackUrl=${encodeURIComponent("/events")}`;
        return;
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setState(result.message);
      setDetails("");
    } catch (reportError) {
      setState(reportError.message || "Your report could not be sent.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-8 items-center gap-1.5 text-[11px] text-muted transition hover:text-ink">
        <Flag size={12} /> Report
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-bg/90 p-4">
            <div aria-hidden="true" className="absolute inset-0" onClick={close} />
            <form
              ref={dialogRef}
              tabIndex={-1}
              onSubmit={submit}
              role="dialog"
              aria-modal="true"
              aria-labelledby="report-title"
              className="relative max-h-full w-full max-w-lg overflow-y-auto rounded-lg border border-line bg-surface p-6 text-left text-ink outline-none"
            >
              <button type="button" aria-label="Close" onClick={close} className="absolute right-4 top-4 grid size-11 place-items-center rounded-md border border-line transition hover:border-silver">
                <X size={16} />
              </button>
              <h2 id="report-title" className="pr-14 text-2xl font-medium tracking-[-0.04em]">Report this event</h2>
              <p className="mt-3 text-sm leading-6 text-muted">Reports are stored for platform review. Submitting a report does not automatically remove an event.</p>
              <label className="mt-6 block text-xs text-muted">
                Reason
                <select value={reason} onChange={(change) => setReason(change.target.value)} className={`${field} min-h-12`}>
                  {reasons.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="mt-4 block text-xs text-muted">
                What happened?
                <textarea required minLength={10} maxLength={1200} rows={5} value={details} onChange={(change) => setDetails(change.target.value)} className={`${field} py-3 leading-6`} />
              </label>
              {state && <p role="status" className="mt-4 text-sm text-silver">{state}</p>}
              <button disabled={saving} className="mt-5 min-h-11 rounded-md border border-silver bg-bg px-6 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:bg-line disabled:opacity-60">
                {saving ? "Submitting..." : "Submit report"}
              </button>
            </form>
          </div>,
          document.body,
        )}
    </>
  );
}

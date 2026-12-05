"use client";

// "Going" is only granted by a host. This is how a visitor asks for a place.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TicketCheck } from "lucide-react";
import { useEventActivity } from "@/components/social/EventActivityProvider";

export default function GuestListRequest({ event, userStatus }) {
  const { authenticated } = useEventActivity();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const closed = event.guestListClosesAt && new Date(event.guestListClosesAt) < new Date();
  const available = event.uploaded && event.venueConfirmed && event.guestListEnabled && !closed;

  const request = async () => {
    if (!authenticated) {
      router.push("/auth?callbackUrl=%2Fevents");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/guest-list", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ eventId: event.id, source: "public_request" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your request could not be sent.");
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-6 rounded-md border border-line p-4">
      <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">Getting in</h3>
      <p className="mt-2 text-[13px] leading-6 text-muted">
        {userStatus === "going"
          ? "Your place is confirmed."
          : available
            ? "Ask the host for a place. You show as Going once they confirm it."
            : closed
              ? "The guest list for this event has closed."
              : "The host hasn't opened a guest list for this event yet."}
      </p>
      {available && userStatus !== "going" && !message && (
        <button
          type="button"
          onClick={request}
          disabled={saving}
          className="mt-3 flex min-h-11 items-center gap-2 rounded-md border border-silver bg-bg px-5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:bg-line disabled:opacity-60"
        >
          <TicketCheck size={14} /> {saving ? "Sending..." : "Request guest list"}
        </button>
      )}
      {message && <p role="status" className="mt-3 text-[13px] leading-6 text-ink">{message}</p>}
      {error && <p role="alert" className="mt-3 text-[13px] leading-6 text-red-300">{error}</p>}
    </div>
  );
}

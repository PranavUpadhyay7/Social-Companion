"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, MapPin, X } from "lucide-react";
import { eventCities } from "@/data/events";
import { todayISO } from "@/lib/eventDates";
import { useDialog } from "@/lib/useDialog";
import { fromHeic, isHeic, MAX_SOURCE_IMAGE_BYTES, PHOTO_ACCEPT, shrinkImage } from "@/lib/shrinkImage";

const MAX_COVER_BYTES = 8 * 1024 * 1024;

const initialForm = {
  title: "",
  shortTitle: "",
  city: "Mumbai",
  venue: "",
  description: "",
  exactVenueAddress: "",
  venueContact: "",
  dateISO: "",
  time: "",
  priceAmount: "",
  capacity: "",
  artistDetails: "",
  artistInstagram: "",
  tableInformation: "",
  entryConditions: "",
  refundPolicy: "",
};

export default function CreateEventModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [cover, setCover] = useState(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [converting, setConverting] = useState(false);
  const dialogRef = useRef(null);

  // "checking" | "ready" | "needs-profile": hosts find this out before typing.
  const [host, setHost] = useState("checking");
  const [submitted, setSubmitted] = useState("");

  const close = () => {
    if (saving) return;
    setSubmitted("");
    setError("");
    onClose();
  };
  useDialog(open, dialogRef, close);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setHost("checking");
    fetch("/api/promoter/profile", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!active) return;
        // If the check itself fails, show the form; the server still enforces the rule.
        setHost(response.ok && !payload.promoter?.instagram ? "needs-profile" : "ready");
      })
      .catch(() => active && setHost("ready"));
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  if (!open) return null;

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const chooseCover = async (picked) => {
    if (picked && picked.size > MAX_SOURCE_IMAGE_BYTES) {
      setError("Choose a cover image of 25 MB or smaller.");
      return;
    }
    let file = picked;
    if (picked && isHeic(picked)) {
      setError("");
      setConverting(true);
      try {
        file = await fromHeic(picked);
      } catch {
        setError("This iPhone photo (HEIC) could not be opened. Try saving it as a JPG first.");
        return;
      } finally {
        setConverting(false);
      }
    }
    setError("");
    if (preview) URL.revokeObjectURL(preview);
    setCover(file || null);
    setPreview(file ? URL.createObjectURL(file) : "");
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => payload.set(key, value));
      if (cover) {
        const upload = await shrinkImage(cover);
        if (upload.size > MAX_COVER_BYTES) throw new Error("This cover could not be made small enough. Try another image.");
        payload.set("cover", upload);
      }

      const response = await fetch("/api/events", { method: "POST", body: payload });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || (response.status === 413 ? "The cover is too large to upload. Try a smaller image." : "The event could not be submitted."));

      onCreated(result.event);
      setForm(initialForm);
      chooseCover(null);
      setSubmitted(result.message || "Event submitted.");
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "mt-2 h-12 w-full rounded-md border border-line bg-bg px-4 text-sm text-ink outline-none transition placeholder:text-muted focus:border-silver";

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-bg/90 px-4 py-5 sm:py-10">
      <div aria-hidden="true" onClick={close} className="absolute inset-0" />
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-event-title"
        className="relative mx-auto w-full max-w-[920px] rounded-lg border border-line bg-surface text-ink outline-none"
      >
        <header className="flex items-start justify-between gap-6 border-b border-line px-5 py-6 sm:px-8">
          <div>
            <h2 id="create-event-title" className="text-3xl font-medium tracking-[-0.045em] sm:text-4xl">
              List your event
            </h2>
            <p className="mt-2 max-w-[50ch] text-sm leading-6 text-muted">
              Submit a complete event for venue confirmation and platform review. It will not appear publicly until approved.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={saving}
            aria-label="Close"
            className="grid size-11 shrink-0 place-items-center rounded-md border border-line text-muted transition hover:border-silver hover:text-ink active:scale-95"
          >
            <X size={18} />
          </button>
        </header>

        {submitted ? (
          <div className="p-5 sm:p-8">
            <p role="status" className="max-w-[56ch] text-base leading-7 text-ink">{submitted}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/promoter" className="inline-flex min-h-12 items-center rounded-md border border-silver bg-bg px-6 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition hover:bg-line">
                Track it in Promoter studio
              </Link>
              <button type="button" onClick={close} className="min-h-12 px-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition hover:text-ink">
                Done
              </button>
            </div>
          </div>
        ) : host !== "ready" ? (
          <div className="p-5 sm:p-8">
            {host === "checking" ? (
              <p className="text-sm text-muted">Checking your host profile…</p>
            ) : (
              <>
                <p className="max-w-[56ch] text-base leading-7 text-ink">Before you list an event, set up your promoter profile and connect Instagram. It takes a few minutes.</p>
                <Link href="/promoter" className="mt-6 inline-flex min-h-12 items-center rounded-md border border-silver bg-bg px-6 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition hover:bg-line">
                  Set up promoter profile
                </Link>
              </>
            )}
          </div>
        ) : (
        <form onSubmit={submit} className="grid gap-7 p-5 sm:p-8 lg:grid-cols-[0.82fr_1.18fr]">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
              Event cover
              <span className="relative mt-3 flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed border-line bg-bg transition hover:border-silver focus-within:border-silver">
                {converting ? (
                  <span role="status" className="px-6 text-center text-muted">Converting your iPhone photo...</span>
                ) : preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Selected event cover" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-3 px-6 text-center text-muted">
                    <ImagePlus size={24} strokeWidth={1.4} />
                    JPG, PNG, WebP or iPhone HEIC · max 25 MB
                  </span>
                )}
                <input
                  type="file"
                  accept={PHOTO_ACCEPT}
                  required={!cover}
                  onChange={(event) => chooseCover(event.target.files?.[0])}
                  className="sr-only"
                />
              </span>
            </label>
          </div>

          <div className="grid content-start gap-5 sm:grid-cols-2">
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              Full event name
              <input required maxLength={140} value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="After Dark: House and Techno" className={inputClass} />
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              Card title
              <input required maxLength={45} value={form.shortTitle} onChange={(event) => update("shortTitle", event.target.value)} placeholder="After Dark" className={inputClass} />
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              City
              <span className="relative block">
                <MapPin aria-hidden="true" size={15} className="pointer-events-none absolute left-4 top-[26px] z-10 text-silver" />
                <select value={form.city} onChange={(event) => update("city", event.target.value)} className={`${inputClass} pl-10`}>
                  {eventCities.map((city) => <option key={city} className="bg-surface">{city}</option>)}
                </select>
              </span>
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              Area shown to everyone
              <input required maxLength={140} value={form.venue} onChange={(event) => update("venue", event.target.value)} placeholder="Private flat, Lower Parel" aria-describedby="venue-note" className={inputClass} />
              <span id="venue-note" className="mt-2 block text-[11px] leading-5 text-muted">This is public. Don&apos;t type your home address here; use the exact address field below, which isn&apos;t shown on the listing.</span>
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              <span className="flex items-baseline justify-between gap-3">
                <span>Event description</span>
                <span className="font-mono text-[10px] text-muted">{form.description.length}/500</span>
              </span>
              <textarea required maxLength={500} rows={4} value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="Describe the format, music and vibe. Mention the dress code and minimum age here too." className={`${inputClass} h-auto min-h-28 py-3 leading-6`} />
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              Exact venue address
              <input required maxLength={300} value={form.exactVenueAddress} onChange={(event) => update("exactVenueAddress", event.target.value)} placeholder="Building, street, area and PIN code" className={inputClass} />
            </label>
            <label className="text-xs font-medium text-ink">
              Venue contact
              <input required maxLength={120} value={form.venueContact} onChange={(event) => update("venueContact", event.target.value)} placeholder="Name and official contact" className={inputClass} />
            </label>
            <label className="text-xs font-medium text-ink">
              Date
              <input required type="date" min={todayISO()} value={form.dateISO} onChange={(event) => update("dateISO", event.target.value)} className={`${inputClass} [color-scheme:dark]`} />
            </label>
            <label className="text-xs font-medium text-ink">
              Time
              <input required maxLength={80} value={form.time} onChange={(event) => update("time", event.target.value)} placeholder="10:00 PM - 4:00 AM" className={inputClass} />
            </label>
            <label className="text-xs font-medium text-ink">
              Ticket price in ₹ <span className="text-muted">(use 0 for free)</span>
              <input required type="number" min="0" max="1000000" step="1" value={form.priceAmount} onChange={(event) => update("priceAmount", event.target.value)} placeholder="1499" className={inputClass} />
            </label>
            <label className="text-xs font-medium text-ink">
              Capacity
              <input required type="number" min="1" max="1000000" value={form.capacity} onChange={(event) => update("capacity", event.target.value)} placeholder="350" className={inputClass} />
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              Artist or performer details
              <textarea maxLength={1500} rows={3} value={form.artistDetails} onChange={(event) => update("artistDetails", event.target.value)} placeholder="Artist names, set format and representation contact where relevant." className={`${inputClass} h-auto py-3 leading-6`} />
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              Artist Instagram <span className="text-muted">(optional)</span>
              <input maxLength={160} value={form.artistInstagram} onChange={(event) => update("artistInstagram", event.target.value)} placeholder="@artistname or instagram.com/artistname" className={inputClass} />
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              Ticket and table information
              <textarea maxLength={1200} rows={3} value={form.tableInformation} onChange={(event) => update("tableInformation", event.target.value)} placeholder="Ticket tiers, table minimums and what each package includes." className={`${inputClass} h-auto py-3 leading-6`} />
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              Entry conditions
              <textarea required maxLength={1200} rows={3} value={form.entryConditions} onChange={(event) => update("entryConditions", event.target.value)} placeholder="ID requirements, arrival cut-off, prohibited items and venue discretion." className={`${inputClass} h-auto py-3 leading-6`} />
            </label>
            <label className="sm:col-span-2 text-xs font-medium text-ink">
              Refund and cancellation policy
              <textarea required maxLength={1600} rows={3} value={form.refundPolicy} onChange={(event) => update("refundPolicy", event.target.value)} placeholder="Explain refunds, rescheduling and event cancellation terms." className={`${inputClass} h-auto py-3 leading-6`} />
            </label>
            {error && <p role="alert" className="sm:col-span-2 text-sm text-red-300">{error}</p>}
            <button
              type="submit"
              disabled={saving || converting}
              className="sm:col-span-2 h-12 rounded-md border border-silver bg-bg px-6 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:border-silver active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Submitting..." : "Submit for review"}
            </button>
          </div>
        </form>
        )}
      </section>
    </div>
  );
}

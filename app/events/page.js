"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import FeaturedEvent from "@/components/events/FeaturedEvent";
import EventGrid from "@/components/events/EventGrid";
import FilterDrawer from "@/components/events/FilterDrawer";
import CreateEventModal from "@/components/events/CreateEventModal";
import { Footer } from "@/components/ui/footer-section";
import { events } from "@/data/events";
import { addDays, todayISO, weekendRange } from "@/lib/eventDates";
import { NO_FILTERS, hasFilters, toggleChoice } from "@/lib/eventFilters";
import { useEventActivity } from "@/components/social/EventActivityProvider";

function filterEvents(eventsToFilter, filters) {
  const today = todayISO();
  const tomorrow = addDays(today, 1);
  const weekEnd = addDays(today, 7);
  const [weekendStart, weekendEnd] = weekendRange(today);

  const dateTests = {
    Today: (date) => date === today,
    Tomorrow: (date) => date === tomorrow,
    "This Week": (date) => date <= weekEnd,
    "This Weekend": (date) => date >= weekendStart && date <= weekendEnd,
  };
  const priceTests = {
    Free: (price) => price === 0,
    Paid: (price) => price > 0,
    "Under ₹2,000": (price) => price <= 2000,
    "Under ₹5,000": (price) => price <= 5000,
  };
  const matchesAny = (selected, test) => !selected.length || selected.some(test);

  return eventsToFilter.filter((event) => {
    const price = Number(event.price.replace(/[^0-9.]/g, "")) || 0;
    return (
      matchesAny(filters.city, (city) => event.city === city) &&
      matchesAny(filters.date, (option) => dateTests[option](event.dateISO)) &&
      matchesAny(filters.price, (option) => priceTests[option](price))
    );
  });
}

export default function Events() {
  const [filterOpen, setFilterOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [uploadedEvents, setUploadedEvents] = useState([]);
  const [filters, setFilters] = useState(NO_FILTERS);

  // Only events that haven't happened yet, soonest first.
  const allEvents = useMemo(() => {
    const today = todayISO();
    return [...events, ...uploadedEvents]
      .filter((event) => event.dateISO >= today)
      .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  }, [uploadedEvents]);
  const filteredEvents = useMemo(
    () => filterEvents(allEvents, filters),
    [allEvents, filters],
  );
  const [counts, setCounts] = useState({});
  const { authenticated, setEventStatus, activity } = useEventActivity();
  const handledAction = useRef("");
  const router = useRouter();

  useEffect(() => {
    let active = true;
    fetch("/api/events", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (response.ok && active) setUploadedEvents(payload.events || []);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  // Headline Interested / Going numbers; refreshed after the visitor changes theirs.
  useEffect(() => {
    let active = true;
    fetch("/api/events/counts", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (payload && active) setCounts(payload.counts || {});
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [activity]);

  useEffect(() => {
    if (!authenticated) return;
    const params = new URLSearchParams(window.location.search);
    const eventId = Number(params.get("eventId"));
    const status = params.get("eventStatus");
    const actionKey = `${eventId}:${status}`;
    if (
      handledAction.current === actionKey ||
      !Number.isInteger(eventId) ||
      !["interested", "going"].includes(status)
    ) {
      return;
    }

    handledAction.current = actionKey;
    setEventStatus(eventId, status, { returnTo: "/events" }).then((result) => {
      if (result.saved) router.replace("/events#upcoming-events", { scroll: false });
    });
  }, [authenticated, router, setEventStatus]);

  useEffect(() => {
    if (!authenticated) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("createEvent") === "1") setCreateOpen(true);
  }, [authenticated]);

  const openCreateEvent = () => {
    if (!authenticated) {
      router.push(`/auth?callbackUrl=${encodeURIComponent("/events?createEvent=1")}`);
      return;
    }
    setCreateOpen(true);
  };

  return (
    <main className="relative min-h-screen overflow-x-clip bg-bg text-ink">
      <div className="relative z-10">
        <FeaturedEvent total={allEvents.length} shown={filteredEvents.length} />
        <EventGrid
          events={filteredEvents}
          counts={counts}
          authenticated={authenticated}
          dates={filters.date}
          onDate={(date) => setFilters((current) => ({ ...current, date: date ? toggleChoice(current.date, date) : [] }))}
          // "Tomorrow" has no chip in the bar, so it counts on the Filters button.
          extraFilters={filters.city.length + filters.price.length + Number(filters.date.includes("Tomorrow"))}
          onClear={hasFilters(filters) ? () => setFilters(NO_FILTERS) : undefined}
          onFilterClick={() => setFilterOpen(true)}
          onCreateClick={openCreateEvent}
        />
      </div>
      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        onApply={setFilters}
        getResultCount={(draftFilters) => filterEvents(allEvents, draftFilters).length}
      />
      <CreateEventModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(event) => {
          if (["Published", "published"].includes(event.status)) {
            setUploadedEvents((current) => [event, ...current]);
          }
        }}
      />
      <Footer />
    </main>
  );
}

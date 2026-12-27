import { createFileRoute, Link } from "@tanstack/react-router";
import { hearth, pageTitle } from "@/config/hearth";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Gift, Heart, MapPin, Search, Sparkles, Timer } from "lucide-react";
import { CountUp, Chip, Eyebrow, Reveal } from "@/components/bits";
import { Photo } from "@/lib/photos";
import { useMe, personLabel } from "@/lib/session";
import {
  useArchiveSites,
  useCountdowns,
  useEvents,
  useLetters,
  useMemories,
  usePlaces,
  useSettings,
  useStrips,
  useTimeline,
} from "@/lib/db";
import {
  dailyPick,
  daysTogether,
  isSameDayOfYear,
  nextAnniversary,
  prettyDate,
  shortDate,
  startDateFrom,
} from "@/lib/stats";
import { getSurpriseState } from "@/lib/surprise.functions";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({
    meta: [
      { title: pageTitle("Home") },
      { name: "description", content: hearth.description },
      { property: "og:title", content: pageTitle("Home") },
      { property: "og:description", content: hearth.description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Home,
});

function Home() {
  const { data: me } = useMe();
  const { data: settings } = useSettings();
  const memories = useMemories();
  const timeline = useTimeline();
  const places = usePlaces();
  const letters = useLetters();
  const events = useEvents();
  const strips = useStrips();
  const archive = useArchiveSites();
  const countdowns = useCountdowns();

  const fetchSurprise = useServerFn(getSurpriseState);
  const surprise = useQuery({ queryKey: ["surprise"], queryFn: () => fetchSurprise({}) });

  const start = startDateFrom(settings);
  const days = daysTogether(start);
  const anniversary = nextAnniversary(start);

  const photoCount =
    (memories.data ?? []).reduce((n, m) => n + m.photos.length, 0) +
    (timeline.data ?? []).reduce((n, t) => n + t.photos.length, 0) +
    (places.data ?? []).reduce((n, p) => n + p.photos.length, 0);

  const visited = (places.data ?? []).filter((p) => p.kind === "visited").length;
  const wish = (places.data ?? []).filter((p) => p.kind !== "visited").length;

  const onThisDay = [
    ...(timeline.data ?? [])
      .filter((t) => isSameDayOfYear(t.event_date))
      .map((t) => ({ id: t.id, title: t.title, date: t.event_date, photo: t.photos[0] ?? null })),
    ...(memories.data ?? [])
      .filter((m) => isSameDayOfYear(m.memory_date))
      .map((m) => ({ id: m.id, title: m.title, date: m.memory_date, photo: m.photos[0] ?? null })),
  ];

  const featured =
    (memories.data ?? []).find((m) => m.is_featured) ?? dailyPick(memories.data ?? []);
  const recentTimeline = [...(timeline.data ?? [])].reverse().slice(0, 4);
  const latestLetter = (letters.data ?? []).find(
    (l) => l.recipient === me?.person || l.created_by === me?.userId,
  );
  const placeIdea = dailyPick(
    (places.data ?? []).filter((p) => p.kind !== "visited"),
    2,
  );
  const nextEvent = (events.data ?? []).find(
    (e) => new Date(e.event_date).getTime() >= Date.now() - 864e5,
  );

  const hour = new Date().getHours();
  const greeting =
    hour < 5 ? "Still awake" : hour < 12 ? "Good morning" : hour < 18 ? "Hello" : "Good evening";

  return (
    <div className="space-y-6">
      <section className="animate-fade-up glass relative overflow-hidden rounded-[2rem] px-6 py-9 sm:px-10 sm:py-12">
        <div className="warm-gradient pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative">
          <Eyebrow>
            {greeting}, {me?.displayName ?? "you"}
          </Eyebrow>
          <h1 className="mt-3 max-w-2xl font-display text-5xl leading-[1.02] sm:text-7xl">
            {hearth.welcome.homeTitle}{" "}
            <span className="text-brand-deep italic">{hearth.welcome.homeTitleAccent}</span>.
          </h1>
          <p className="mt-4 max-w-lg text-mute">{hearth.welcome.homeBody}</p>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Days together" value={days} />
            <Stat label="Memories" value={memories.data?.length ?? 0} />
            <Stat label="Photos kept" value={photoCount} />
            <Stat label="Letters" value={letters.data?.length ?? 0} />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Chip tone="warm">
              <Heart className="size-3" /> Since {prettyDate(start)}
            </Chip>
            <Chip tone="brand">
              {anniversary.daysUntil === 0
                ? "Anniversary is today"
                : `${anniversary.daysUntil} ${anniversary.daysUntil === 1 ? "day" : "days"} to anniversary`}
            </Chip>
            <Chip>
              {visited} places visited · {wish} on the wishlist
            </Chip>
            <Chip>{strips.data?.length ?? 0} photobooth strips</Chip>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 font-medium text-brand-deep"
            >
              <Search className="size-4" /> Search everything of ours
            </Link>
            <Link
              to="/countdowns"
              className="inline-flex items-center gap-1.5 font-medium text-brand-deep"
            >
              <Timer className="size-4" /> Countdowns
              {countdowns.data && countdowns.data.length > 0 ? (
                <span className="text-mute">({countdowns.data.length})</span>
              ) : null}
            </Link>
          </div>
        </div>
      </section>

      {onThisDay.length > 0 ? (
        <Reveal className="glass rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand" />
            <p className="text-[11px] uppercase tracking-[0.2em] text-brand">On this day</p>
          </div>
          <div className="mt-4 flex gap-4 overflow-x-auto pb-1">
            {onThisDay.map((item) => (
              <div key={item.id} className="flex min-w-[220px] items-center gap-3">
                <Photo
                  path={item.photo}
                  alt={item.title}
                  className="size-16 shrink-0 rounded-2xl"
                />
                <div>
                  <p className="font-display text-xl leading-tight">{item.title}</p>
                  <p className="text-xs text-mute">{shortDate(item.date)}</p>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-12">
        <Reveal className="glass overflow-hidden rounded-3xl lg:col-span-7">
          {featured?.photos[0] ? (
            <Photo
              path={featured.photos[0]}
              alt={featured.title}
              className="aspect-[16/10] w-full"
            />
          ) : null}
          <div className="p-6">
            <Eyebrow>{featured?.is_featured ? "Pinned memory" : "Memory of the day"}</Eyebrow>
            <h2 className="mt-2 font-display text-3xl leading-tight">
              {featured?.title ?? "Nothing here yet"}
            </h2>
            <p className="mt-2 line-clamp-3 text-sm text-mute">
              {featured?.description ??
                "Add the first memory and this space starts filling itself in."}
            </p>
            <div className="mt-4 flex items-center gap-3 text-xs text-mute">
              {featured?.memory_date ? <span>{prettyDate(featured.memory_date)}</span> : null}
              {featured?.location ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" /> {featured.location}
                </span>
              ) : null}
            </div>
            <Link
              to="/us"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-deep"
            >
              Open the photo wall <ArrowRight className="size-4" />
            </Link>
          </div>
        </Reveal>

        <div className="space-y-5 lg:col-span-5">
          <Reveal delay={60} className="glass rounded-3xl p-6">
            <Eyebrow>Timeline glimpse</Eyebrow>
            <ol className="mt-4 space-y-3.5">
              {recentTimeline.length === 0 ? (
                <li className="text-sm text-mute">
                  The story starts as soon as you add the first moment.
                </li>
              ) : (
                recentTimeline.map((t) => (
                  <li key={t.id} className="relative pl-5">
                    <span className="absolute left-0 top-1.5 size-2 rounded-full bg-brand" />
                    <p className="font-display text-lg leading-tight">{t.title}</p>
                    <p className="text-xs text-mute">{shortDate(t.event_date)}</p>
                  </li>
                ))
              )}
            </ol>
            <Link
              to="/timeline"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-deep"
            >
              Walk the whole timeline <ArrowRight className="size-4" />
            </Link>
          </Reveal>

          {surprise.data?.event ? (
            <Reveal delay={100}>
              <Link
                to="/surprise"
                className="glass-solid group relative block overflow-hidden rounded-3xl p-6"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-brand/18 via-accent/18 to-transparent" />
                <div className="sheen absolute inset-0" />
                <div className="relative">
                  <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-brand-deep">
                    <Gift className="size-3" /> For {personLabel(surprise.data.event.recipient)}
                  </p>
                  <h3 className="mt-3 font-display text-3xl leading-tight">
                    {surprise.data.event.title}
                  </h3>
                  <p className="mt-2 text-sm text-mute">{surprise.data.event.teaser}</p>
                  <p className="mt-4 text-sm font-medium text-brand-deep">
                    {surprise.data.event.available
                      ? `${surprise.data.revealed} of ${surprise.data.total} revealed →`
                      : `Opens ${prettyDate(surprise.data.event.availableFrom)}`}
                  </p>
                </div>
              </Link>
            </Reveal>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <Reveal className="glass rounded-3xl p-6">
          <Eyebrow>Latest letter</Eyebrow>
          <h3 className="mt-2 font-display text-2xl leading-tight">
            {latestLetter?.title ?? "No letters yet"}
          </h3>
          <p className="mt-2 text-sm text-mute">
            {latestLetter
              ? latestLetter.unlock_date && new Date(latestLetter.unlock_date) > new Date()
                ? `Sealed until ${shortDate(latestLetter.unlock_date)}`
                : `For ${personLabel(latestLetter.recipient)}`
              : "Write one to be opened later."}
          </p>
          <Link
            to="/letters"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-deep"
          >
            Go to letters <ArrowRight className="size-4" />
          </Link>
        </Reveal>

        <Reveal delay={60} className="glass rounded-3xl p-6">
          <Eyebrow>Somewhere to go</Eyebrow>
          <h3 className="mt-2 font-display text-2xl leading-tight">
            {placeIdea?.name ?? "Add a place you'd love"}
          </h3>
          <p className="mt-2 line-clamp-2 text-sm text-mute">
            {placeIdea?.description ?? placeIdea?.location_label ?? "Dream places live here too."}
          </p>
          <Link
            to="/places"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-deep"
          >
            Open the map <ArrowRight className="size-4" />
          </Link>
        </Reveal>

        <Reveal delay={120} className="glass rounded-3xl p-6">
          <Eyebrow>{nextEvent ? "Coming up" : "Throwback"}</Eyebrow>
          <h3 className="mt-2 font-display text-2xl leading-tight">
            {nextEvent?.title ?? archive.data?.[0]?.name ?? "Nothing scheduled"}
          </h3>
          <p className="mt-2 text-sm text-mute">
            {nextEvent
              ? `${prettyDate(nextEvent.event_date)}${nextEvent.location ? ` · ${nextEvent.location}` : ""}`
              : (archive.data?.[0]?.description ?? "Save the little dates that matter.")}
          </p>
          <Link
            to={nextEvent ? "/us" : "/archive"}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-deep"
          >
            {nextEvent ? "See our dates" : "Visit the archive"} <ArrowRight className="size-4" />
          </Link>
        </Reveal>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white/60 px-4 py-3.5 hairline">
      <p className="font-display text-3xl leading-none text-brand-deep">
        <CountUp value={value} />
      </p>
      <p className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-mute">{label}</p>
    </div>
  );
}

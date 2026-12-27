import { createFileRoute, Link } from "@tanstack/react-router";
import { hearth, pageTitle } from "@/config/hearth";
import { useMemo, useState } from "react";
import { Search, Shuffle, Sparkles } from "lucide-react";
import { Chip, EmptyState, PageHeading, Reveal, SoftButton } from "@/components/bits";
import { TextInput } from "@/components/forms";
import { Photo } from "@/lib/photos";
import { useAuthorPeople, personLabel, type Person } from "@/lib/session";
import {
  useArchiveSites,
  useLetters,
  useMemories,
  usePlaces,
  usePlans,
  useSongs,
  useTimeline,
} from "@/lib/db";
import { isSameDayOfYear, shortDate } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/discover")({
  head: () => ({
    meta: [
      { title: pageTitle("Discover") },
      {
        name: "description",
        content: hearth.description,
      },
      { property: "og:title", content: pageTitle("Discover") },
      {
        property: "og:description",
        content: hearth.description,
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DiscoverPage,
});

type Kind = "memory" | "moment" | "place" | "letter" | "plan" | "song" | "site";

type Hit = {
  id: string;
  kind: Kind;
  title: string;
  detail: string;
  date: string | null;
  photo: string | null;
  createdBy: string | null;
  to: "/us" | "/timeline" | "/places" | "/letters" | "/future" | "/music" | "/archive";
};

const KIND_LABEL: Record<Kind, string> = {
  memory: "Memory",
  moment: "Timeline",
  place: "Place",
  letter: "Letter",
  plan: "Plan",
  song: "Song",
  site: "Old site",
};

const KINDS: Kind[] = ["memory", "moment", "place", "letter", "plan", "song", "site"];

function DiscoverPage() {
  const authorPerson = useAuthorPeople();
  const memories = useMemories();
  const timeline = useTimeline();
  const places = usePlaces();
  const letters = useLetters();
  const plans = usePlans();
  const songs = useSongs();
  const sites = useArchiveSites();

  const [query, setQuery] = useState("");
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [person, setPerson] = useState<"all" | Person>("all");
  const [photosOnly, setPhotosOnly] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const everything = useMemo<Hit[]>(() => {
    const hits: Hit[] = [];

    for (const m of memories.data ?? [])
      hits.push({
        id: `memory-${m.id}`,
        kind: "memory",
        title: m.title,
        detail: [m.description, m.location].filter(Boolean).join(" · "),
        date: m.memory_date,
        photo: m.photos[0] ?? null,
        createdBy: m.created_by,
        to: "/us",
      });

    for (const t of timeline.data ?? [])
      hits.push({
        id: `moment-${t.id}`,
        kind: "moment",
        title: t.title,
        detail: [t.description, t.location, t.notes].filter(Boolean).join(" · "),
        date: t.event_date,
        photo: t.photos[0] ?? null,
        createdBy: t.created_by,
        to: "/timeline",
      });

    for (const p of places.data ?? [])
      hits.push({
        id: `place-${p.id}`,
        kind: "place",
        title: p.name,
        detail: [p.location_label, p.description, p.notes].filter(Boolean).join(" · "),
        date: p.visited_date,
        photo: p.photos[0] ?? null,
        createdBy: p.created_by,
        to: "/places",
      });

    for (const l of letters.data ?? [])
      hits.push({
        id: `letter-${l.id}`,
        kind: "letter",
        title: l.title,
        detail: [l.prompt, `for ${personLabel(l.recipient)}`].filter(Boolean).join(" · "),
        date: l.created_at,
        photo: l.photos[0] ?? null,
        createdBy: l.created_by,
        to: "/letters",
      });

    for (const p of plans.data ?? [])
      hits.push({
        id: `plan-${p.id}`,
        kind: "plan",
        title: p.title,
        detail: [p.notes, p.done ? "done" : p.kind].filter(Boolean).join(" · "),
        date: p.target_date,
        photo: p.photos[0] ?? null,
        createdBy: p.created_by,
        to: "/future",
      });

    for (const s of songs.data ?? [])
      hits.push({
        id: `song-${s.id}`,
        kind: "song",
        title: s.title ?? "A song",
        detail: [s.artist, s.note, s.is_our_song ? "our song" : null].filter(Boolean).join(" · "),
        date: s.created_at,
        photo: null,
        createdBy: s.created_by,
        to: "/music",
      });

    for (const s of sites.data ?? [])
      hits.push({
        id: `site-${s.id}`,
        kind: "site",
        title: s.name,
        detail: [s.occasion, s.description].filter(Boolean).join(" · "),
        date: s.made_on,
        photo: s.thumbnail,
        createdBy: s.created_by,
        to: "/archive",
      });

    return hits;
  }, [memories.data, timeline.data, places.data, letters.data, plans.data, songs.data, sites.data]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = everything.filter((hit) => {
      if (kinds.length > 0 && !kinds.includes(hit.kind)) return false;
      if (photosOnly && !hit.photo) return false;
      if (person !== "all" && authorPerson(hit.createdBy) !== person) return false;
      if (q.length === 0) return true;
      return `${hit.title} ${hit.detail} ${KIND_LABEL[hit.kind]}`.toLowerCase().includes(q);
    });
    list = [...list].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
    if (shuffleSeed > 0) {
      list = [...list].sort(
        (a, b) => ((a.id.length * shuffleSeed) % 97) - ((b.id.length * shuffleSeed) % 97),
      );
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [everything, query, kinds, person, photosOnly, shuffleSeed]);

  const onThisDay = everything.filter((hit) => isSameDayOfYear(hit.date));
  const loading = memories.isPending || timeline.isPending || places.isPending || letters.isPending;

  function toggleKind(kind: Kind) {
    setKinds((prev) => (prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind]));
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Everything, at once"
        title={
          <>
            Look for <span className="italic text-brand-deep">anything of ours</span>
          </>
        }
        blurb="One search across memories, moments, places, letters, plans, songs and the old sites."
      />

      <Reveal className="glass rounded-3xl p-5">
        <div className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-3 hairline">
          <Search className="size-4 shrink-0 text-brand" />
          <TextInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="A word, a place, a name, a feeling…"
            className="border-0 bg-transparent px-0 py-0 focus:border-0"
            maxLength={120}
          />
          {query ? (
            <button
              onClick={() => setQuery("")}
              className="cursor-pointer text-xs text-mute hover:text-ink"
            >
              Clear
            </button>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {KINDS.map((kind) => {
            const on = kinds.includes(kind);
            return (
              <button
                key={kind}
                onClick={() => toggleKind(kind)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs transition ${
                  on ? "bg-brand text-white" : "bg-white/65 text-mute hairline hover:text-ink"
                }`}
              >
                {KIND_LABEL[kind]}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(["all", "partner_a", "partner_b"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPerson(p)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs transition ${
                person === p ? "bg-ink text-white" : "bg-white/65 text-mute hairline hover:text-ink"
              }`}
            >
              {p === "all" ? "Both of us" : personLabel(p)} added
            </button>
          ))}
          <button
            onClick={() => setPhotosOnly((v) => !v)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs transition ${
              photosOnly ? "bg-ink text-white" : "bg-white/65 text-mute hairline hover:text-ink"
            }`}
          >
            With a photo
          </button>
          <SoftButton onClick={() => setShuffleSeed((s) => s + 1)}>
            <Shuffle className="size-3.5" /> Surprise me
          </SoftButton>
        </div>
      </Reveal>

      {onThisDay.length > 0 && query.trim().length === 0 ? (
        <Reveal className="glass rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand" />
            <p className="text-[11px] uppercase tracking-[0.2em] text-brand">On this day</p>
          </div>
          <div className="mt-4 flex gap-4 overflow-x-auto pb-1">
            {onThisDay.map((hit) => (
              <Link
                key={hit.id}
                to={hit.to}
                className="flex min-w-[230px] items-center gap-3 rounded-2xl px-1 py-1 transition hover:bg-white/50"
              >
                <Photo path={hit.photo} alt={hit.title} className="size-16 shrink-0 rounded-2xl" />
                <div>
                  <p className="font-display text-xl leading-tight">{hit.title}</p>
                  <p className="text-xs text-mute">
                    {KIND_LABEL[hit.kind]} · {shortDate(hit.date)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </Reveal>
      ) : null}

      {loading ? (
        <div className="glass h-40 animate-pulse rounded-3xl" />
      ) : results.length === 0 ? (
        <EmptyState
          title="Nothing matches that"
          hint="Try a shorter word, or turn some of the filters off."
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-mute">
            {results.length} {results.length === 1 ? "thing" : "things"} found
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.slice(0, 60).map((hit, index) => (
              <Reveal key={hit.id} delay={Math.min(index, 12) * 35} as="article">
                <Link
                  to={hit.to}
                  className="glass flex h-full gap-4 rounded-3xl p-4 transition-transform hover:-translate-y-0.5"
                >
                  {hit.photo ? (
                    <Photo
                      path={hit.photo}
                      alt={hit.title}
                      className="size-20 shrink-0 rounded-2xl"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <Chip>{KIND_LABEL[hit.kind]}</Chip>
                    <p className="mt-2 font-display text-2xl leading-tight">{hit.title}</p>
                    {hit.detail ? (
                      <p className="mt-1 line-clamp-2 text-sm text-mute">{hit.detail}</p>
                    ) : null}
                    {hit.date ? (
                      <p className="mt-2 text-xs text-brand">{shortDate(hit.date)}</p>
                    ) : null}
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

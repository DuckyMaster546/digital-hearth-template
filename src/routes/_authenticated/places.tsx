import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { pageTitle } from "@/config/hearth";
import { lazy, Suspense, useState } from "react";
import { MapPin, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import {
  ByLine,
  Chip,
  EmptyState,
  PageHeading,
  PrimaryButton,
  Reveal,
  SoftButton,
} from "@/components/bits";
import {
  Field,
  FormActions,
  Modal,
  PhotoPicker,
  Select,
  TextArea,
  TextInput,
} from "@/components/forms";
import { Photo } from "@/lib/photos";
import { useAuthorNames, useMe } from "@/lib/session";
import { usePlaces, type Place } from "@/lib/db";
import { useDeleteRow, useSaveRow } from "@/lib/mutations";
import { prettyDate } from "@/lib/stats";
import { searchPlace, type GeoHit } from "@/lib/geocode";

const PlaceMap = lazy(() => import("@/components/PlaceMap"));

export const Route = createFileRoute("/_authenticated/places")({
  head: () => ({
    meta: [
      { title: pageTitle("Places") },
      { name: "description", content: "Places we've been and places we're going." },
      { property: "og:title", content: pageTitle("Places") },
      { property: "og:description", content: "Places we've been and places we're going." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PlacesPage,
});

type Draft = {
  id?: string;
  name: string;
  kind: string;
  location_label: string;
  description: string;
  notes: string;
  visited_date: string;
  potential_date: string;
  status: string;
  lat: string;
  lng: string;
  photos: string[];
};

const blank = (): Draft => ({
  name: "",
  kind: "visited",
  location_label: "",
  description: "",
  notes: "",
  visited_date: "",
  potential_date: "",
  status: "",
  lat: "",
  lng: "",
  photos: [],
});

const KINDS = [
  { value: "visited", label: "Been there" },
  { value: "wishlist", label: "Want to go" },
  { value: "dream", label: "Dream trip" },
];

function PlacesPage() {
  const { data: me } = useMe();
  const authorName = useAuthorNames();
  const { data: places, isPending } = usePlaces();
  const save = useSaveRow("places");
  const remove = useDeleteRow("places");

  const [draft, setDraft] = useState<Draft | null>(null);
  const [kind, setKind] = useState<"all" | string>("all");

  const list = (places ?? []).filter((p) => (kind === "all" ? true : p.kind === kind));
  const pinned = (places ?? []).filter((p) => p.lat != null && p.lng != null);

  function edit(place: Place) {
    setDraft({
      id: place.id,
      name: place.name,
      kind: place.kind,
      location_label: place.location_label ?? "",
      description: place.description ?? "",
      notes: place.notes ?? "",
      visited_date: place.visited_date?.slice(0, 10) ?? "",
      potential_date: place.potential_date?.slice(0, 10) ?? "",
      status: place.status ?? "",
      lat: place.lat?.toString() ?? "",
      lng: place.lng?.toString() ?? "",
      photos: place.photos,
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (draft.name.trim().length === 0) {
      toast.error("This place needs a name");
      return;
    }
    await save.mutateAsync({
      id: draft.id ?? null,
      values: {
        name: draft.name.trim(),
        kind: draft.kind,
        location_label: draft.location_label.trim() || null,
        description: draft.description.trim() || null,
        notes: draft.notes.trim() || null,
        visited_date: draft.visited_date || null,
        potential_date: draft.potential_date || null,
        status: draft.status.trim() || null,
        lat: draft.lat ? Number(draft.lat) : null,
        lng: draft.lng ? Number(draft.lng) : null,
        photos: draft.photos,
        ...(draft.id ? { updated_by: me?.userId } : {}),
      },
    });
    toast.success(draft.id ? "Updated" : "Added to our map");
    setDraft(null);
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Our map"
        title={
          <>
            Places we've been,{" "}
            <span className="italic text-brand-deep">and places we're going</span>
          </>
        }
        blurb="Pins for the two of us: cafés, cities, that one bench, and the trips still waiting."
        action={
          <PrimaryButton onClick={() => setDraft(blank())}>
            <Plus className="size-4" /> Add a place
          </PrimaryButton>
        }
      />

      <Reveal className="glass overflow-hidden rounded-3xl p-5">
        <ClientOnly
          fallback={<div className="h-[320px] w-full rounded-2xl bg-frost-2" aria-hidden="true" />}
        >
          <Suspense
            fallback={
              <div className="h-[320px] w-full rounded-2xl bg-frost-2" aria-hidden="true" />
            }
          >
            <PlaceMap
              pins={pinned.map((p) => ({
                id: p.id,
                name: p.name,
                kind: p.kind,
                lat: Number(p.lat),
                lng: Number(p.lng),
              }))}
              onSelect={(id) => {
                const place = (places ?? []).find((p) => p.id === id);
                if (place) edit(place);
              }}
            />
          </Suspense>
        </ClientOnly>
        <p className="mt-3 text-xs text-mute">
          {pinned.length === 0
            ? "Add a place and search for it by name — it lands on the map."
            : "Tap a pin to open that place."}
        </p>
      </Reveal>

      <div className="flex flex-wrap gap-2">
        {[{ value: "all", label: "All places" }, ...KINDS].map((k) => (
          <button
            key={k.value}
            onClick={() => setKind(k.value)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs transition-colors ${
              kind === k.value ? "bg-brand-deep text-frost" : "bg-white/70 text-mute hairline"
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="glass h-40 animate-pulse rounded-3xl" />
      ) : list.length === 0 ? (
        <EmptyState
          title="No pins yet"
          hint="Start with somewhere we've already been — then add the places still on the list."
          action={<PrimaryButton onClick={() => setDraft(blank())}>Add a place</PrimaryButton>}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((place, index) => (
            <Reveal
              key={place.id}
              delay={index * 40}
              as="article"
              className="glass overflow-hidden rounded-3xl"
            >
              <Photo
                path={place.photos[0] ?? null}
                alt={place.name}
                className="aspect-[4/3] w-full"
                fallback={place.kind === "visited" ? "No photo yet" : "Not yet"}
              />
              <div className="p-5">
                <Chip tone={place.kind === "visited" ? "brand" : "warm"}>
                  {KINDS.find((k) => k.value === place.kind)?.label ?? place.kind}
                </Chip>
                <h3 className="mt-2.5 font-display text-2xl leading-tight">{place.name}</h3>
                {place.location_label ? (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-mute">
                    <MapPin className="size-3" /> {place.location_label}
                  </p>
                ) : null}
                {place.description ? (
                  <p className="mt-2 line-clamp-3 text-sm text-mute">{place.description}</p>
                ) : null}
                {place.visited_date ? (
                  <p className="mt-2 text-xs text-brand">
                    Visited {prettyDate(place.visited_date)}
                  </p>
                ) : place.potential_date ? (
                  <p className="mt-2 text-xs text-brand">
                    Hoping for {prettyDate(place.potential_date)}
                  </p>
                ) : null}
                <div className="mt-4 flex items-center justify-between">
                  <ByLine name={authorName(place.created_by)} />
                  <button
                    onClick={() => edit(place)}
                    className="cursor-pointer text-xs text-brand-deep"
                  >
                    Edit
                  </button>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit this place" : "Add a place"}
      >
        {draft ? (
          <form onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" className="sm:col-span-2">
                <TextInput
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  maxLength={140}
                  placeholder="That café near the station"
                />
              </Field>
              <Field label="Kind">
                <Select
                  value={draft.kind}
                  onChange={(e) => setDraft({ ...draft, kind: e.target.value })}
                >
                  {KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="City / area">
                <TextInput
                  value={draft.location_label}
                  onChange={(e) => setDraft({ ...draft, location_label: e.target.value })}
                  maxLength={120}
                />
              </Field>
              <Field label="Why it matters" className="sm:col-span-2">
                <TextArea
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  maxLength={2000}
                />
              </Field>
              {draft.kind === "visited" ? (
                <Field label="Visited on">
                  <TextInput
                    type="date"
                    value={draft.visited_date}
                    onChange={(e) => setDraft({ ...draft, visited_date: e.target.value })}
                  />
                </Field>
              ) : (
                <Field label="Hoping for">
                  <TextInput
                    type="date"
                    value={draft.potential_date}
                    onChange={(e) => setDraft({ ...draft, potential_date: e.target.value })}
                  />
                </Field>
              )}
              <Field label="Note to each other">
                <TextInput
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  maxLength={200}
                />
              </Field>
              <div className="sm:col-span-2">
                <PlaceSearch
                  onPick={(hit) =>
                    setDraft({
                      ...draft,
                      lat: hit.lat.toFixed(6),
                      lng: hit.lng.toFixed(6),
                      location_label: draft.location_label || hit.label,
                    })
                  }
                />
              </div>
              <Field label="Latitude" hint="Optional — puts a pin on the map">
                <TextInput
                  value={draft.lat}
                  onChange={(e) => setDraft({ ...draft, lat: e.target.value })}
                  placeholder="28.61"
                />
              </Field>
              <Field label="Longitude" hint="Optional">
                <TextInput
                  value={draft.lng}
                  onChange={(e) => setDraft({ ...draft, lng: e.target.value })}
                  placeholder="77.21"
                />
              </Field>
              <div className="sm:col-span-2">
                <PhotoPicker
                  value={draft.photos}
                  onChange={(photos) => setDraft({ ...draft, photos })}
                />
              </div>
            </div>
            <FormActions
              onCancel={() => setDraft(null)}
              saving={save.isPending}
              onDelete={
                draft.id
                  ? () => {
                      void remove.mutateAsync(draft.id as string).then(() => {
                        toast.success("Removed");
                        setDraft(null);
                      });
                    }
                  : undefined
              }
            />
          </form>
        ) : null}
      </Modal>
    </div>
  );
}

/** Type a place name, get real coordinates from OpenStreetMap. */
function PlaceSearch({ onPick }: { onPick: (hit: GeoHit) => void }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<GeoHit[]>([]);
  const [busy, setBusy] = useState(false);

  async function run() {
    if (query.trim().length < 3) {
      toast.error("Type a bit more to search");
      return;
    }
    setBusy(true);
    try {
      const found = await searchPlace(query);
      setHits(found);
      if (found.length === 0) toast.error("Nothing found by that name");
    } catch {
      toast.error("Couldn't search right now");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Field label="Find it on the map" hint="Search by name and we'll fill in the coordinates">
        <div className="flex gap-2">
          <TextInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void run();
              }
            }}
            placeholder="Connaught Place, Delhi"
          />
          <SoftButton type="button" onClick={() => void run()} disabled={busy}>
            <Search className="size-4" /> Search
          </SoftButton>
        </div>
      </Field>
      {hits.length > 0 ? (
        <ul className="mt-2 divide-y divide-line/70 overflow-hidden rounded-2xl bg-white/60 hairline">
          {hits.map((hit) => (
            <li key={`${hit.lat},${hit.lng}`}>
              <button
                type="button"
                onClick={() => {
                  onPick(hit);
                  setHits([]);
                  toast.success("Location set");
                }}
                className="block w-full cursor-pointer px-3 py-2 text-left text-xs text-mute hover:bg-frost-2"
              >
                {hit.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

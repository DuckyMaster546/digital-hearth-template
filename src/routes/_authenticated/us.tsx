import { createFileRoute } from "@tanstack/react-router";
import { pageTitle } from "@/config/hearth";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarHeart, Plus, Star, X } from "lucide-react";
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
  Toggle,
} from "@/components/forms";
import { Photo, usePhotoUrl } from "@/lib/photos";
import { useAuthorNames, useMe } from "@/lib/session";
import {
  useAllPhotos,
  useEvents,
  useMemories,
  usePlaces,
  useSettings,
  saveSetting,
  type CoupleEvent,
  type Memory,
} from "@/lib/db";
import { useDeleteRow, useSaveRow } from "@/lib/mutations";
import { daysTogether, nextAnniversary, prettyDate, startDateFrom } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/us")({
  head: () => ({
    meta: [
      { title: pageTitle("Us") },
      { name: "description", content: "Memories, photos and dates that belong to us." },
      { property: "og:title", content: pageTitle("Us") },
      { property: "og:description", content: "Memories, photos and dates that belong to us." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: UsPage,
});

type MemoryDraft = {
  id?: string;
  title: string;
  description: string;
  memory_date: string;
  location: string;
  place_id: string;
  is_featured: boolean;
  photos: string[];
};

type EventDraft = {
  id?: string;
  title: string;
  description: string;
  event_date: string;
  event_time: string;
  location: string;
  is_recurring: boolean;
};

function UsPage() {
  const { data: me } = useMe();
  const authorName = useAuthorNames();
  const queryClient = useQueryClient();
  const memories = useMemories();
  const events = useEvents();
  const { data: places } = usePlaces();
  const { data: settings } = useSettings();
  const { photos } = useAllPhotos();

  const saveMemory = useSaveRow("memories");
  const removeMemory = useDeleteRow("memories");
  const saveEvent = useSaveRow("events");
  const removeEvent = useDeleteRow("events");

  const [memoryDraft, setMemoryDraft] = useState<MemoryDraft | null>(null);
  const [eventDraft, setEventDraft] = useState<EventDraft | null>(null);
  const [lightbox, setLightbox] = useState<{ path: string; caption: string } | null>(null);
  const [tab, setTab] = useState<"memories" | "wall" | "dates">("memories");
  const [startEdit, setStartEdit] = useState<string | null>(null);

  const start = startDateFrom(settings);
  const anniversary = nextAnniversary(start);

  function editMemory(memory: Memory) {
    setMemoryDraft({
      id: memory.id,
      title: memory.title,
      description: memory.description ?? "",
      memory_date: memory.memory_date?.slice(0, 10) ?? "",
      location: memory.location ?? "",
      place_id: memory.place_id ?? "",
      is_featured: memory.is_featured,
      photos: memory.photos,
    });
  }

  function editEvent(event: CoupleEvent) {
    setEventDraft({
      id: event.id,
      title: event.title,
      description: event.description ?? "",
      event_date: event.event_date.slice(0, 10),
      event_time: event.event_time?.slice(0, 5) ?? "",
      location: event.location ?? "",
      is_recurring: event.is_recurring,
    });
  }

  async function submitMemory(e: React.FormEvent) {
    e.preventDefault();
    if (!memoryDraft) return;
    if (memoryDraft.title.trim().length === 0) {
      toast.error("Give this memory a name");
      return;
    }
    await saveMemory.mutateAsync({
      id: memoryDraft.id ?? null,
      values: {
        title: memoryDraft.title.trim(),
        description: memoryDraft.description.trim() || null,
        memory_date: memoryDraft.memory_date || null,
        location: memoryDraft.location.trim() || null,
        place_id: memoryDraft.place_id || null,
        is_featured: memoryDraft.is_featured,
        photos: memoryDraft.photos,
        ...(memoryDraft.id ? { updated_by: me?.userId } : {}),
      },
    });
    toast.success(memoryDraft.id ? "Updated" : "Memory saved");
    setMemoryDraft(null);
  }

  async function submitEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!eventDraft) return;
    if (eventDraft.title.trim().length === 0) {
      toast.error("This date needs a name");
      return;
    }
    await saveEvent.mutateAsync({
      id: eventDraft.id ?? null,
      values: {
        title: eventDraft.title.trim(),
        description: eventDraft.description.trim() || null,
        event_date: eventDraft.event_date,
        event_time: eventDraft.event_time || null,
        location: eventDraft.location.trim() || null,
        is_recurring: eventDraft.is_recurring,
        ...(eventDraft.id ? { updated_by: me?.userId } : {}),
      },
    });
    toast.success("Saved");
    setEventDraft(null);
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Us"
        title={
          <>
            Everything that's <span className="italic text-brand-deep">just ours</span>
          </>
        }
        blurb="Memories with their photos, the whole photo wall, and the dates we don't want to forget."
      />

      <Reveal className="glass grid gap-4 rounded-3xl p-6 sm:grid-cols-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-mute">Together since</p>
          {startEdit === null ? (
            <button
              onClick={() => setStartEdit(start)}
              className="mt-1 block cursor-pointer text-left font-display text-2xl leading-tight text-brand-deep"
            >
              {prettyDate(start)}
            </button>
          ) : (
            <div className="mt-1.5 flex gap-2">
              <TextInput
                type="date"
                value={startEdit}
                onChange={(e) => setStartEdit(e.target.value)}
              />
              <SoftButton
                onClick={async () => {
                  await saveSetting("relationship_start", startEdit);
                  await queryClient.invalidateQueries({ queryKey: ["settings"] });
                  setStartEdit(null);
                  toast.success("Updated");
                }}
              >
                Save
              </SoftButton>
            </div>
          )}
          <p className="mt-1 text-xs text-mute">
            {daysTogether(start)} {daysTogether(start) === 1 ? "day" : "days"} and counting
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-mute">Next anniversary</p>
          <p className="mt-1 font-display text-2xl leading-tight">
            {prettyDate(anniversary.date.toISOString())}
          </p>
          <p className="mt-1 text-xs text-mute">
            {anniversary.daysUntil === 0
              ? "Today 🤍"
              : `in ${anniversary.daysUntil} ${anniversary.daysUntil === 1 ? "day" : "days"}`}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-mute">In here</p>
          <p className="mt-1 font-display text-2xl leading-tight">
            {memories.data?.length ?? 0} memories · {photos.length} photos
          </p>
          <p className="mt-1 text-xs text-mute">Added by both of us</p>
        </div>
      </Reveal>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["memories", "wall", "dates"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs capitalize transition-colors ${
                tab === t ? "bg-brand-deep text-frost" : "bg-white/70 text-mute hairline"
              }`}
            >
              {t === "wall" ? "Photo wall" : t === "dates" ? "Our dates" : "Memories"}
            </button>
          ))}
        </div>
        {tab === "dates" ? (
          <PrimaryButton
            onClick={() =>
              setEventDraft({
                title: "",
                description: "",
                event_date: new Date().toISOString().slice(0, 10),
                event_time: "",
                location: "",
                is_recurring: false,
              })
            }
          >
            <Plus className="size-4" /> Add a date
          </PrimaryButton>
        ) : (
          <PrimaryButton
            onClick={() =>
              setMemoryDraft({
                title: "",
                description: "",
                memory_date: new Date().toISOString().slice(0, 10),
                location: "",
                place_id: "",
                is_featured: false,
                photos: [],
              })
            }
          >
            <Plus className="size-4" /> Add a memory
          </PrimaryButton>
        )}
      </div>

      {tab === "memories" ? (
        (memories.data ?? []).length === 0 ? (
          <EmptyState
            title="No memories saved yet"
            hint="A photo and a sentence is enough. This wall fills up faster than you'd think."
          />
        ) : (
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5">
            {(memories.data ?? []).map((memory, index) => (
              <Reveal
                key={memory.id}
                delay={index * 30}
                as="article"
                className="glass break-inside-avoid overflow-hidden rounded-3xl"
              >
                {memory.photos[0] ? (
                  <button
                    onClick={() =>
                      setLightbox({ path: memory.photos[0] as string, caption: memory.title })
                    }
                    className="block w-full cursor-pointer"
                  >
                    <Photo
                      path={memory.photos[0]}
                      alt={memory.title}
                      className="aspect-[4/3] w-full"
                    />
                  </button>
                ) : null}
                <div className="p-5">
                  {memory.is_featured ? (
                    <Chip tone="warm">
                      <Star className="size-3" /> Pinned
                    </Chip>
                  ) : null}
                  <h3 className="mt-2 font-display text-2xl leading-tight">{memory.title}</h3>
                  {memory.description ? (
                    <p className="mt-2 text-sm text-mute">{memory.description}</p>
                  ) : null}
                  <p className="mt-2 text-xs text-brand">
                    {prettyDate(memory.memory_date)}
                    {memory.location ? ` · ${memory.location}` : ""}
                  </p>
                  {memory.photos.length > 1 ? (
                    <div className="mt-3 flex gap-1.5">
                      {memory.photos.slice(1, 5).map((p) => (
                        <button
                          key={p}
                          onClick={() => setLightbox({ path: p, caption: memory.title })}
                          className="cursor-pointer"
                        >
                          <Photo path={p} alt="" className="size-12 rounded-lg hairline" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <div className="mt-4 flex items-center justify-between">
                    <ByLine name={authorName(memory.created_by)} />
                    <button
                      onClick={() => editMemory(memory)}
                      className="cursor-pointer text-xs text-brand-deep"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )
      ) : null}

      {tab === "wall" ? (
        photos.length === 0 ? (
          <EmptyState
            title="The wall is empty"
            hint="Every photo you add anywhere shows up here."
          />
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {photos.map((photo, index) => (
              <Reveal key={photo.path} delay={Math.min(index, 12) * 25}>
                <button onClick={() => setLightbox(photo)} className="block w-full cursor-pointer">
                  <Photo
                    path={photo.path}
                    alt={photo.caption}
                    className="aspect-square w-full rounded-2xl hairline transition-transform hover:scale-[1.02]"
                  />
                </button>
              </Reveal>
            ))}
          </div>
        )
      ) : null}

      {tab === "dates" ? (
        (events.data ?? []).length === 0 ? (
          <EmptyState
            title="No dates saved"
            hint="Birthdays, monthly anniversaries, the day of that trip."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(events.data ?? []).map((event, index) => (
              <Reveal
                key={event.id}
                delay={index * 40}
                as="article"
                className="glass rounded-3xl p-5"
              >
                <Chip tone={event.is_recurring ? "warm" : "plain"}>
                  <CalendarHeart className="size-3" />
                  {event.is_recurring ? "Every year" : "One time"}
                </Chip>
                <h3 className="mt-2.5 font-display text-2xl leading-tight">{event.title}</h3>
                <p className="mt-1 text-xs text-brand">
                  {prettyDate(event.event_date)}
                  {event.event_time ? ` · ${event.event_time.slice(0, 5)}` : ""}
                </p>
                {event.description ? (
                  <p className="mt-2 text-sm text-mute">{event.description}</p>
                ) : null}
                <div className="mt-4 flex items-center justify-between">
                  <ByLine name={authorName(event.created_by)} />
                  <button
                    onClick={() => editEvent(event)}
                    className="cursor-pointer text-xs text-brand-deep"
                  >
                    Edit
                  </button>
                </div>
              </Reveal>
            ))}
          </div>
        )
      ) : null}

      {lightbox ? <Lightbox photo={lightbox} onClose={() => setLightbox(null)} /> : null}

      <Modal
        open={!!memoryDraft}
        onClose={() => setMemoryDraft(null)}
        title={memoryDraft?.id ? "Edit memory" : "Add a memory"}
      >
        {memoryDraft ? (
          <form onSubmit={submitMemory}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" className="sm:col-span-2">
                <TextInput
                  value={memoryDraft.title}
                  onChange={(e) => setMemoryDraft({ ...memoryDraft, title: e.target.value })}
                  maxLength={140}
                />
              </Field>
              <Field label="Date">
                <TextInput
                  type="date"
                  value={memoryDraft.memory_date}
                  onChange={(e) => setMemoryDraft({ ...memoryDraft, memory_date: e.target.value })}
                />
              </Field>
              <Field label="Where">
                <TextInput
                  value={memoryDraft.location}
                  onChange={(e) => setMemoryDraft({ ...memoryDraft, location: e.target.value })}
                  maxLength={120}
                />
              </Field>
              <Field label="What made it good" className="sm:col-span-2">
                <TextArea
                  value={memoryDraft.description}
                  onChange={(e) => setMemoryDraft({ ...memoryDraft, description: e.target.value })}
                  maxLength={2000}
                />
              </Field>
              <Field label="Linked place">
                <Select
                  value={memoryDraft.place_id}
                  onChange={(e) => setMemoryDraft({ ...memoryDraft, place_id: e.target.value })}
                >
                  <option value="">Not linked</option>
                  {(places ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="flex items-end">
                <Toggle
                  checked={memoryDraft.is_featured}
                  onChange={(v) => setMemoryDraft({ ...memoryDraft, is_featured: v })}
                  label="Pin to the home page"
                />
              </div>
              <div className="sm:col-span-2">
                <PhotoPicker
                  value={memoryDraft.photos}
                  onChange={(p) => setMemoryDraft({ ...memoryDraft, photos: p })}
                />
              </div>
            </div>
            <FormActions
              onCancel={() => setMemoryDraft(null)}
              saving={saveMemory.isPending}
              onDelete={
                memoryDraft.id
                  ? () => {
                      void removeMemory.mutateAsync(memoryDraft.id as string).then(() => {
                        toast.success("Removed");
                        setMemoryDraft(null);
                      });
                    }
                  : undefined
              }
            />
          </form>
        ) : null}
      </Modal>

      <Modal
        open={!!eventDraft}
        onClose={() => setEventDraft(null)}
        title={eventDraft?.id ? "Edit date" : "Add a date"}
      >
        {eventDraft ? (
          <form onSubmit={submitEvent}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="What is it" className="sm:col-span-2">
                <TextInput
                  value={eventDraft.title}
                  onChange={(e) => setEventDraft({ ...eventDraft, title: e.target.value })}
                  maxLength={140}
                />
              </Field>
              <Field label="Date">
                <TextInput
                  type="date"
                  value={eventDraft.event_date}
                  onChange={(e) => setEventDraft({ ...eventDraft, event_date: e.target.value })}
                />
              </Field>
              <Field label="Time" hint="Optional">
                <TextInput
                  type="time"
                  value={eventDraft.event_time}
                  onChange={(e) => setEventDraft({ ...eventDraft, event_time: e.target.value })}
                />
              </Field>
              <Field label="Where">
                <TextInput
                  value={eventDraft.location}
                  onChange={(e) => setEventDraft({ ...eventDraft, location: e.target.value })}
                  maxLength={120}
                />
              </Field>
              <div className="flex items-end">
                <Toggle
                  checked={eventDraft.is_recurring}
                  onChange={(v) => setEventDraft({ ...eventDraft, is_recurring: v })}
                  label="Happens every year"
                />
              </div>
              <Field label="Notes" className="sm:col-span-2">
                <TextArea
                  value={eventDraft.description}
                  onChange={(e) => setEventDraft({ ...eventDraft, description: e.target.value })}
                  maxLength={1000}
                />
              </Field>
            </div>
            <FormActions
              onCancel={() => setEventDraft(null)}
              saving={saveEvent.isPending}
              onDelete={
                eventDraft.id
                  ? () => {
                      void removeEvent.mutateAsync(eventDraft.id as string).then(() => {
                        toast.success("Removed");
                        setEventDraft(null);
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

function Lightbox({
  photo,
  onClose,
}: {
  photo: { path: string; caption: string };
  onClose: () => void;
}) {
  const { data: url } = usePhotoUrl(photo.path);
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 grid cursor-zoom-out place-items-center bg-ink/70 p-6 backdrop-blur-sm"
    >
      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute right-5 top-5 grid size-9 cursor-pointer place-items-center rounded-full bg-white/85 text-ink"
      >
        <X className="size-4" />
      </button>
      <figure className="animate-fade-up max-h-full">
        {url ? (
          <img src={url} alt={photo.caption} className="max-h-[78vh] rounded-2xl object-contain" />
        ) : null}
        <figcaption className="mt-3 text-center font-display text-xl text-frost">
          {photo.caption}
        </figcaption>
      </figure>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { hearth, pageTitle } from "@/config/hearth";
import { useState } from "react";
import { Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, PageHeading, PrimaryButton, Reveal, ByLine, Chip } from "@/components/bits";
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
import { Photo } from "@/lib/photos";
import { useAuthorNames, useMe } from "@/lib/session";
import { usePlaces, useTimeline, type TimelineEvent } from "@/lib/db";
import { useDeleteRow, useSaveRow } from "@/lib/mutations";
import { prettyDate } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/timeline")({
  head: () => ({
    meta: [
      { title: pageTitle("Timeline") },
      { name: "description", content: hearth.description },
      { property: "og:title", content: pageTitle("Timeline") },
      { property: "og:description", content: hearth.description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TimelinePage,
});

type Draft = {
  id?: string;
  title: string;
  event_date: string;
  description: string;
  notes: string;
  location: string;
  place_id: string;
  is_milestone: boolean;
  photos: string[];
};

const blank = (): Draft => ({
  title: "",
  event_date: new Date().toISOString().slice(0, 10),
  description: "",
  notes: "",
  location: "",
  place_id: "",
  is_milestone: false,
  photos: [],
});

function TimelinePage() {
  const { data: me } = useMe();
  const authorName = useAuthorNames();
  const { data: events, isPending } = useTimeline();
  const { data: places } = usePlaces();
  const save = useSaveRow("timeline_events");
  const remove = useDeleteRow("timeline_events");

  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<"all" | "milestones">("all");

  const list = (events ?? [])
    .filter((e) => (filter === "all" ? true : e.is_milestone))
    .slice()
    .reverse();

  function edit(event: TimelineEvent) {
    setDraft({
      id: event.id,
      title: event.title,
      event_date: event.event_date.slice(0, 10),
      description: event.description ?? "",
      notes: event.notes ?? "",
      location: event.location ?? "",
      place_id: event.place_id ?? "",
      is_milestone: event.is_milestone,
      photos: event.photos,
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (draft.title.trim().length === 0) {
      toast.error("Give this moment a name");
      return;
    }
    await save.mutateAsync({
      id: draft.id,
      values: {
        title: draft.title.trim(),
        event_date: draft.event_date,
        description: draft.description.trim() || null,
        notes: draft.notes.trim() || null,
        location: draft.location.trim() || null,
        place_id: draft.place_id || null,
        is_milestone: draft.is_milestone,
        photos: draft.photos,
        ...(draft.id ? { updated_by: me?.userId } : {}),
      },
    });
    toast.success(draft.id ? "Updated" : "Added to the timeline");
    setDraft(null);
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="The story"
        title={
          <>
            Our timeline, <span className="italic text-brand-deep">moment by moment</span>
          </>
        }
        blurb="Everything in order — the big milestones and the tiny ordinary days that turned out to matter."
        action={
          <PrimaryButton onClick={() => setDraft(blank())}>
            <Plus className="size-4" /> Add a moment
          </PrimaryButton>
        }
      />

      <div className="flex gap-2">
        {(["all", "milestones"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs capitalize transition-colors ${
              filter === f ? "bg-brand-deep text-frost" : "bg-white/70 text-mute hairline"
            }`}
          >
            {f === "all" ? "Everything" : "Milestones only"}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="glass h-40 animate-pulse rounded-3xl" />
      ) : list.length === 0 ? (
        <EmptyState
          title="The first page is still blank"
          hint="Add the day you met, the first call, the first everything — the timeline builds itself from there."
          action={
            <PrimaryButton onClick={() => setDraft(blank())}>Add the first moment</PrimaryButton>
          }
        />
      ) : (
        <div className="relative pl-6 sm:pl-0">
          <span className="absolute left-[7px] top-2 h-[calc(100%-1rem)] w-px bg-line sm:left-1/2" />
          <div className="space-y-6">
            {list.map((event, index) => (
              <Reveal key={event.id} delay={index * 40} as="article" className="relative">
                <span
                  className={`absolute left-[-1.4rem] top-6 size-3 rounded-full outline-4 outline-frost sm:left-1/2 sm:-ml-1.5 ${
                    event.is_milestone ? "bg-accent" : "bg-brand"
                  }`}
                />
                <div
                  className={`sm:w-[calc(50%-2rem)] ${index % 2 === 0 ? "" : "sm:ml-[calc(50%+2rem)]"}`}
                >
                  <div className="glass overflow-hidden rounded-3xl">
                    {event.photos.length > 0 ? (
                      <div className="flex gap-1">
                        {event.photos.slice(0, 3).map((p) => (
                          <Photo
                            key={p}
                            path={p}
                            alt={event.title}
                            className="aspect-square flex-1"
                          />
                        ))}
                      </div>
                    ) : null}
                    <div className="p-5">
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-brand">{prettyDate(event.event_date)}</p>
                        {event.is_milestone ? (
                          <Chip tone="warm">
                            <Star className="size-3" /> Milestone
                          </Chip>
                        ) : null}
                      </div>
                      <h3 className="mt-1.5 font-display text-2xl leading-tight">{event.title}</h3>
                      {event.description ? (
                        <p className="mt-2 text-sm text-mute">{event.description}</p>
                      ) : null}
                      {event.notes ? (
                        <p className="mt-3 border-l-2 border-accent/60 pl-3 font-display text-lg italic leading-snug text-ink/80">
                          {event.notes}
                        </p>
                      ) : null}
                      <div className="mt-4 flex items-center justify-between">
                        <ByLine name={authorName(event.created_by)} />
                        <button
                          onClick={() => edit(event)}
                          className="cursor-pointer text-xs text-brand-deep"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit this moment" : "Add a moment"}
        subtitle="Anything that felt like something."
      >
        {draft ? (
          <form onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="What happened" className="sm:col-span-2">
                <TextInput
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  maxLength={140}
                  placeholder="The night we talked till 4am"
                />
              </Field>
              <Field label="Date">
                <TextInput
                  type="date"
                  value={draft.event_date}
                  onChange={(e) => setDraft({ ...draft, event_date: e.target.value })}
                />
              </Field>
              <Field label="Where">
                <TextInput
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  maxLength={120}
                />
              </Field>
              <Field label="The story" className="sm:col-span-2">
                <TextArea
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  maxLength={2000}
                />
              </Field>
              <Field label="A line to remember" className="sm:col-span-2">
                <TextInput
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  maxLength={200}
                  placeholder="Something one of us said"
                />
              </Field>
              <Field label="Linked place">
                <Select
                  value={draft.place_id}
                  onChange={(e) => setDraft({ ...draft, place_id: e.target.value })}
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
                  checked={draft.is_milestone}
                  onChange={(v) => setDraft({ ...draft, is_milestone: v })}
                  label="Mark as a milestone"
                />
              </div>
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
                  ? async () => {
                      await remove.mutateAsync(draft.id as string);
                      toast.success("Removed");
                      setDraft(null);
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

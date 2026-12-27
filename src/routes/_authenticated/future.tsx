import { createFileRoute } from "@tanstack/react-router";
import { hearth, pageTitle } from "@/config/hearth";
import { useState } from "react";
import { CalendarClock, Check, ListChecks, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  ByLine,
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
import { useAuthorNames } from "@/lib/session";
import { usePlaces, usePlans, type Plan } from "@/lib/db";
import { useDeleteRow, useSaveRow } from "@/lib/mutations";
import { prettyDate } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/future")({
  head: () => ({
    meta: [
      { title: pageTitle("Future") },
      { name: "description", content: hearth.description },
      { property: "og:title", content: pageTitle("Future") },
      { property: "og:description", content: hearth.description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FuturePage,
});

type Draft = {
  id?: string | undefined;
  title: string;
  notes: string;
  kind: "someday" | "planned";
  target_date: string;
  place_id: string;
  photos: string[];
  done: boolean;
};

const blank = (): Draft => ({
  title: "",
  notes: "",
  kind: "someday",
  target_date: "",
  place_id: "",
  photos: [],
  done: false,
});

/** Whole days from today until a date, or null when it's already past. */
export function daysUntil(date: string | null | undefined) {
  if (!date) return null;
  const target = new Date(`${date}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

function FuturePage() {
  const { data: plans, isPending } = usePlans();
  const { data: places } = usePlaces();
  const authorName = useAuthorNames();
  const save = useSaveRow("plans");
  const remove = useDeleteRow("plans");
  const [draft, setDraft] = useState<Draft | null>(null);

  const all = plans ?? [];
  const countdowns = all
    .filter((p) => !p.done && p.kind === "planned" && (daysUntil(p.target_date) ?? -1) >= 0)
    .slice(0, 4);
  const open = all.filter((p) => !p.done);
  const done = all.filter((p) => p.done);

  function edit(plan: Plan) {
    setDraft({
      id: plan.id,
      title: plan.title,
      notes: plan.notes ?? "",
      kind: plan.kind === "planned" ? "planned" : "someday",
      target_date: plan.target_date ?? "",
      place_id: plan.place_id ?? "",
      photos: plan.photos,
      done: plan.done,
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (!draft.title.trim()) {
      toast.error("Give it a name");
      return;
    }
    await save.mutateAsync({
      id: draft.id ?? null,
      values: {
        title: draft.title.trim(),
        notes: draft.notes.trim() || null,
        kind: draft.kind,
        target_date: draft.target_date || null,
        place_id: draft.place_id || null,
        photos: draft.photos,
        done: draft.done,
        done_at: draft.done ? new Date().toISOString() : null,
      },
    });
    toast.success(draft.id ? "Updated" : "Added to our list");
    setDraft(null);
  }

  async function toggleDone(plan: Plan) {
    await save.mutateAsync({
      id: plan.id,
      values: { done: !plan.done, done_at: plan.done ? null : new Date().toISOString() },
    });
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Still to come"
        title={
          <>
            Everything we <span className="italic text-brand-deep">still want to do</span>
          </>
        }
        blurb="A shared list. Some of it has a date and counts down; the rest is just someday."
        action={
          <PrimaryButton onClick={() => setDraft(blank())}>
            <Plus className="size-4" /> Add a plan
          </PrimaryButton>
        }
      />

      {countdowns.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {countdowns.map((plan) => {
            const days = daysUntil(plan.target_date) ?? 0;
            return (
              <Reveal key={plan.id} className="glass rounded-3xl p-5">
                <div className="flex items-center gap-2 text-brand">
                  <CalendarClock className="size-4" />
                  <p className="text-[11px] uppercase tracking-[0.2em]">Coming up</p>
                </div>
                <p className="mt-3 font-display text-4xl leading-none text-brand-deep">
                  {days === 0 ? "Today" : days}
                </p>
                <p className="mt-1 text-xs text-mute">
                  {days === 0 ? "it's happening" : days === 1 ? "day to go" : "days to go"}
                </p>
                <p className="mt-3 font-display text-xl leading-snug">{plan.title}</p>
                <p className="mt-1 text-xs text-mute">{prettyDate(plan.target_date)}</p>
              </Reveal>
            );
          })}
        </div>
      ) : null}

      <Reveal className="glass rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <ListChecks className="size-4 text-brand" />
          <p className="text-[11px] uppercase tracking-[0.2em] text-brand">Our list</p>
        </div>

        {isPending ? (
          <p className="mt-4 text-sm text-mute">Loading…</p>
        ) : open.length === 0 && done.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Nothing on the list yet"
              hint="Add the first thing you both want to do — a trip, a film, a tiny plan for Sunday."
            />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line/70">
            {[...open, ...done].map((plan) => {
              const days = daysUntil(plan.target_date);
              return (
                <li key={plan.id} className="flex items-start gap-3 py-3.5">
                  <button
                    onClick={() => void toggleDone(plan)}
                    aria-label={plan.done ? "Mark as not done" : "Mark as done"}
                    className={`mt-0.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full transition-colors ${
                      plan.done
                        ? "bg-brand-deep text-white"
                        : "hairline bg-white/60 text-transparent"
                    }`}
                  >
                    <Check className="size-3.5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      onClick={() => edit(plan)}
                      className="cursor-pointer text-left font-display text-xl leading-snug hover:text-brand-deep"
                    >
                      <span className={plan.done ? "line-through decoration-brand/40" : ""}>
                        {plan.title}
                      </span>
                    </button>
                    {plan.notes ? <p className="mt-1 text-sm text-mute">{plan.notes}</p> : null}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
                      <span className="capitalize">{plan.kind}</span>
                      {plan.target_date ? <span>{prettyDate(plan.target_date)}</span> : null}
                      {!plan.done && days != null && days >= 0 ? (
                        <span className="text-brand-deep">
                          {days === 0 ? "today" : `in ${days} days`}
                        </span>
                      ) : null}
                      <ByLine name={authorName(plan.created_by)} />
                    </div>
                    {plan.photos.length > 0 ? (
                      <div className="mt-3 flex gap-2">
                        {plan.photos.slice(0, 4).map((p) => (
                          <Photo key={p} path={p} alt="" className="size-16 rounded-xl" />
                        ))}
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Reveal>

      <Modal
        open={draft != null}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit this plan" : "Add a plan"}
        subtitle="Someday things need no date. Dated ones count down."
      >
        {draft ? (
          <form onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="What is it" className="sm:col-span-2">
                <TextInput
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  maxLength={160}
                  placeholder="See the northern lights"
                />
              </Field>
              <Field label="Kind">
                <Select
                  value={draft.kind}
                  onChange={(e) => setDraft({ ...draft, kind: e.target.value as Draft["kind"] })}
                >
                  <option value="someday">Someday</option>
                  <option value="planned">Planned (counts down)</option>
                </Select>
              </Field>
              <Field label="Date" hint="Optional — needed for a countdown">
                <TextInput
                  type="date"
                  value={draft.target_date}
                  onChange={(e) => setDraft({ ...draft, target_date: e.target.value })}
                />
              </Field>
              <Field label="Link to a place" className="sm:col-span-2">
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
              <Field label="Notes" className="sm:col-span-2">
                <TextArea
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  maxLength={2000}
                />
              </Field>
              <div className="sm:col-span-2">
                <PhotoPicker
                  value={draft.photos}
                  onChange={(photos) => setDraft({ ...draft, photos })}
                  max={6}
                  label="Photos (once we've done it)"
                />
              </div>
            </div>
            <FormActions
              onCancel={() => setDraft(null)}
              saving={save.isPending}
              saveLabel={draft.id ? "Save changes" : "Add it"}
              {...(draft.id
                ? {
                    onDelete: () => {
                      const id = draft.id;
                      if (!id) return;
                      void remove.mutateAsync(id).then(() => setDraft(null));
                    },
                  }
                : {})}
            />
          </form>
        ) : null}
      </Modal>

      <div className="flex justify-end">
        <SoftButton onClick={() => setDraft(blank())}>
          <Plus className="size-4" /> Add another
        </SoftButton>
      </div>
    </div>
  );
}

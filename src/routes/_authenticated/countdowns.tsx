import { createFileRoute } from "@tanstack/react-router";
import { hearth, pageTitle } from "@/config/hearth";
import { useEffect, useState } from "react";
import { Plus, Timer } from "lucide-react";
import { toast } from "sonner";
import { ByLine, Chip, EmptyState, PageHeading, PrimaryButton, Reveal } from "@/components/bits";
import { Field, FormActions, Modal, Select, TextArea, TextInput } from "@/components/forms";
import { useAuthorNames } from "@/lib/session";
import { useCountdowns, type Countdown } from "@/lib/db";
import { useDeleteRow, useSaveRow } from "@/lib/mutations";
import { prettyDate } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/countdowns")({
  head: () => ({
    meta: [
      { title: pageTitle("Countdowns") },
      {
        name: "description",
        content: hearth.description,
      },
      { property: "og:title", content: pageTitle("Countdowns") },
      {
        property: "og:description",
        content: hearth.description,
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CountdownsPage,
});

const EMOJIS = ["🤍", "✈️", "🎂", "🎁", "🌙", "🍜", "🎬", "🏠"];

type Draft = {
  id: string | null;
  title: string;
  note: string;
  date: string;
  time: string;
  emoji: string;
};

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function split(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

function CountdownsPage() {
  const authorName = useAuthorNames();
  const { data: rows, isPending } = useCountdowns();
  const save = useSaveRow("countdowns");
  const remove = useDeleteRow("countdowns");
  const now = useNow();

  const [draft, setDraft] = useState<Draft | null>(null);

  function newDraft(): Draft {
    const d = new Date(Date.now() + 7 * 864e5);
    return {
      id: null,
      title: "",
      note: "",
      date: d.toISOString().slice(0, 10),
      time: "18:00",
      emoji: "🤍",
    };
  }

  function editDraft(row: Countdown): Draft {
    const d = new Date(row.target_at);
    const pad = (n: number) => String(n).padStart(2, "0");
    return {
      id: row.id,
      title: row.title,
      note: row.note ?? "",
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      emoji: row.emoji ?? "🤍",
    };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (draft.title.trim().length === 0) {
      toast.error("Give the countdown a name");
      return;
    }
    const target = new Date(`${draft.date}T${draft.time || "00:00"}`);
    if (Number.isNaN(target.getTime())) {
      toast.error("That date doesn't look right");
      return;
    }
    await save.mutateAsync({
      id: draft.id,
      values: {
        title: draft.title.trim(),
        note: draft.note.trim() || null,
        emoji: draft.emoji || null,
        target_at: target.toISOString(),
      },
    });
    toast.success(draft.id ? "Countdown updated" : "Counting down 🤍");
    setDraft(null);
  }

  const upcoming = (rows ?? []).filter((r) => new Date(r.target_at).getTime() > now);
  const past = (rows ?? []).filter((r) => new Date(r.target_at).getTime() <= now);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Waiting for"
        title={
          <>
            Countdowns to the <span className="italic text-brand-deep">next good day</span>
          </>
        }
        blurb="Add anything worth waiting for — a trip, a call, a date, a birthday. It ticks down on its own."
        action={
          <PrimaryButton onClick={() => setDraft(newDraft())}>
            <Plus className="size-4" /> New countdown
          </PrimaryButton>
        }
      />

      {isPending ? (
        <div className="glass h-40 animate-pulse rounded-3xl" />
      ) : (rows ?? []).length === 0 ? (
        <EmptyState
          title="Nothing on the clock yet"
          hint="The next time we see each other is a good first one."
          action={
            <PrimaryButton onClick={() => setDraft(newDraft())}>Add a countdown</PrimaryButton>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            {upcoming.map((row, index) => {
              const parts = split(new Date(row.target_at).getTime() - now);
              return (
                <Reveal key={row.id} delay={index * 50} as="article">
                  <button
                    onClick={() => setDraft(editDraft(row))}
                    className="glass relative h-full w-full cursor-pointer overflow-hidden rounded-3xl p-6 text-left transition-transform hover:-translate-y-0.5"
                  >
                    <div className="warm-gradient pointer-events-none absolute inset-0 opacity-25" />
                    <div className="relative">
                      <div className="flex items-center justify-between">
                        <Chip tone="warm">
                          <span aria-hidden>{row.emoji ?? "🤍"}</span> {prettyDate(row.target_at)}
                        </Chip>
                        <Timer className="size-4 text-brand" />
                      </div>
                      <h3 className="mt-3 font-display text-3xl leading-tight">{row.title}</h3>
                      {row.note ? <p className="mt-1.5 text-sm text-mute">{row.note}</p> : null}
                      <div className="mt-5 grid grid-cols-4 gap-2">
                        <Unit value={parts.days} label="days" />
                        <Unit value={parts.hours} label="hrs" />
                        <Unit value={parts.minutes} label="min" />
                        <Unit value={parts.seconds} label="sec" />
                      </div>
                      <div className="mt-4">
                        <ByLine name={authorName(row.created_by)} />
                      </div>
                    </div>
                  </button>
                </Reveal>
              );
            })}
          </div>

          {past.length > 0 ? (
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-mute">Already happened</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {past.map((row) => (
                  <button
                    key={row.id}
                    onClick={() => setDraft(editDraft(row))}
                    className="glass cursor-pointer rounded-2xl px-5 py-4 text-left"
                  >
                    <p className="font-display text-xl leading-tight">
                      <span aria-hidden className="mr-1.5">
                        {row.emoji ?? "🤍"}
                      </span>
                      {row.title}
                    </p>
                    <p className="text-xs text-mute">{prettyDate(row.target_at)} — it came 🤍</p>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit countdown" : "New countdown"}
        subtitle="Pick the moment and it starts ticking."
      >
        {draft ? (
          <form onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="What are we waiting for?" className="sm:col-span-2">
                <TextInput
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  maxLength={140}
                  placeholder="Seeing you again"
                />
              </Field>
              <Field label="Date">
                <TextInput
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                />
              </Field>
              <Field label="Time">
                <TextInput
                  type="time"
                  value={draft.time}
                  onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                />
              </Field>
              <Field label="Little icon">
                <Select
                  value={draft.emoji}
                  onChange={(e) => setDraft({ ...draft, emoji: e.target.value })}
                >
                  {EMOJIS.map((e) => (
                    <option key={e} value={e}>
                      {e}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Note" className="sm:col-span-2" hint="Optional">
                <TextArea
                  value={draft.note}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                  className="min-h-20"
                  maxLength={500}
                />
              </Field>
            </div>
            <FormActions
              onCancel={() => setDraft(null)}
              saving={save.isPending}
              saveLabel={draft.id ? "Save changes" : "Start counting"}
              onDelete={
                draft.id
                  ? async () => {
                      await remove.mutateAsync(draft.id!);
                      toast.success("Countdown removed");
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

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-white/65 px-2 py-3 text-center hairline">
      <p className="font-display text-3xl leading-none text-brand-deep tabular-nums">{value}</p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-mute">{label}</p>
    </div>
  );
}

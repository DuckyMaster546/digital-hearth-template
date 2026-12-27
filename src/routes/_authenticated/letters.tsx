import { createFileRoute } from "@tanstack/react-router";
import { hearth, pageTitle } from "@/config/hearth";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Lock, Mail, Plus } from "lucide-react";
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
import { useAuthorNames, useMe, personLabel, type Person } from "@/lib/session";
import { useLetters, useMemories, type Letter } from "@/lib/db";
import { useDeleteRow, useSaveRow } from "@/lib/mutations";
import { prettyDate } from "@/lib/stats";
import { getLetterBody } from "@/lib/letters.functions";

export const Route = createFileRoute("/_authenticated/letters")({
  head: () => ({
    meta: [
      { title: pageTitle("Letters") },
      { name: "description", content: hearth.description },
      { property: "og:title", content: pageTitle("Letters") },
      { property: "og:description", content: hearth.description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LettersPage,
});

const PROMPTS = [
  "Something I never said out loud",
  "A thing you did that I still think about",
  "What I hope we're doing in five years",
  "The moment I knew",
  "Read this when you miss me",
];

type Draft = {
  title: string;
  body: string;
  prompt: string;
  recipient: Person;
  unlock_date: string;
  memory_id: string;
  photos: string[];
};

function LettersPage() {
  const { data: me } = useMe();
  const authorName = useAuthorNames();
  const { data: letters, isPending } = useLetters();
  const { data: memories } = useMemories();
  const save = useSaveRow("letters");
  const remove = useDeleteRow("letters");

  const [draft, setDraft] = useState<Draft | null>(null);
  const [open, setOpen] = useState<Letter | null>(null);

  const fetchBody = useServerFn(getLetterBody);
  const body = useMutation({
    mutationFn: (id: string) => fetchBody({ data: { id } }),
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Couldn't open that letter"),
  });

  function newDraft(): Draft {
    return {
      title: "",
      body: "",
      prompt: "",
      recipient: me?.partner ?? "partner_b",
      unlock_date: "",
      memory_id: "",
      photos: [],
    };
  }

  function openLetter(letter: Letter) {
    setOpen(letter);
    body.reset();
    body.mutate(letter.id);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (draft.title.trim().length === 0 || draft.body.trim().length === 0) {
      toast.error("A letter needs a title and something to say");
      return;
    }
    await save.mutateAsync({
      id: null,
      values: {
        title: draft.title.trim(),
        body: draft.body,
        prompt: draft.prompt.trim() || null,
        recipient: draft.recipient,
        unlock_date: draft.unlock_date || null,
        memory_id: draft.memory_id || null,
        photos: draft.photos,
      },
    });
    toast.success(draft.unlock_date ? "Sealed until then" : "Letter delivered");
    setDraft(null);
  }

  const isSealed = (letter: Letter) =>
    !!letter.unlock_date &&
    new Date(letter.unlock_date).getTime() > Date.now() &&
    letter.created_by !== me?.userId;

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="In writing"
        title={
          <>
            Letters, <span className="italic text-brand-deep">sealed and unsealed</span>
          </>
        }
        blurb="Write now, open later. Sealed letters stay unreadable until the day you chose — even here."
        action={
          <PrimaryButton onClick={() => setDraft(newDraft())}>
            <Plus className="size-4" /> Write a letter
          </PrimaryButton>
        }
      />

      {isPending ? (
        <div className="glass h-40 animate-pulse rounded-3xl" />
      ) : (letters ?? []).length === 0 ? (
        <EmptyState
          title="No letters yet"
          hint="The first one can be three lines long. It'll still be read a hundred times."
          action={
            <PrimaryButton onClick={() => setDraft(newDraft())}>
              Write the first letter
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(letters ?? []).map((letter, index) => {
            const sealed = isSealed(letter);
            return (
              <Reveal key={letter.id} delay={index * 40} as="article">
                <button
                  onClick={() => (sealed ? toast("Still sealed 🤍") : openLetter(letter))}
                  className={`glass group h-full w-full cursor-pointer rounded-3xl p-6 text-left transition-transform hover:-translate-y-0.5 ${
                    sealed ? "opacity-90" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Chip tone={sealed ? "plain" : "warm"}>
                      {sealed ? <Lock className="size-3" /> : <Mail className="size-3" />}
                      {sealed ? "Sealed" : `For ${personLabel(letter.recipient)}`}
                    </Chip>
                    {letter.opened_at ? (
                      <span className="text-[10px] uppercase tracking-[0.16em] text-mute">
                        Read
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-3 font-display text-2xl leading-tight">{letter.title}</h3>
                  {letter.prompt ? (
                    <p className="mt-1.5 font-display text-base italic text-mute">
                      {letter.prompt}
                    </p>
                  ) : null}
                  <p className="mt-3 text-xs text-brand">
                    {sealed
                      ? `Opens ${prettyDate(letter.unlock_date)}`
                      : prettyDate(letter.created_at)}
                  </p>
                  <div className="mt-4">
                    <ByLine name={authorName(letter.created_by)} />
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      )}

      <Modal
        open={!!open}
        onClose={() => setOpen(null)}
        title={open?.title ?? ""}
        subtitle={
          open ? `For ${personLabel(open.recipient)} · ${prettyDate(open.created_at)}` : undefined
        }
      >
        {body.isPending ? (
          <div className="h-40 animate-pulse rounded-2xl bg-frost-2" />
        ) : body.data ? (
          <div>
            <p className="whitespace-pre-wrap font-display text-xl leading-relaxed text-ink/90">
              {body.data.body}
            </p>
            {body.data.photos.length > 0 ? (
              <div className="mt-5 flex gap-2 overflow-x-auto">
                {body.data.photos.map((p) => (
                  <Photo
                    key={p}
                    path={p}
                    alt=""
                    className="size-28 shrink-0 rounded-2xl hairline"
                  />
                ))}
              </div>
            ) : null}
            <div className="mt-6 flex justify-between">
              {open && open.created_by === me?.userId ? (
                <button
                  onClick={async () => {
                    await remove.mutateAsync(open.id);
                    toast.success("Letter removed");
                    setOpen(null);
                  }}
                  className="cursor-pointer text-xs text-mute hover:text-destructive"
                >
                  Delete
                </button>
              ) : (
                <span />
              )}
              <SoftButton onClick={() => setOpen(null)}>Close</SoftButton>
            </div>
          </div>
        ) : (
          <p className="text-sm text-mute">This letter couldn't be opened.</p>
        )}
      </Modal>

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title="Write a letter"
        subtitle="It can be opened now or years from now."
      >
        {draft ? (
          <form onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" className="sm:col-span-2">
                <TextInput
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  maxLength={140}
                />
              </Field>
              <Field label="For">
                <Select
                  value={draft.recipient}
                  onChange={(e) => setDraft({ ...draft, recipient: e.target.value as Person })}
                >
                  <option value="partner_b">{personLabel("partner_b")}</option>
                  <option value="partner_a">{personLabel("partner_a")}</option>
                </Select>
              </Field>
              <Field label="Seal until" hint="Leave empty to let them read it now">
                <TextInput
                  type="date"
                  value={draft.unlock_date}
                  onChange={(e) => setDraft({ ...draft, unlock_date: e.target.value })}
                />
              </Field>
              <Field
                label="Prompt"
                className="sm:col-span-2"
                hint="Optional — pick one of ours or write your own"
              >
                <TextInput
                  list="letter-prompts"
                  value={draft.prompt}
                  onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
                  maxLength={160}
                  placeholder="Write your own, or choose a suggestion"
                />
                <datalist id="letter-prompts">
                  {PROMPTS.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </Field>
              <Field label="The letter" className="sm:col-span-2">
                <TextArea
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  className="min-h-56 font-display text-lg leading-relaxed"
                  maxLength={20000}
                />
              </Field>
              <Field label="Link to a memory" className="sm:col-span-2">
                <Select
                  value={draft.memory_id}
                  onChange={(e) => setDraft({ ...draft, memory_id: e.target.value })}
                >
                  <option value="">Not linked</option>
                  {(memories ?? []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="sm:col-span-2">
                <PhotoPicker
                  value={draft.photos}
                  onChange={(photos) => setDraft({ ...draft, photos })}
                  max={6}
                />
              </div>
            </div>
            <FormActions
              onCancel={() => setDraft(null)}
              saving={save.isPending}
              saveLabel="Send it"
            />
          </form>
        ) : null}
      </Modal>
    </div>
  );
}

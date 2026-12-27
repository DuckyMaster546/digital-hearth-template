import { createFileRoute } from "@tanstack/react-router";
import { pageTitle } from "@/config/hearth";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Gift, ImagePlus, Loader2, Lock, Settings2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, PageHeading, PrimaryButton, Reveal, SoftButton } from "@/components/bits";
import { Field, Modal, Select, TextArea, TextInput, Toggle } from "@/components/forms";
import { personLabel, useMe, type Person } from "@/lib/session";
import { prettyDate } from "@/lib/stats";
import { uploadPhotos, uploadDataUrl, usePhotoUrl } from "@/lib/photos";
import {
  getSurpriseConfig,
  getSurpriseState,
  redeemGiftCode,
  saveSurprise,
  archiveSurpriseLetter,
  signSurpriseAnswer,
  type PublicGift,
} from "@/lib/surprise.functions";

export const Route = createFileRoute("/_authenticated/surprise")({
  head: () => ({
    meta: [
      { title: pageTitle("A surprise") },
      { name: "description", content: "A private surprise, unlocked one piece at a time." },
      { property: "og:title", content: pageTitle("A surprise") },
      { property: "og:description", content: "A private surprise, unlocked one piece at a time." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SurprisePage,
});

function SurprisePage() {
  const { data: me } = useMe();
  const fetchState = useServerFn(getSurpriseState);

  const state = useQuery({ queryKey: ["surprise"], queryFn: () => fetchState({}) });
  const [active, setActive] = useState<PublicGift | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [cinema, setCinema] = useState(false);

  const data = state.data;

  if (state.isPending) return <div className="glass h-64 animate-pulse rounded-3xl" />;

  if (!data?.event) {
    return (
      <div className="space-y-6">
        <PageHeading
          eyebrow="Surprise"
          title={
            <>
              Nothing hidden here <span className="italic text-brand-deep">yet</span>
            </>
          }
          blurb="A surprise can be set up with gifts that unlock one at a time, each behind its own little code."
          action={
            data?.canManage ? (
              <PrimaryButton onClick={() => setSetupOpen(true)}>
                <Settings2 className="size-4" /> Set one up
              </PrimaryButton>
            ) : undefined
          }
        />
        <EmptyState
          title="Come back later"
          hint="If something is waiting for you, it'll appear right here."
        />
        {data?.canManage ? (
          <SetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
        ) : null}
      </div>
    );
  }

  const event = data.event;

  if (!event.available) {
    return (
      <div className="glass relative mx-auto max-w-xl overflow-hidden rounded-[2rem] px-8 py-14 text-center">
        <div className="warm-gradient absolute inset-0 opacity-70" />
        <div className="relative">
          <Lock className="mx-auto size-6 text-brand" />
          <h1 className="mt-4 font-display text-4xl leading-tight">{event.title}</h1>
          <p className="mt-3 text-mute">{event.teaser}</p>
          <p className="mt-6 text-sm font-medium text-brand-deep">
            Opens {prettyDate(event.availableFrom)}
          </p>
        </div>
      </div>
    );
  }

  const allDone = data.revealed === data.total && data.total > 0;

  return (
    <div className="space-y-6">
      <section className="animate-fade-up glass relative overflow-hidden rounded-[2rem] px-6 py-10 text-center sm:px-12">
        <div className="warm-gradient absolute inset-0 opacity-80" />
        <div className="sheen absolute inset-0" />
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-brand-deep">
            <Gift className="size-3" /> For {personLabel(event.recipient)}
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[1.03] sm:text-6xl">{event.title}</h1>
          <p className="mx-auto mt-4 max-w-lg text-mute">{event.teaser}</p>
          {event.introMessage ? (
            <p className="mx-auto mt-6 max-w-xl whitespace-pre-wrap font-display text-xl italic leading-relaxed text-ink/85">
              {event.introMessage}
            </p>
          ) : null}
          <p className="mt-6 text-sm font-medium text-brand-deep">
            {data.revealed} of {data.total} revealed
          </p>
          {data.canManage ? (
            <button
              onClick={() => setSetupOpen(true)}
              className="mt-3 cursor-pointer text-xs text-mute underline"
            >
              Edit this surprise
            </button>
          ) : null}
        </div>
      </section>

      <div className="flex justify-center">
        <PrimaryButton onClick={() => setCinema(true)}>
          <Sparkles className="size-4" />
          {data.revealed === 0
            ? "Begin the surprise"
            : allDone
              ? "Live it again"
              : "Enter the next code"}
        </PrimaryButton>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.gifts.map((gift, index) => (
          <Reveal key={gift.id} delay={index * 50} as="article">
            <button
              onClick={() => {
                if (!gift.unlocked) {
                  setCinema(true);
                  return;
                }
                setActive(gift);
              }}
              className="glass group relative h-full w-full cursor-pointer overflow-hidden rounded-3xl p-6 text-left transition-transform hover:-translate-y-0.5"
            >
              {gift.unlocked ? (
                <>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-brand">
                    Gift {gift.position}
                  </p>
                  <h3 className="mt-2 font-display text-2xl leading-tight">{gift.title}</h3>
                  {gift.whyMessage ? (
                    <p className="mt-2 line-clamp-3 text-sm text-mute">{gift.whyMessage}</p>
                  ) : null}
                  <p className="mt-4 text-xs font-medium text-brand-deep">Read it again →</p>
                </>
              ) : (
                <>
                  <div className="absolute inset-0 bg-gradient-to-br from-brand/12 to-accent/12" />
                  <div className="relative">
                    <Lock className="size-5 text-brand" />
                    <h3 className="mt-3 font-display text-2xl leading-tight text-ink/70">
                      Gift {gift.position}
                    </h3>
                    <p className="mt-2 text-sm text-mute">Locked until you get the code right.</p>
                    <p className="mt-4 text-xs font-medium text-brand-deep">Try a code →</p>
                  </div>
                </>
              )}
            </button>
          </Reveal>
        ))}
      </div>

      {allDone && event.finalMessage ? (
        <Reveal className="glass relative overflow-hidden rounded-[2rem] px-6 py-10 text-center sm:px-12">
          <div className="warm-gradient absolute inset-0 opacity-80" />
          <div className="relative">
            <Sparkles className="mx-auto size-5 text-brand" />
            <p className="mx-auto mt-4 max-w-2xl whitespace-pre-wrap font-display text-2xl italic leading-relaxed">
              {event.finalMessage}
            </p>
          </div>
        </Reveal>
      ) : null}

      <Modal open={!!active} onClose={() => setActive(null)} title={active?.title ?? "Gift"}>
        {active ? (
          <div>
            {active.imageUrl ? (
              <GiftImage
                path={active.imageUrl}
                alt={active.title ?? "Gift"}
                className="mb-5 w-full rounded-2xl object-cover"
              />
            ) : null}

            <p className="whitespace-pre-wrap font-display text-xl leading-relaxed text-ink/90">
              {active.whyMessage}
            </p>
            <div className="mt-6 flex justify-end">
              <SoftButton onClick={() => setActive(null)}>Close</SoftButton>
            </div>
          </div>
        ) : null}
      </Modal>

      {cinema ? <Cinema onClose={() => setCinema(false)} /> : null}

      {data.canManage ? <SetupModal open={setupOpen} onClose={() => setSetupOpen(false)} /> : null}
      {me ? null : null}
    </div>
  );
}

type GiftRow = {
  position: number;
  code: string;
  title: string;
  whyMessage: string;
  imageUrl: string;
};

function SetupModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const fetchConfig = useServerFn(getSurpriseConfig);
  const persist = useServerFn(saveSurprise);

  const config = useQuery({
    queryKey: ["surprise-config"],
    enabled: open,
    queryFn: () => fetchConfig({}),
  });

  const [form, setForm] = useState<{
    id: string | null;
    title: string;
    teaser: string;
    introMessage: string;
    finalMessage: string;
    recipient: Person;
    availableFrom: string;
    isActive: boolean;
    gifts: GiftRow[];
  } | null>(null);

  const current =
    form ??
    (config.data
      ? {
          id: config.data.event?.id ?? null,
          title: config.data.event?.title ?? "",
          teaser: config.data.event?.teaser ?? "",
          introMessage: config.data.event?.intro_message ?? "",
          finalMessage: config.data.event?.final_message ?? "",
          recipient: (config.data.event?.recipient ?? "partner_b") as Person,
          availableFrom:
            config.data.event?.available_from?.slice(0, 10) ??
            new Date().toISOString().slice(0, 10),
          isActive: config.data.event?.is_active ?? true,
          gifts: (config.data.gifts ?? []).map((g) => ({
            position: g.position,
            code: g.code,
            title: g.title,
            whyMessage: g.why_message ?? "",
            imageUrl: g.image_url ?? "",
          })),
        }
      : null);

  const save = useMutation({
    mutationFn: (input: NonNullable<typeof current>) =>
      persist({
        data: {
          id: input.id,
          title: input.title,
          teaser: input.teaser,
          introMessage: input.introMessage,
          finalMessage: input.finalMessage,
          recipient: input.recipient,
          availableFrom: input.availableFrom,
          isActive: input.isActive,
          gifts: input.gifts.map((g, i) => ({
            position: i + 1,
            code: g.code,
            title: g.title,
            whyMessage: g.whyMessage,
            imageUrl: g.imageUrl || null,
          })),
        },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["surprise"] });
      await queryClient.invalidateQueries({ queryKey: ["surprise-config"] });
      toast.success("Surprise saved");
      setForm(null);
      onClose();
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Couldn't save"),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Set up the surprise"
      subtitle="Only you can see this."
      wide
    >
      {config.isPending || !current ? (
        <div className="h-40 animate-pulse rounded-2xl bg-frost-2" />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (current.title.trim().length === 0) {
              toast.error("Give the surprise a title");
              return;
            }
            save.mutate(current);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" className="sm:col-span-2">
              <TextInput
                value={current.title}
                onChange={(e) => setForm({ ...current, title: e.target.value })}
                maxLength={160}
              />
            </Field>
            <Field label="Teaser" className="sm:col-span-2">
              <TextInput
                value={current.teaser}
                onChange={(e) => setForm({ ...current, teaser: e.target.value })}
                maxLength={200}
              />
            </Field>
            <Field label="For">
              <Select
                value={current.recipient}
                onChange={(e) => setForm({ ...current, recipient: e.target.value as Person })}
              >
                <option value="partner_b">{personLabel("partner_b")}</option>
                <option value="partner_a">{personLabel("partner_a")}</option>
              </Select>
            </Field>
            <Field label="Opens on">
              <TextInput
                type="date"
                value={current.availableFrom}
                onChange={(e) => setForm({ ...current, availableFrom: e.target.value })}
              />
            </Field>
            <Field label="Opening message" className="sm:col-span-2">
              <TextArea
                value={current.introMessage}
                onChange={(e) => setForm({ ...current, introMessage: e.target.value })}
                maxLength={20000}
              />
            </Field>
            <Field label="Message after everything is revealed" className="sm:col-span-2">
              <TextArea
                value={current.finalMessage}
                onChange={(e) => setForm({ ...current, finalMessage: e.target.value })}
                maxLength={60000}
              />
            </Field>
            <div className="sm:col-span-2">
              <Toggle
                checked={current.isActive}
                onChange={(v) => setForm({ ...current, isActive: v })}
                label="Show this surprise"
              />
            </div>
          </div>

          <div className="mt-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-mute">Gifts</p>
            <div className="mt-3 space-y-3">
              {current.gifts.map((gift, index) => (
                <div key={index} className="rounded-2xl bg-white/70 p-4 hairline">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label={`Gift ${index + 1} name`}>
                      <TextInput
                        value={gift.title}
                        onChange={(e) => {
                          const gifts = [...current.gifts];
                          gifts[index] = { ...gift, title: e.target.value };
                          setForm({ ...current, gifts });
                        }}
                        maxLength={120}
                      />
                    </Field>
                    <Field label="Unlock code">
                      <TextInput
                        value={gift.code}
                        onChange={(e) => {
                          const gifts = [...current.gifts];
                          gifts[index] = { ...gift, code: e.target.value };
                          setForm({ ...current, gifts });
                        }}
                        maxLength={64}
                      />
                    </Field>
                    <Field label="Why this gift" className="sm:col-span-2">
                      <TextArea
                        value={gift.whyMessage}
                        onChange={(e) => {
                          const gifts = [...current.gifts];
                          gifts[index] = { ...gift, whyMessage: e.target.value };
                          setForm({ ...current, gifts });
                        }}
                        maxLength={20000}
                      />
                    </Field>
                    <div className="sm:col-span-2">
                      <ImageField
                        value={gift.imageUrl}
                        onChange={(imageUrl) => {
                          const gifts = [...current.gifts];
                          gifts[index] = { ...gift, imageUrl };
                          setForm({ ...current, gifts });
                        }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...current, gifts: current.gifts.filter((_, i) => i !== index) })
                    }
                    className="mt-3 cursor-pointer text-xs text-mute hover:text-destructive"
                  >
                    Remove this gift
                  </button>
                </div>
              ))}
            </div>
            <SoftButton
              type="button"
              className="mt-3"
              onClick={() =>
                setForm({
                  ...current,
                  gifts: [
                    ...current.gifts,
                    {
                      position: current.gifts.length + 1,
                      code: "",
                      title: "",
                      whyMessage: "",
                      imageUrl: "",
                    },
                  ],
                })
              }
            >
              Add a gift
            </SoftButton>
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <SoftButton type="button" onClick={onClose}>
              Cancel
            </SoftButton>
            <PrimaryButton type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save surprise"}
            </PrimaryButton>
          </div>
        </form>
      )}
    </Modal>
  );
}

/* ============================ Cinematic reveal ============================ */

function Cinema({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const fetchState = useServerFn(getSurpriseState);
  const redeem = useServerFn(redeemGiftCode);
  const archive = useServerFn(archiveSurpriseLetter);

  const state = useQuery({ queryKey: ["surprise"], queryFn: () => fetchState({}) });
  const data = state.data;

  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"code" | "spin" | "reveal" | "letter">("code");
  const [revealed, setRevealed] = useState<PublicGift | null>(null);
  const [spin, setSpin] = useState(0);

  const total = data?.total ?? 0;
  const doneCount = data?.revealed ?? 0;
  const allDone = total > 0 && doneCount === total;

  const tryCode = useMutation({
    mutationFn: (value: string) => redeem({ data: { code: value } }),
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      const opened = result.state.gifts.find((g) => g.id === result.giftId) ?? null;
      setCode("");
      setStage("spin");
      // let the wheel mount at its old angle first, then spin to the new one
      window.setTimeout(() => setSpin((s) => s + 1440 + Math.floor(Math.random() * 300)), 60);
      window.setTimeout(() => {
        queryClient.setQueryData(["surprise"], result.state);
        setRevealed(opened);
        setStage("reveal");
      }, 2800);
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Couldn't check that"),
  });

  useEffect(() => {
    if (stage === "letter" && data?.event?.id) {
      void archive({ data: { eventId: data.event.id } }).catch(() => undefined);
    }
  }, [stage, data?.event?.id, archive]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const event = data?.event ?? null;

  return (
    <div className="cinema-stage fixed inset-0 z-50 overflow-y-auto bg-[#1d1013]/95 backdrop-blur-sm">
      <div className="warm-gradient pointer-events-none absolute inset-0 opacity-25" />
      <button
        onClick={onClose}
        aria-label="Leave the surprise"
        className="absolute right-4 top-4 z-10 grid size-10 cursor-pointer place-items-center rounded-full bg-white/15 text-white/80 transition hover:bg-white/25 hover:text-white"
      >
        <X className="size-5" />
      </button>

      <div className="relative mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-6 py-16 text-center text-white">
        {stage === "code" ? (
          <div className="animate-fade-up">
            <p className="text-[11px] uppercase tracking-[0.28em] text-white/60">
              {allDone ? "Every gift is open" : `${doneCount} of ${total || 5} opened`}
            </p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05] sm:text-6xl">
              {allDone ? (event?.title ?? "For you") : "Enter any code"}
            </h2>

            {event?.introMessage && doneCount === 0 ? (
              <p className="mx-auto mt-5 max-w-lg whitespace-pre-wrap font-display text-xl italic leading-relaxed text-white/85">
                {event.introMessage}
              </p>
            ) : null}

            <div className="mt-10 flex justify-center">
              <Wheel angle={spin} spinning={false} slices={total || 5} />
            </div>

            {allDone ? (
              <div className="mt-10">
                <PrimaryButton onClick={() => setStage("letter")}>
                  <Sparkles className="size-4" /> Open the letter
                </PrimaryButton>
              </div>
            ) : (
              <form
                className="mt-10"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (code.trim().length === 0) return;
                  tryCode.mutate(code);
                }}
              >
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={64}
                  autoFocus
                  placeholder="• • • • •"
                  className="w-full max-w-xs rounded-2xl border border-white/25 bg-white/10 px-5 py-4 text-center font-display text-2xl tracking-[0.3em] text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-white/40"
                />
                <div className="mt-6 flex justify-center">
                  <PrimaryButton type="submit" disabled={tryCode.isPending}>
                    {tryCode.isPending ? "Checking…" : "Spin it"}
                  </PrimaryButton>
                </div>
                <p className="mt-4 text-xs text-white/50">
                  Any of the codes works, in any order — {doneCount} of {total} opened so far.
                </p>
              </form>
            )}
          </div>
        ) : null}

        {stage === "spin" ? (
          <div className="animate-fade-up">
            <p className="text-[11px] uppercase tracking-[0.28em] text-white/60">Right code…</p>
            <div className="mt-10 flex justify-center">
              <Wheel angle={spin} spinning slices={total || 5} />
            </div>
            <p className="mt-8 font-display text-3xl italic text-white/80">Something for you</p>
          </div>
        ) : null}

        {stage === "reveal" && revealed ? (
          <div className="animate-fade-up w-full">
            <p className="text-[11px] uppercase tracking-[0.28em] text-white/60">
              Gift {revealed.position} of {total}
            </p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05] sm:text-6xl">
              {revealed.title}
            </h2>
            {revealed.imageUrl ? (
              <GiftImage
                path={revealed.imageUrl}
                alt={revealed.title ?? "Gift"}
                className="mx-auto mt-8 max-h-[46vh] w-auto rounded-3xl border border-white/20 object-cover shadow-2xl"
              />
            ) : (
              <Gift className="mx-auto mt-8 size-16 text-white/70" />
            )}
            {revealed.whyMessage ? (
              <p className="mx-auto mt-7 max-w-xl whitespace-pre-wrap font-display text-xl italic leading-relaxed text-white/90">
                {revealed.whyMessage}
              </p>
            ) : null}
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              {doneCount === total ? (
                <PrimaryButton onClick={() => setStage("letter")}>
                  <Sparkles className="size-4" /> One last thing
                </PrimaryButton>
              ) : (
                <PrimaryButton
                  onClick={() => {
                    setRevealed(null);
                    setStage("code");
                  }}
                >
                  Next code →
                </PrimaryButton>
              )}
            </div>
          </div>
        ) : null}

        {stage === "letter" ? (
          <div className="animate-fade-up w-full">
            <div className="glass mx-auto max-w-xl rounded-[2rem] px-6 py-10 text-left text-ink sm:px-10">
              <p className="text-[11px] uppercase tracking-[0.22em] text-brand-deep">
                {event ? `For ${personLabel(event.recipient)}` : "For you"}
              </p>
              <h2 className="mt-3 font-display text-4xl leading-tight">
                {event?.title ?? "A letter"}
              </h2>
              {event?.finalPhoto ? (
                <GiftImage
                  path={event.finalPhoto}
                  alt=""
                  className="mt-6 w-full rounded-2xl object-cover"
                />
              ) : null}
              <p className="mt-6 whitespace-pre-wrap font-display text-xl leading-relaxed text-ink/90">
                {event?.finalMessage || "Every single one of these was an excuse to say one thing."}
              </p>
              {event ? (
                <AnswerBlock
                  eventId={event.id}
                  answered={event.answered}
                  answerName={event.answerName}
                  answerSignature={event.answerSignature}
                />
              ) : null}
              <p className="mt-6 text-xs text-mute">
                Saved in Letters as “The asking-her-out letter”, so it's always here.
              </p>
            </div>
            <div className="mt-8 flex justify-center">
              <PrimaryButton onClick={onClose}>Back to our place</PrimaryButton>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Wheel({ angle, spinning, slices }: { angle: number; spinning: boolean; slices: number }) {
  const step = 360 / Math.max(slices, 1);
  const stops = Array.from({ length: Math.max(slices, 1) }, (_, i) => {
    const colour = i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.08)";
    return `${colour} ${i * step}deg ${(i + 1) * step}deg`;
  }).join(", ");

  return (
    <div className="relative size-56 sm:size-64">
      <div
        className="size-full rounded-full border border-white/25 shadow-2xl"
        style={{
          background: `conic-gradient(${stops})`,
          transform: `rotate(${angle}deg)`,
          transition: spinning
            ? "transform 2.4s cubic-bezier(0.12, 0.75, 0.05, 1)"
            : "transform 0.4s ease",
        }}
      />
      <div className="absolute inset-0 grid place-items-center">
        <div className="grid size-16 place-items-center rounded-full bg-white/90 text-brand-deep shadow-lg">
          <Gift className="size-7" />
        </div>
      </div>
      <div className="absolute -top-2 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-white/90" />
    </div>
  );
}

/* ============================ Small pieces ============================ */

/** Renders a gift photo whether it's an uploaded file or a pasted link. */
function GiftImage({ path, alt, className }: { path: string; alt: string; className?: string }) {
  const { data: url } = usePhotoUrl(path);
  if (!url) return <div className={`animate-pulse bg-white/10 ${className ?? ""} h-40`} />;
  return <img src={url} alt={alt} className={className} />;
}

/** Upload a photo or paste a link, for one gift. */
function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    try {
      const [path] = await uploadPhotos(files);
      if (path) onChange(path);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="text-[11px] uppercase tracking-[0.18em] text-mute">Photo</span>
      <div className="mt-2 flex items-start gap-3">
        {value ? (
          <div className="relative">
            <GiftImage path={value} alt="" className="size-20 rounded-xl object-cover hairline" />
            <button
              type="button"
              onClick={() => onChange("")}
              aria-label="Remove photo"
              className="absolute -right-1.5 -top-1.5 grid size-5 cursor-pointer place-items-center rounded-full bg-ink text-frost"
            >
              <X className="size-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="grid size-20 shrink-0 cursor-pointer place-items-center rounded-xl border border-dashed border-line bg-white/60 text-mute transition-colors hover:border-brand hover:text-brand-deep"
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          </button>
        )}
        <div className="flex-1">
          <TextInput
            value={value}
            onChange={(e) => onChange(e.target.value)}
            maxLength={500}
            placeholder="…or paste an image link"
          />
          <span className="mt-1 block text-[11px] text-mute">
            Upload from your device, or paste a link. Optional.
          </span>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => pick(e.target.files)}
      />
    </div>
  );
}

/** "So — yes or no?" — the only answer is Yes, and she signs it. */
function AnswerBlock({
  eventId,
  answered,
  answerName,
  answerSignature,
}: {
  eventId: string;
  answered: boolean;
  answerName: string | null;
  answerSignature: string | null;
}) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const submit = useServerFn(signSurpriseAnswer);
  const [asked, setAsked] = useState(false);
  const [name, setName] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [drew, setDrew] = useState(false);

  useEffect(() => {
    if (!asked || answered) return;
    setName((n) => n || (me ? personLabel(me.person) : ""));
  }, [asked, answered, me]);

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawing.current = true;
    setDrew(true);
    const p = pos(e);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#3d2126";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    canvasRef.current?.setPointerCapture(e.pointerId);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function end() {
    drawing.current = false;
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setDrew(false);
  }

  const send = useMutation({
    mutationFn: async () => {
      let signature: string | null = null;
      const canvas = canvasRef.current;
      if (drew && canvas) {
        const out = document.createElement("canvas");
        out.width = canvas.width;
        out.height = canvas.height;
        const ctx = out.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(canvas, 0, 0);
        signature = await uploadDataUrl(out.toDataURL("image/jpeg", 0.9), "signature.jpg");
      }
      return submit({ data: { eventId, name: name.trim(), signature } });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["surprise"] });
      toast.success("Saved forever 🤍");
    },
    onError: (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Couldn't save that"),
  });

  if (answered) {
    return (
      <div className="mt-8 rounded-2xl bg-white/70 p-5 hairline">
        <p className="text-[11px] uppercase tracking-[0.22em] text-brand-deep">So — yes or no?</p>
        <p className="mt-2 font-display text-4xl">Yes.</p>
        {answerSignature ? (
          <GiftImage
            path={answerSignature}
            alt="Signature"
            className="mt-3 h-20 w-auto object-contain"
          />
        ) : null}
        <p className="mt-2 text-sm text-mute">Signed, {answerName ?? "you"}</p>
      </div>
    );
  }

  if (!asked) {
    return (
      <div className="mt-8 rounded-2xl bg-white/70 p-5 text-center hairline">
        <p className="font-display text-3xl leading-tight">So — yes or no?</p>
        <div className="mt-4 flex justify-center">
          <PrimaryButton onClick={() => setAsked(true)}>Yes</PrimaryButton>
        </div>
      </div>
    );
  }

  return (
    <form
      className="mt-8 rounded-2xl bg-white/70 p-5 hairline"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim().length === 0) {
          toast.error("Sign your name first");
          return;
        }
        send.mutate();
      }}
    >
      <p className="font-display text-3xl leading-tight">Yes — now make it official.</p>
      <p className="mt-1 text-sm text-mute">Sign below, and it stays with the letter forever.</p>
      <canvas
        ref={canvasRef}
        width={640}
        height={200}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
        className="mt-4 h-40 w-full touch-none rounded-xl border border-dashed border-line bg-white"
      />
      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={clear}
          className="cursor-pointer text-xs text-mute hover:text-ink"
        >
          Clear
        </button>
      </div>
      <div className="mt-3">
        <Field label="Your name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        </Field>
      </div>
      <div className="mt-4 flex justify-end">
        <PrimaryButton type="submit" disabled={send.isPending}>
          {send.isPending ? "Saving…" : "Sign and submit"}
        </PrimaryButton>
      </div>
    </form>
  );
}

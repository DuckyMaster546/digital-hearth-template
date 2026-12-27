import { createFileRoute } from "@tanstack/react-router";
import { pageTitle } from "@/config/hearth";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Camera, Images, Puzzle, RefreshCw, Trophy, Video } from "lucide-react";
import { toast } from "sonner";
import {
  ByLine,
  EmptyState,
  PageHeading,
  PrimaryButton,
  Reveal,
  SoftButton,
} from "@/components/bits";
import { Field, Modal, PhotoPicker, TextInput } from "@/components/forms";
import { Photo, usePhotoUrl, uploadDataUrl } from "@/lib/photos";
import { useAuthorNames } from "@/lib/session";
import { useAllPhotos, useGameResults, useStrips } from "@/lib/db";
import { useSaveRow } from "@/lib/mutations";
import { formatDuration, prettyDate } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/games")({
  head: () => ({
    meta: [
      { title: pageTitle("Games") },
      { name: "description", content: "Small silly games made out of our own photos." },
      { property: "og:title", content: pageTitle("Games") },
      { property: "og:description", content: "Small silly games made out of our own photos." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: GamesPage,
});

function GamesPage() {
  const { photos } = useAllPhotos();
  const results = useGameResults();
  const strips = useStrips();
  const authorName = useAuthorNames();
  const [stripOpen, setStripOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="For fun"
        title={
          <>
            Games, <span className="italic text-brand-deep">made out of us</span>
          </>
        }
        blurb="Nothing serious — just our own photos turned into something to play with."
      />

      <MemoryMatch photos={photos} />

      <SlidingPuzzle photos={photos} />

      <Reveal className="glass rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-brand">Photobooth</p>
            <h2 className="mt-1.5 font-display text-3xl leading-tight">Make a strip</h2>
            <p className="mt-1.5 text-sm text-mute">
              Take four shots on the camera, or pick four photos we already have.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PrimaryButton onClick={() => setCameraOpen(true)}>
              <Video className="size-4" /> Use camera
            </PrimaryButton>
            <SoftButton onClick={() => setStripOpen(true)}>
              <Images className="size-4" /> Pick photos
            </SoftButton>
          </div>
        </div>

        {(strips.data ?? []).length > 0 ? (
          <div className="mt-6 flex gap-4 overflow-x-auto pb-2">
            {(strips.data ?? []).map((strip) => (
              <div key={strip.id} className="w-36 shrink-0">
                <div className="rounded-2xl bg-white p-2 shadow-sm">
                  {strip.images.slice(0, 4).map((img) => (
                    <Photo
                      key={img}
                      path={img}
                      alt=""
                      className="mb-1.5 aspect-square w-full rounded-lg"
                    />
                  ))}
                  <p className="pb-0.5 text-center font-display text-sm text-ink/80">
                    {strip.names ?? "D & J"}
                  </p>
                </div>
                <p className="mt-2 text-center text-[11px] text-mute">
                  {strip.caption ?? prettyDate(strip.strip_date ?? strip.created_at)}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </Reveal>

      <Reveal className="glass rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Trophy className="size-4 text-brand" />
          <p className="text-[11px] uppercase tracking-[0.2em] text-brand">Scoreboard</p>
        </div>
        {(results.data ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-mute">No games played yet. Someone has to go first.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line/70">
            {(results.data ?? []).slice(0, 10).map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="capitalize">{r.game.replace(/-/g, " ")}</span>
                <span className="text-mute">
                  {r.moves ? `${r.moves} moves · ` : ""}
                  {r.duration_ms ? formatDuration(r.duration_ms) : ""}
                </span>
                <ByLine name={authorName(r.created_by)} />
              </li>
            ))}
          </ul>
        )}
      </Reveal>

      <StripMaker open={stripOpen} onClose={() => setStripOpen(false)} />
      <CameraBooth open={cameraOpen} onClose={() => setCameraOpen(false)} />
    </div>
  );
}

type Card = { id: number; path: string; flipped: boolean; done: boolean };

function MemoryMatch({ photos }: { photos: { path: string; caption: string }[] }) {
  const saveResult = useSaveRow("game_results");
  const [cards, setCards] = useState<Card[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [won, setWon] = useState(false);

  const pool = useMemo(() => photos.slice(0, 40), [photos]);

  function deal() {
    const chosen = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
    const deck = [...chosen, ...chosen]
      .map((p, i) => ({ id: i, path: p.path, flipped: false, done: false }))
      .sort(() => Math.random() - 0.5);
    setCards(deck);
    setPicked([]);
    setMoves(0);
    setWon(false);
    setStartedAt(Date.now());
  }

  useEffect(() => {
    if (picked.length !== 2) return;
    const [a, b] = picked as [number, number];
    const cardA = cards.find((c) => c.id === a);
    const cardB = cards.find((c) => c.id === b);
    setMoves((m) => m + 1);
    const match = cardA && cardB && cardA.path === cardB.path;
    const timer = setTimeout(
      () => {
        setCards((prev) =>
          prev.map((c) =>
            c.id === a || c.id === b
              ? match
                ? { ...c, done: true, flipped: true }
                : { ...c, flipped: false }
              : c,
          ),
        );
        setPicked([]);
      },
      match ? 320 : 700,
    );
    return () => clearTimeout(timer);
  }, [picked, cards]);

  useEffect(() => {
    if (cards.length > 0 && cards.every((c) => c.done) && !won) {
      setWon(true);
      const duration = startedAt ? Date.now() - startedAt : null;
      toast.success(`Done in ${moves} moves 🤍`);
      void saveResult.mutateAsync({
        id: null,
        values: {
          game: "memory-match",
          moves,
          duration_ms: duration,
          photos: [...new Set(cards.map((c) => c.path))],
        },
      });
    }
  }, [cards, won, moves, startedAt, saveResult]);

  function flip(card: Card) {
    if (card.done || card.flipped || picked.length === 2) return;
    setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, flipped: true } : c)));
    setPicked((prev) => [...prev, card.id]);
  }

  if (pool.length < 6) {
    return (
      <EmptyState
        title="Memory match needs a few more photos"
        hint="Add at least six photos anywhere in here and the game builds itself out of them."
      />
    );
  }

  return (
    <Reveal className="glass rounded-3xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-brand">Memory match</p>
          <h2 className="mt-1.5 font-display text-3xl leading-tight">Find our pairs</h2>
          <p className="mt-1.5 text-sm text-mute">
            {cards.length === 0
              ? "Twelve cards, six of our photos."
              : `${moves} moves${won ? " · finished" : ""}`}
          </p>
        </div>
        <SoftButton onClick={deal}>
          <RefreshCw className="size-4" /> {cards.length === 0 ? "Start" : "Shuffle again"}
        </SoftButton>
      </div>

      {cards.length > 0 ? (
        <div className="mt-6 grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() => flip(card)}
              className="relative aspect-square cursor-pointer overflow-hidden rounded-2xl hairline"
            >
              {card.flipped || card.done ? (
                <Photo path={card.path} alt="" className="h-full w-full" />
              ) : (
                <span className="grid h-full w-full place-items-center bg-gradient-to-br from-brand/25 to-accent/25 font-display text-2xl text-brand-deep">
                  ?
                </span>
              )}
            </button>
          ))}
        </div>
      ) : null}
    </Reveal>
  );
}

function StripMaker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const saveStrip = useSaveRow("strips");
  const [images, setImages] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [names, setNames] = useState("D & J");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (images.length === 0) {
      toast.error("Pick at least one photo");
      return;
    }
    await saveStrip.mutateAsync({
      id: null,
      values: {
        images: images.slice(0, 4),
        caption: caption.trim() || null,
        names: names.trim() || null,
        source: "stripmaker",
        layout: "strip-4",
        made_together: true,
        strip_date: new Date().toISOString().slice(0, 10),
      },
    });
    await queryClient.invalidateQueries({ queryKey: ["strips"] });
    toast.success("Strip saved");
    setImages([]);
    setCaption("");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Make a photobooth strip"
      subtitle="Four photos, top to bottom."
    >
      <form onSubmit={submit}>
        <PhotoPicker value={images} onChange={setImages} max={4} label="Photos for the strip" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Caption">
            <TextInput
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={120}
            />
          </Field>
          <Field label="Names on the strip">
            <TextInput value={names} onChange={(e) => setNames(e.target.value)} maxLength={40} />
          </Field>
        </div>
        {images.length > 0 ? (
          <div className="mt-5 flex justify-center">
            <div className="w-36 rounded-2xl bg-white p-2 shadow-sm">
              {images.map((img) => (
                <Photo
                  key={img}
                  path={img}
                  alt=""
                  className="mb-1.5 aspect-square w-full rounded-lg"
                />
              ))}
              <p className="pb-0.5 text-center font-display text-sm text-ink/80">{names}</p>
            </div>
          </div>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <SoftButton type="button" onClick={onClose}>
            Cancel
          </SoftButton>
          <PrimaryButton type="submit" disabled={saveStrip.isPending}>
            Save strip
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

/* ============================ Sliding photo puzzle ============================ */

const SIZE = 3;
const TILES = SIZE * SIZE;

function solvedOrder() {
  return Array.from({ length: TILES }, (_, i) => i);
}

function shuffled(): number[] {
  // Shuffle by walking the blank around, so the board is always solvable.
  let order = solvedOrder();
  let blank = TILES - 1;
  for (let step = 0; step < 200; step += 1) {
    const moves = neighbours(blank);
    const pick = moves[Math.floor(Math.random() * moves.length)];
    if (pick == null) continue;
    order = swap(order, blank, pick);
    blank = pick;
  }
  return order;
}

function neighbours(index: number): number[] {
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  const out: number[] = [];
  if (row > 0) out.push(index - SIZE);
  if (row < SIZE - 1) out.push(index + SIZE);
  if (col > 0) out.push(index - 1);
  if (col < SIZE - 1) out.push(index + 1);
  return out;
}

function swap(order: number[], a: number, b: number) {
  const next = [...order];
  const first = next[a];
  const second = next[b];
  if (first == null || second == null) return next;
  next[a] = second;
  next[b] = first;
  return next;
}

function SlidingPuzzle({ photos }: { photos: { path: string; caption: string }[] }) {
  const saveResult = useSaveRow("game_results");
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const { data: url } = usePhotoUrl(photoPath);

  const start = useCallback(
    (path?: string) => {
      const pool = photos;
      const chosen = path ?? pool[Math.floor(Math.random() * pool.length)]?.path ?? null;
      setPhotoPath(chosen);
      setOrder(shuffled());
      setMoves(0);
      setWon(false);
      setStartedAt(Date.now());
    },
    [photos],
  );

  function move(index: number) {
    if (won) return;
    const blank = order.indexOf(TILES - 1);
    if (!neighbours(blank).includes(index)) return;
    const next = swap(order, blank, index);
    setOrder(next);
    setMoves((m) => m + 1);
    if (next.every((tile, i) => tile === i)) {
      setWon(true);
      const duration = startedAt ? Date.now() - startedAt : null;
      toast.success(`Solved in ${moves + 1} moves 🤍`);
      void saveResult.mutateAsync({
        id: null,
        values: {
          game: "photo-puzzle",
          moves: moves + 1,
          duration_ms: duration,
          photos: photoPath ? [photoPath] : [],
        },
      });
    }
  }

  if (photos.length === 0) {
    return (
      <EmptyState
        title="The puzzle needs a photo"
        hint="Add any photo anywhere in here and it can be scrambled into a puzzle."
      />
    );
  }

  return (
    <Reveal className="glass rounded-3xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-brand">
            <Puzzle className="size-4" />
            <p className="text-[11px] uppercase tracking-[0.2em]">Photo puzzle</p>
          </div>
          <h2 className="mt-1.5 font-display text-3xl leading-tight">Put us back together</h2>
          <p className="mt-1.5 text-sm text-mute">
            {order.length === 0
              ? "One of our photos, cut into nine. Slide the pieces into place."
              : `${moves} moves${won ? " · solved" : ""}`}
          </p>
        </div>
        <SoftButton onClick={() => start()}>
          <RefreshCw className="size-4" /> {order.length === 0 ? "Start" : "New photo"}
        </SoftButton>
      </div>

      {order.length > 0 && url ? (
        <div className="mt-6 flex flex-col items-center gap-4">
          <div
            className="grid w-full max-w-sm gap-1 overflow-hidden rounded-2xl bg-frost-2 p-1"
            style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
          >
            {order.map((tile, index) => {
              const isBlank = tile === TILES - 1;
              const row = Math.floor(tile / SIZE);
              const col = tile % SIZE;
              return (
                <button
                  key={index}
                  onClick={() => move(index)}
                  aria-label={`Piece ${tile + 1}`}
                  className="aspect-square cursor-pointer overflow-hidden rounded-lg transition-transform active:scale-95"
                  style={
                    isBlank && !won
                      ? { background: "rgba(255,255,255,0.35)" }
                      : {
                          backgroundImage: `url(${url})`,
                          backgroundSize: `${SIZE * 100}% ${SIZE * 100}%`,
                          backgroundPosition: `${(col / (SIZE - 1)) * 100}% ${(row / (SIZE - 1)) * 100}%`,
                        }
                  }
                />
              );
            })}
          </div>
          <div className="flex items-center gap-3">
            <p className="text-xs text-mute">Peek at the original:</p>
            {photoPath ? <Photo path={photoPath} alt="" className="size-14 rounded-xl" /> : null}
          </div>
        </div>
      ) : null}
    </Reveal>
  );
}

/* ============================ Live camera photobooth ============================ */

function CameraBooth({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const saveStrip = useSaveRow("strips");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shots, setShots] = useState<string[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [names, setNames] = useState("D & J");
  const [caption, setCaption] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    void (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setReady(true);
      } catch {
        setError("We couldn't reach the camera. Allow camera access and try again.");
      }
    })();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setReady(false);
      setError(null);
      setShots([]);
      setCount(null);
    };
  }, [open]);

  function grab(): string | null {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return null;
    const side = Math.min(video.videoWidth, video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    // Mirror so it feels like a mirror, and crop to a square.
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(
      video,
      (video.videoWidth - side) / 2,
      (video.videoHeight - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    return canvas.toDataURL("image/jpeg", 0.9);
  }

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  async function runSequence() {
    if (!ready || busy) return;
    setBusy(true);
    setShots([]);
    const taken: string[] = [];
    try {
      for (let i = 0; i < 4; i += 1) {
        for (const n of [3, 2, 1]) {
          setCount(n);
          await wait(700);
        }
        setCount(null);
        const frame = grab();
        if (frame) {
          taken.push(frame);
          setShots([...taken]);
        }
        await wait(500);
      }
    } finally {
      setCount(null);
      setBusy(false);
    }
  }

  async function saveIt() {
    if (shots.length === 0) {
      toast.error("Take some shots first");
      return;
    }
    setBusy(true);
    try {
      const paths: string[] = [];
      for (const [i, shot] of shots.entries()) {
        paths.push(await uploadDataUrl(shot, `booth-${Date.now()}-${i}.jpg`));
      }
      await saveStrip.mutateAsync({
        id: null,
        values: {
          images: paths,
          caption: caption.trim() || null,
          names: names.trim() || null,
          source: "photobooth",
          layout: "strip-4",
          made_together: true,
          strip_date: new Date().toISOString().slice(0, 10),
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["strips"] });
      toast.success("Strip saved");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save the strip");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Photobooth"
      subtitle="Four shots with a countdown, just like the real thing."
    >
      {error ? (
        <p className="text-sm text-mute">{error}</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
          <div className="relative overflow-hidden rounded-2xl bg-frost-2">
            <video
              ref={videoRef}
              playsInline
              muted
              className="aspect-square w-full object-cover"
              style={{ transform: "scaleX(-1)" }}
            />
            {count != null ? (
              <div className="absolute inset-0 grid place-items-center bg-white/25">
                <span className="font-display text-7xl text-brand-deep">{count}</span>
              </div>
            ) : null}
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2 p-3">
              <PrimaryButton
                type="button"
                onClick={() => void runSequence()}
                disabled={!ready || busy}
              >
                <Camera className="size-4" /> {shots.length > 0 ? "Again" : "Start the countdown"}
              </PrimaryButton>
            </div>
          </div>

          <div>
            <div className="rounded-2xl bg-white p-2 shadow-sm">
              {[0, 1, 2, 3].map((i) => {
                const shot = shots[i];
                return shot ? (
                  <img
                    key={i}
                    src={shot}
                    alt=""
                    className="mb-1.5 aspect-square w-full rounded-lg object-cover"
                  />
                ) : (
                  <div key={i} className="mb-1.5 aspect-square w-full rounded-lg bg-frost-2" />
                );
              })}
              <p className="pb-0.5 text-center font-display text-sm text-ink/80">{names}</p>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Caption">
          <TextInput value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} />
        </Field>
        <Field label="Names on the strip">
          <TextInput value={names} onChange={(e) => setNames(e.target.value)} maxLength={40} />
        </Field>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <SoftButton type="button" onClick={onClose}>
          Cancel
        </SoftButton>
        <PrimaryButton
          type="button"
          onClick={() => void saveIt()}
          disabled={busy || shots.length === 0}
        >
          Save strip
        </PrimaryButton>
      </div>
    </Modal>
  );
}

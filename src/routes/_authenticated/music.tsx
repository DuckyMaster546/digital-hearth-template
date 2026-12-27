import { createFileRoute } from "@tanstack/react-router";
import { hearth, pageTitle } from "@/config/hearth";
import { useState } from "react";
import { Heart, Music, Plus } from "lucide-react";
import { toast } from "sonner";
import { ByLine, EmptyState, PageHeading, PrimaryButton, Reveal } from "@/components/bits";
import { Field, FormActions, Modal, TextArea, TextInput, Toggle } from "@/components/forms";
import { useAuthorNames } from "@/lib/session";
import { useMemories, useSongs, type Song } from "@/lib/db";
import { useDeleteRow, useSaveRow } from "@/lib/mutations";
import { Select } from "@/components/forms";
import { embedUrl, parseSpotify } from "@/lib/spotify";

export const Route = createFileRoute("/_authenticated/music")({
  head: () => ({
    meta: [
      { title: pageTitle("Music") },
      { name: "description", content: hearth.description },
      { property: "og:title", content: pageTitle("Music") },
      { property: "og:description", content: hearth.description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MusicPage,
});

type Draft = {
  id?: string | undefined;
  link: string;
  title: string;
  artist: string;
  note: string;
  memory_id: string;
  is_our_song: boolean;
};

const blank = (): Draft => ({
  link: "",
  title: "",
  artist: "",
  note: "",
  memory_id: "",
  is_our_song: false,
});

function MusicPage() {
  const { data: songs, isPending } = useSongs();
  const { data: memories } = useMemories();
  const authorName = useAuthorNames();
  const save = useSaveRow("songs");
  const remove = useDeleteRow("songs");
  const [draft, setDraft] = useState<Draft | null>(null);

  const list = songs ?? [];
  const ours = list.filter((s) => s.is_our_song);
  const rest = list.filter((s) => !s.is_our_song);

  function edit(song: Song) {
    setDraft({
      id: song.id,
      link: song.spotify_url ?? "",
      title: song.title ?? "",
      artist: song.artist ?? "",
      note: song.note ?? "",
      memory_id: song.memory_id ?? "",
      is_our_song: song.is_our_song,
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const ref = parseSpotify(draft.link);
    if (!ref) {
      toast.error("Paste a Spotify song, album or playlist link");
      return;
    }
    await save.mutateAsync({
      id: draft.id ?? null,
      values: {
        title: draft.title.trim() || null,
        artist: draft.artist.trim() || null,
        spotify_url: draft.link.trim(),
        spotify_id: ref.id,
        spotify_kind: ref.kind,
        note: draft.note.trim() || null,
        memory_id: draft.memory_id || null,
        is_our_song: draft.is_our_song,
      },
    });
    toast.success(draft.id ? "Updated" : "Added to our music");
    setDraft(null);
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Our sound"
        title={
          <>
            The songs that are <span className="italic text-brand-deep">ours</span>
          </>
        }
        blurb="Paste a Spotify link and it plays right here. Sign in to Spotify in this browser for full songs."
        action={
          <PrimaryButton onClick={() => setDraft(blank())}>
            <Plus className="size-4" /> Add a song
          </PrimaryButton>
        }
      />

      {isPending ? (
        <p className="text-sm text-mute">Loading…</p>
      ) : list.length === 0 ? (
        <EmptyState
          title="No songs yet"
          hint="Open Spotify, copy a song link, and paste it here. It becomes a little player on this page."
        />
      ) : (
        <>
          {ours.length > 0 ? (
            <Reveal className="glass rounded-3xl p-6">
              <div className="flex items-center gap-2">
                <Heart className="size-4 text-brand" />
                <p className="text-[11px] uppercase tracking-[0.2em] text-brand">Our songs</p>
              </div>
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                {ours.map((song) => (
                  <SongCard key={song.id} song={song} onEdit={edit} authorName={authorName} />
                ))}
              </div>
            </Reveal>
          ) : null}

          {rest.length > 0 ? (
            <Reveal className="glass rounded-3xl p-6">
              <div className="flex items-center gap-2">
                <Music className="size-4 text-brand" />
                <p className="text-[11px] uppercase tracking-[0.2em] text-brand">
                  Everything else we've sent each other
                </p>
              </div>
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                {rest.map((song) => (
                  <SongCard key={song.id} song={song} onEdit={edit} authorName={authorName} />
                ))}
              </div>
            </Reveal>
          ) : null}
        </>
      )}

      <Modal
        open={draft != null}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit this song" : "Add a song"}
        subtitle="A Spotify link is all it needs."
      >
        {draft ? (
          <form onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Spotify link" className="sm:col-span-2">
                <TextInput
                  value={draft.link}
                  onChange={(e) => setDraft({ ...draft, link: e.target.value })}
                  placeholder="https://open.spotify.com/track/…"
                />
              </Field>
              <Field label="Song name" hint="Optional">
                <TextInput
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  maxLength={160}
                />
              </Field>
              <Field label="Artist" hint="Optional">
                <TextInput
                  value={draft.artist}
                  onChange={(e) => setDraft({ ...draft, artist: e.target.value })}
                  maxLength={160}
                />
              </Field>
              <Field label="Why this song" className="sm:col-span-2">
                <TextArea
                  value={draft.note}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                  maxLength={1000}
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
                <Toggle
                  checked={draft.is_our_song}
                  onChange={(v) => setDraft({ ...draft, is_our_song: v })}
                  label="This one is ours"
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
    </div>
  );
}

function SongCard({
  song,
  onEdit,
  authorName,
}: {
  song: Song;
  onEdit: (song: Song) => void;
  authorName: (id: string | null | undefined) => string;
}) {
  const tall = song.spotify_kind === "playlist" || song.spotify_kind === "album";
  return (
    <div>
      {song.spotify_id ? (
        <iframe
          title={song.title ?? "Spotify player"}
          src={embedUrl(song.spotify_kind, song.spotify_id)}
          height={tall ? 352 : 152}
          className="w-full rounded-2xl"
          frameBorder="0"
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        />
      ) : null}
      {song.note ? <p className="mt-3 font-display text-lg leading-snug">{song.note}</p> : null}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
        {song.title ? <span>{song.title}</span> : null}
        {song.artist ? <span>{song.artist}</span> : null}
        <ByLine name={authorName(song.created_by)} />
        <button
          onClick={() => onEdit(song)}
          className="cursor-pointer text-brand-deep hover:underline"
        >
          Edit
        </button>
      </div>
    </div>
  );
}

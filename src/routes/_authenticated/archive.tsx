import { createFileRoute } from "@tanstack/react-router";
import { pageTitle } from "@/config/hearth";
import { useState } from "react";
import { ExternalLink, Plus } from "lucide-react";
import { toast } from "sonner";
import { ByLine, Chip, EmptyState, PageHeading, PrimaryButton, Reveal } from "@/components/bits";
import { Field, FormActions, Modal, PhotoPicker, TextArea, TextInput } from "@/components/forms";
import { Photo } from "@/lib/photos";
import { useAuthorNames, useMe } from "@/lib/session";
import { useArchiveSites, useStrips, type ArchiveSite } from "@/lib/db";
import { useDeleteRow, useSaveRow } from "@/lib/mutations";
import { prettyDate } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/archive")({
  head: () => ({
    meta: [
      { title: pageTitle("Archive") },
      { name: "description", content: "Every little site and page made for us before this one." },
      { property: "og:title", content: pageTitle("Archive") },
      {
        property: "og:description",
        content: "Every little site and page made for us before this one.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ArchivePage,
});

type Draft = {
  id?: string;
  name: string;
  url: string;
  occasion: string;
  description: string;
  made_on: string;
  sort_order: string;
  thumbnail: string[];
};

function ArchivePage() {
  const { data: me } = useMe();
  const authorName = useAuthorNames();
  const { data: sites, isPending } = useArchiveSites();
  const { data: strips } = useStrips();
  const save = useSaveRow("archive_sites");
  const remove = useDeleteRow("archive_sites");
  const [draft, setDraft] = useState<Draft | null>(null);

  const blank = (): Draft => ({
    name: "",
    url: "",
    occasion: "",
    description: "",
    made_on: "",
    sort_order: String((sites?.length ?? 0) + 1),
    thumbnail: [],
  });

  function edit(site: ArchiveSite) {
    setDraft({
      id: site.id,
      name: site.name,
      url: site.url ?? "",
      occasion: site.occasion ?? "",
      description: site.description ?? "",
      made_on: site.made_on?.slice(0, 10) ?? "",
      sort_order: String(site.sort_order),
      thumbnail: site.thumbnail ? [site.thumbnail] : [],
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (draft.name.trim().length === 0) {
      toast.error("Give it a name");
      return;
    }
    await save.mutateAsync({
      id: draft.id ?? null,
      values: {
        name: draft.name.trim(),
        url: draft.url.trim() || null,
        occasion: draft.occasion.trim() || null,
        description: draft.description.trim() || null,
        made_on: draft.made_on || null,
        sort_order: Number(draft.sort_order) || 0,
        thumbnail: draft.thumbnail[0] ?? null,
        ...(draft.id ? { updated_by: me?.userId } : {}),
      },
    });
    toast.success("Saved to the archive");
    setDraft(null);
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Throwback"
        title={
          <>
            The archive, <span className="italic text-brand-deep">everything before this</span>
          </>
        }
        blurb="All the little sites, pages and surprises made for us, kept in one shelf."
        action={
          <PrimaryButton onClick={() => setDraft(blank())}>
            <Plus className="size-4" /> Add to the archive
          </PrimaryButton>
        }
      />

      {isPending ? (
        <div className="glass h-40 animate-pulse rounded-3xl" />
      ) : (sites ?? []).length === 0 ? (
        <EmptyState
          title="The shelf is empty"
          hint="Add the older websites you made — name, link, and the occasion they were for."
          action={
            <PrimaryButton onClick={() => setDraft(blank())}>Add the first one</PrimaryButton>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(sites ?? []).map((site, index) => (
            <Reveal
              key={site.id}
              delay={index * 40}
              as="article"
              className="glass overflow-hidden rounded-3xl"
            >
              <Photo
                path={site.thumbnail}
                alt={site.name}
                className="aspect-[16/10] w-full"
                fallback="No screenshot"
              />
              <div className="p-5">
                {site.occasion ? <Chip tone="warm">{site.occasion}</Chip> : null}
                <h3 className="mt-2.5 font-display text-2xl leading-tight">{site.name}</h3>
                {site.made_on ? (
                  <p className="mt-1 text-xs text-brand">Made {prettyDate(site.made_on)}</p>
                ) : null}
                {site.description ? (
                  <p className="mt-2 line-clamp-3 text-sm text-mute">{site.description}</p>
                ) : null}
                <div className="mt-4 flex items-center justify-between">
                  {site.url ? (
                    <a
                      href={site.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-deep"
                    >
                      Visit it <ExternalLink className="size-3.5" />
                    </a>
                  ) : (
                    <ByLine name={authorName(site.created_by)} />
                  )}
                  <button
                    onClick={() => edit(site)}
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

      {(strips ?? []).length > 0 ? (
        <Reveal className="glass rounded-3xl p-6">
          <p className="text-[11px] uppercase tracking-[0.2em] text-brand">Photobooth strips</p>
          <div className="mt-4 flex gap-4 overflow-x-auto pb-2">
            {(strips ?? []).map((strip) => (
              <div key={strip.id} className="w-32 shrink-0">
                <div className="rounded-2xl bg-white p-1.5 shadow-sm">
                  {strip.images.slice(0, 4).map((img) => (
                    <Photo
                      key={img}
                      path={img}
                      alt=""
                      className="mb-1 aspect-square w-full rounded-lg"
                    />
                  ))}
                </div>
                <p className="mt-2 text-center text-xs text-mute">
                  {strip.caption ?? prettyDate(strip.strip_date ?? strip.created_at)}
                </p>
              </div>
            ))}
          </div>
        </Reveal>
      ) : null}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Edit" : "Add to the archive"}
      >
        {draft ? (
          <form onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" className="sm:col-span-2">
                <TextInput
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  maxLength={140}
                />
              </Field>
              <Field label="Link" className="sm:col-span-2">
                <TextInput
                  value={draft.url}
                  onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                  placeholder="https://…"
                  maxLength={500}
                />
              </Field>
              <Field label="Occasion">
                <TextInput
                  value={draft.occasion}
                  onChange={(e) => setDraft({ ...draft, occasion: e.target.value })}
                  maxLength={80}
                  placeholder="Birthday, 6 months…"
                />
              </Field>
              <Field label="Made on">
                <TextInput
                  type="date"
                  value={draft.made_on}
                  onChange={(e) => setDraft({ ...draft, made_on: e.target.value })}
                />
              </Field>
              <Field label="What it was" className="sm:col-span-2">
                <TextArea
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  maxLength={1000}
                />
              </Field>
              <div className="sm:col-span-2">
                <PhotoPicker
                  label="Screenshot"
                  max={1}
                  value={draft.thumbnail}
                  onChange={(thumbnail) => setDraft({ ...draft, thumbnail })}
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

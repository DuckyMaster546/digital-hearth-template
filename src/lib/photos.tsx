import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const BUCKET = "photos";
const EXPIRY = 60 * 60 * 24 * 7;
const THUMB_PREFIX = "thumbs/";

function isExternal(path: string) {
  return /^(https?:|data:|blob:)/.test(path);
}

/** Deterministic thumbnail key for a stored photo (uploaded alongside the original). */
export function thumbFor(path: string | null | undefined) {
  if (!path || isExternal(path) || path.startsWith(THUMB_PREFIX)) return null;
  return `${THUMB_PREFIX}${path}`;
}

/* ---------------- signed url cache + request batching ---------------- */

type CacheEntry = { url: string; expires: number };
const memory = new Map<string, CacheEntry>();

function readStore(path: string): CacheEntry | null {
  const hit = memory.get(path);
  if (hit && hit.expires > Date.now()) return hit;
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(`pu:${path}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (!parsed?.url || parsed.expires <= Date.now()) return null;
    memory.set(path, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function writeStore(path: string, url: string) {
  const entry: CacheEntry = { url, expires: Date.now() + (EXPIRY - 3600) * 1000 };
  memory.set(path, entry);
  try {
    localStorage?.setItem(`pu:${path}`, JSON.stringify(entry));
  } catch {
    /* storage full or unavailable — memory cache still applies */
  }
}

let queue: { path: string; resolve: (url: string) => void }[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

async function flush() {
  timer = null;
  const batch = queue;
  queue = [];
  const paths = Array.from(new Set(batch.map((b) => b.path)));
  const map = new Map<string, string>();
  try {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, EXPIRY);
    for (const row of data ?? []) {
      if (row.path && row.signedUrl) {
        map.set(row.path, row.signedUrl);
        writeStore(row.path, row.signedUrl);
      }
    }
  } catch {
    /* resolved as empty below */
  }
  for (const item of batch) item.resolve(map.get(item.path) ?? "");
}

export async function signedUrl(path: string): Promise<string> {
  if (isExternal(path)) return path;
  const cached = readStore(path);
  if (cached) return cached.url;
  return new Promise<string>((resolve) => {
    queue.push({ path, resolve });
    if (!timer) timer = setTimeout(flush, 15);
  });
}

export function usePhotoUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["photo-url", path],
    enabled: !!path,
    staleTime: (EXPIRY - 3600) * 1000,
    gcTime: Infinity,
    queryFn: () => signedUrl(path as string),
  });
}

export function usePhotoUrls(paths: string[] | null | undefined) {
  const key = (paths ?? []).join("|");
  return useQuery({
    queryKey: ["photo-urls", key],
    enabled: !!paths && paths.length > 0,
    staleTime: (EXPIRY - 3600) * 1000,
    gcTime: Infinity,
    queryFn: async () => Promise.all((paths ?? []).map(signedUrl)),
  });
}

/* ---------------- uploads (downscaled original + small thumbnail) ---------------- */

async function resize(file: Blob, maxDim: number, quality: number): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    return await new Promise<Blob | null>((res) =>
      canvas.toBlob((b) => res(b), "image/jpeg", quality),
    );
  } catch {
    return null;
  }
}

/** Uploads files to the shared private bucket and returns their storage paths. */
export async function uploadPhotos(files: File[] | FileList): Promise<string[]> {
  const list = Array.from(files);
  const paths: string[] = [];
  for (const file of list) {
    const isImage = file.type.startsWith("image/");
    const main = isImage ? await resize(file, 2000, 0.85) : null;
    const body: Blob = main && main.size < file.size ? main : file;
    const ext = main && body === main ? "jpg" : (file.name.split(".").pop() ?? "jpg").toLowerCase();
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, body, {
      cacheControl: "31536000",
      upsert: false,
      contentType: body.type || file.type || "image/jpeg",
    });
    if (error) throw error;

    if (isImage) {
      const thumb = await resize(file, 480, 0.7);
      if (thumb) {
        await supabase.storage.from(BUCKET).upload(`${THUMB_PREFIX}${path}`, thumb, {
          cacheControl: "31536000",
          upsert: true,
          contentType: "image/jpeg",
        });
      }
    }
    paths.push(path);
  }
  return paths;
}

export async function uploadDataUrl(dataUrl: string, name = "strip.jpg"): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  const file = new File([blob], name, { type: blob.type || "image/jpeg" });
  const [path] = await uploadPhotos([file]);
  return path as string;
}

/** Loads an image for canvas use without tainting it (fetched as a blob first). */
export async function loadImageForCanvas(path: string): Promise<HTMLImageElement> {
  const url = await signedUrl(path);
  const blob = await (await fetch(url)).blob();
  const objectUrl = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = objectUrl;
  });
}

export function Photo({
  path,
  alt,
  className,
  imgClassName,
  fallback,
  full = false,
  priority = false,
}: {
  path: string | null | undefined;
  alt: string;
  className?: string | undefined;
  imgClassName?: string | undefined;
  fallback?: React.ReactNode;
  /** Skip the small preview and load the full-size image (lightboxes, hero art). */
  full?: boolean;
  /** Load eagerly with high priority (above-the-fold hero images). */
  priority?: boolean;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const thumb = full || thumbFailed ? null : thumbFor(path);
  const thumbQuery = usePhotoUrl(thumb);
  const thumbMissing = !thumb || (!thumbQuery.isPending && !thumbQuery.data);
  const fullQuery = usePhotoUrl(thumbMissing ? path : null);
  const url = thumb && thumbQuery.data ? thumbQuery.data : fullQuery.data;
  const isPending = thumb && !thumbMissing ? thumbQuery.isPending : fullQuery.isPending;

  if (!path) {
    return (
      <div
        className={cn(
          "grid place-items-center bg-frost-2/70 text-[10px] font-semibold uppercase tracking-[0.18em] text-mute",
          className,
        )}
      >
        {fallback ?? "No photo yet"}
      </div>
    );
  }

  return (
    <div className={cn("overflow-hidden bg-frost-2/70", className)}>
      {url && !isPending ? (
        <img
          src={url}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onError={() => {
            if (thumb) setThumbFailed(true);
          }}
          className={cn("h-full w-full object-cover", imgClassName)}
        />
      ) : (
        <div className="h-full w-full animate-pulse bg-frost-2" />
      )}
    </div>
  );
}

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Memory = Tables<"memories">;
export type TimelineEvent = Tables<"timeline_events">;
export type Place = Tables<"places">;
export type Letter = Omit<Tables<"letters">, "body">;
export type CoupleEvent = Tables<"events">;
export type Strip = Tables<"strips">;
export type GameResult = Tables<"game_results">;
export type ArchiveSite = Tables<"archive_sites">;
export type Plan = Tables<"plans">;
export type Song = Tables<"songs">;
export type Countdown = Tables<"countdowns">;

const LETTER_COLUMNS =
  "id, title, prompt, recipient, photos, unlock_date, opened_at, memory_id, created_by, created_at, updated_at";

export function useMemories() {
  return useQuery({
    queryKey: ["memories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("memories")
        .select("*")
        .order("memory_date", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useTimeline() {
  return useQuery({
    queryKey: ["timeline"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("timeline_events")
        .select("*")
        .order("event_date", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function usePlaces() {
  return useQuery({
    queryKey: ["places"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("places")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useLetters() {
  return useQuery({
    queryKey: ["letters"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("letters")
        .select(LETTER_COLUMNS)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as Letter[];
    },
  });
}

export function useEvents() {
  return useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useStrips() {
  return useQuery({
    queryKey: ["strips"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("strips")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useGameResults() {
  return useQuery({
    queryKey: ["game-results"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("game_results")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useArchiveSites() {
  return useQuery({
    queryKey: ["archive-sites"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("archive_sites")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function usePlans() {
  return useQuery({
    queryKey: ["plans"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("plans")
        .select("*")
        .order("target_date", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useSongs() {
  return useQuery({
    queryKey: ["songs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("songs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useCountdowns() {
  return useQuery({
    queryKey: ["countdowns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("countdowns")
        .select("*")
        .order("target_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("settings").select("key, value");
      if (error) throw error;
      const map: Record<string, string> = {};
      for (const row of data ?? []) if (row.value) map[row.key] = row.value;
      return map;
    },
  });
}

export async function saveSetting(key: string, value: string) {
  const { error } = await supabase.from("settings").upsert({ key, value }, { onConflict: "key" });
  if (error) throw error;
}

/** Every photo path across the shared library, newest-ish first. */
export function useAllPhotos() {
  const memories = useMemories();
  const timeline = useTimeline();
  const places = usePlaces();
  const strips = useStrips();

  const photos: { path: string; caption: string }[] = [];
  for (const m of memories.data ?? [])
    for (const p of m.photos) photos.push({ path: p, caption: m.title });
  for (const t of timeline.data ?? [])
    for (const p of t.photos) photos.push({ path: p, caption: t.title });
  for (const pl of places.data ?? [])
    for (const p of pl.photos) photos.push({ path: p, caption: pl.name });
  for (const s of strips.data ?? [])
    for (const p of s.images) photos.push({ path: p, caption: s.caption ?? "Photobooth" });

  const seen = new Set<string>();
  const unique = photos.filter((p) => (seen.has(p.path) ? false : (seen.add(p.path), true)));

  return {
    photos: unique,
    isPending: memories.isPending || timeline.isPending || places.isPending || strips.isPending,
  };
}

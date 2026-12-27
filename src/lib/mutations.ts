import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export type SharedTable =
  | "memories"
  | "timeline_events"
  | "places"
  | "letters"
  | "events"
  | "strips"
  | "game_results"
  | "archive_sites"
  | "plans"
  | "songs"
  | "countdowns";

const KEYS: Record<SharedTable, string> = {
  memories: "memories",
  timeline_events: "timeline",
  places: "places",
  letters: "letters",
  events: "events",
  strips: "strips",
  game_results: "game-results",
  archive_sites: "archive-sites",
  plans: "plans",
  songs: "songs",
  countdowns: "countdowns",
};

export function useSaveRow(table: SharedTable) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id?: string | null | undefined;
      values: Record<string, unknown>;
    }) => {
      if (id) {
        const { error } = await supabase
          .from(table)
          .update({ ...values, updated_at: new Date().toISOString() } as never)
          .eq("id", id);
        if (error) throw error;
        return id;
      }
      const { data, error } = await supabase
        .from(table)
        .insert(values as never)
        .select("id")
        .single();
      if (error) throw error;
      return (data as { id: string }).id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEYS[table]] });
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Couldn't save that");
    },
  });
}

export function useDeleteRow(table: SharedTable) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [KEYS[table]] });
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Couldn't delete that");
    },
  });
}

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { partnerName, type Person } from "@/config/hearth";

export type { Person };

export type Me = {
  userId: string;
  person: Person;
  displayName: string;
  isAdmin: boolean;
  partner: Person;
};

export const OTHER: Record<Person, Person> = { partner_a: "partner_b", partner_b: "partner_a" };

/** Display name from src/config/hearth.ts for a stored person key. */
export function personLabel(p: string | null | undefined) {
  return partnerName(p);
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    staleTime: 60_000,
    queryFn: async (): Promise<Me | null> => {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) return null;

      const [{ data: profile }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("person, display_name").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);

      const person = (profile?.person ?? "partner_b") as Person;
      return {
        userId: user.id,
        person,
        displayName: personLabel(person),
        isAdmin: (roles ?? []).some((r) => r.role === "admin"),
        partner: OTHER[person],
      };
    },
  });
}

export function useProfiles() {
  return useQuery({
    queryKey: ["profiles"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id, person, display_name");
      return data ?? [];
    },
  });
}

/** Maps a creator user id to their configured display name for the subtle authorship lines. */
export function useAuthorNames() {
  const { data: profiles } = useProfiles();
  return (userId: string | null | undefined) => {
    if (!userId) return "Someone";
    const found = (profiles ?? []).find((p) => p.id === userId);
    return found ? personLabel(found.person) : "Someone";
  };
}

/** Maps a creator user id to their stored person key ("partner_a" / "partner_b"). */
export function useAuthorPeople() {
  const { data: profiles } = useProfiles();
  return (userId: string | null | undefined): string | null => {
    if (!userId) return null;
    return (profiles ?? []).find((p) => p.id === userId)?.person ?? null;
  };
}

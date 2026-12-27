import { createFileRoute, redirect } from "@tanstack/react-router";
import { hearth, pageTitle } from "@/config/hearth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: pageTitle() },
      {
        name: "description",
        content: hearth.description,
      },
      { property: "og:title", content: pageTitle() },
      { property: "og:description", content: hearth.description },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    throw redirect({ to: data.user ? "/home" : "/auth" });
  },
  component: () => null,
});

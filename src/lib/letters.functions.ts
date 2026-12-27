import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const idSchema = z.object({ id: z.string().uuid() });

/**
 * Letter bodies are not readable through the Data API (no column grant), so a
 * scheduled letter stays sealed until its unlock date even from the recipient.
 */
export const getLetterBody = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: profile } = await supabase
      .from("profiles")
      .select("person")
      .eq("id", userId)
      .maybeSingle();
    const person = profile?.person ?? null;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: letter, error } = await supabaseAdmin
      .from("letters")
      .select("id, body, photos, recipient, created_by, unlock_date, opened_at")
      .eq("id", data.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!letter) throw new Error("That letter isn't here anymore.");

    const isSender = letter.created_by === userId;
    const isRecipient = letter.recipient === person;
    if (!isSender && !isRecipient) throw new Error("This letter isn't yours to open.");

    const locked =
      !!letter.unlock_date && new Date(letter.unlock_date).getTime() > Date.now() && !isSender;
    if (locked) throw new Error("This letter is still sealed.");

    if (isRecipient && !letter.opened_at) {
      await supabaseAdmin
        .from("letters")
        .update({ opened_at: new Date().toISOString() })
        .eq("id", letter.id);
    }

    return { body: letter.body, photos: letter.photos };
  });

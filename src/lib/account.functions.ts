import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Change the password for one of our two accounts, using the shared passphrase.
 * Public on purpose (nobody is signed in when they need this), so it is gated
 * on a secret passphrase and only ever touches an existing account.
 */
export const updateOwnPassword = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        email: z.string().trim().email().max(255),
        password: z.string().min(6).max(200),
        passphrase: z.string().trim().min(1).max(120),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const expected = process.env["PASSWORD_RESET_PASSPHRASE"];
    if (!expected) throw new Error("Password updates aren't set up.");
    if (data.passphrase.trim().toLowerCase() !== expected.trim().toLowerCase()) {
      return { ok: false as const, message: "That passphrase isn't right." };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email.trim().toLowerCase();

    const { data: list, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError) throw new Error(listError.message);

    const user = (list?.users ?? []).find((u) => (u.email ?? "").toLowerCase() === email);
    if (!user) return { ok: false as const, message: "No account with that email." };

    const { error } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      password: data.password,
    });
    if (error) return { ok: false as const, message: error.message };

    return { ok: true as const };
  });

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type PublicGift = {
  id: string;
  position: number;
  unlocked: boolean;
  title: string | null;
  imageUrl: string | null;
  whyMessage: string | null;
};

export type SurpriseState = {
  event: {
    id: string;
    title: string;
    teaser: string;
    recipient: string;
    availableFrom: string;
    available: boolean;
    introMessage: string | null;
    finalMessage: string | null;
    finalPhoto: string | null;
    answered: boolean;
    answerName: string | null;
    answerSignature: string | null;
  } | null;
  gifts: PublicGift[];
  revealed: number;
  total: number;
  canManage: boolean;
};

async function loadState(
  userId: string,
  supabase: SupabaseClient<Database>,
): Promise<SurpriseState> {
  const [{ data: profile }, { data: isAdmin }] = await Promise.all([
    supabase.from("profiles").select("person").eq("id", userId).maybeSingle(),
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
  ]);
  const person = profile?.person ?? null;
  const canManage = isAdmin === true;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { data: events } = await supabaseAdmin
    .from("surprise_events")
    .select("*")
    .eq("is_active", true)
    .order("available_from", { ascending: true });

  const event = (events ?? []).find((e) => e.recipient === person || e.created_by === userId);
  if (!event) {
    return { event: null, gifts: [], revealed: 0, total: 0, canManage };
  }

  const available = new Date(event.available_from).getTime() <= Date.now() || canManage;

  const { data: gifts } = await supabaseAdmin
    .from("surprise_gifts")
    .select("id, position, title, image_url, why_message")
    .eq("event_id", event.id)
    .order("position", { ascending: true });

  const { data: unlocks } = await supabaseAdmin
    .from("surprise_unlocks")
    .select("gift_id")
    .eq("user_id", userId);
  const unlockedIds = new Set((unlocks ?? []).map((u) => u.gift_id));

  const publicGifts: PublicGift[] = (gifts ?? []).map((g) => {
    const unlocked = unlockedIds.has(g.id);
    return {
      id: g.id,
      position: g.position,
      unlocked,
      title: unlocked ? g.title : null,
      imageUrl: unlocked ? g.image_url : null,
      whyMessage: unlocked ? g.why_message : null,
    };
  });

  const revealed = publicGifts.filter((g) => g.unlocked).length;

  return {
    event: {
      id: event.id,
      title: event.title,
      teaser: event.teaser,
      recipient: event.recipient,
      availableFrom: event.available_from,
      available,
      introMessage: available ? event.intro_message : null,
      finalMessage: available && revealed === publicGifts.length ? event.final_message : null,
      finalPhoto: available && revealed === publicGifts.length ? event.final_photo : null,
      answered: !!event.answer_signed_at,
      answerName: event.answer_name ?? null,
      answerSignature: event.answer_signature ?? null,
    },

    gifts: publicGifts,
    revealed,
    total: publicGifts.length,
    canManage,
  };
}

export const getSurpriseState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => loadState(context.userId, context.supabase as never));

export const redeemGiftCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ code: z.string().trim().min(1).max(64) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: profile }, { data: isAdmin }] = await Promise.all([
      supabase.from("profiles").select("person").eq("id", userId).maybeSingle(),
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    ]);
    const person = profile?.person ?? null;

    const { data: events } = await supabaseAdmin
      .from("surprise_events")
      .select("*")
      .eq("is_active", true)
      .order("available_from", { ascending: true });

    const event = (events ?? []).find((e) => e.recipient === person || e.created_by === userId);
    if (!event) return { ok: false as const, message: "There's nothing waiting here." };

    const open =
      new Date(event.available_from).getTime() <= Date.now() ||
      isAdmin === true ||
      event.created_by === userId;
    if (!open) return { ok: false as const, message: "This surprise isn't open yet." };

    const { data: gifts } = await supabaseAdmin
      .from("surprise_gifts")
      .select("id, code, position")
      .eq("event_id", event.id)
      .order("position", { ascending: true });

    const { data: unlocks } = await supabaseAdmin
      .from("surprise_unlocks")
      .select("gift_id")
      .eq("user_id", userId);
    const unlockedIds = new Set((unlocks ?? []).map((u) => u.gift_id));

    const normalise = (s: string) => s.trim().toLowerCase().replace(/[\s-]/g, "");
    const typed = normalise(data.code);
    const match = (gifts ?? []).find((g) => normalise(g.code) === typed);

    if (!match) {
      return { ok: false as const, message: "Hmm… that code doesn't open anything 👀" };
    }
    if (unlockedIds.has(match.id)) {
      return { ok: false as const, message: "You've already opened that one 🤍" };
    }

    await supabaseAdmin
      .from("surprise_unlocks")
      .upsert({ gift_id: match.id, user_id: userId }, { onConflict: "gift_id,user_id" });

    const state = await loadState(userId, supabase as never);
    return { ok: true as const, giftId: match.id, state };
  });

const giftInput = z.object({
  position: z.number().int().min(1),
  code: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(120),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  whyMessage: z.string().trim().max(20000).default(""),
});

/** Admin-only: create or replace the surprise event and its hidden gift contents. */
export const saveSurprise = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        id: z.string().uuid().nullable().optional(),
        title: z.string().trim().min(1).max(160),
        teaser: z.string().trim().min(1).max(200),
        introMessage: z.string().trim().max(20000).default(""),
        finalMessage: z.string().trim().max(60000).default(""),
        finalPhoto: z.string().trim().max(500).nullable().optional(),
        recipient: z.enum(["partner_a", "partner_b"]),
        availableFrom: z.string().min(4),
        isActive: z.boolean().default(true),
        gifts: z.array(giftInput).max(20),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });
    if (isAdmin !== true) throw new Error("Only the admin account can set up a surprise.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const payload = {
      title: data.title,
      teaser: data.teaser,
      intro_message: data.introMessage,
      final_message: data.finalMessage,
      final_photo: data.finalPhoto ?? null,
      recipient: data.recipient,
      available_from: new Date(data.availableFrom).toISOString(),
      is_active: data.isActive,
      created_by: userId,
      updated_by: userId,
      updated_at: new Date().toISOString(),
      // Saving/editing the surprise resets her answer so the "yes" + signature
      // has to be given again against the new version.
      answer_signed_at: null,
      answer_name: null,
      answer_signature: null,
    };

    let eventId = data.id ?? null;
    if (eventId) {
      const { error } = await supabaseAdmin
        .from("surprise_events")
        .update(payload)
        .eq("id", eventId);
      if (error) throw new Error(error.message);
    } else {
      const { data: inserted, error } = await supabaseAdmin
        .from("surprise_events")
        .insert(payload)
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      eventId = inserted.id;
    }

    await supabaseAdmin.from("surprise_gifts").delete().eq("event_id", eventId);
    if (data.gifts.length > 0) {
      const { error } = await supabaseAdmin.from("surprise_gifts").insert(
        data.gifts.map((g) => ({
          event_id: eventId,
          position: g.position,
          code: g.code,
          title: g.title,
          image_url: g.imageUrl ?? null,
          why_message: g.whyMessage,
        })),
      );
      if (error) throw new Error(error.message);
    }

    // Drop the archived closing letter too, so the next run through the surprise
    // saves the edited letter (and a fresh signature) instead of the old one.
    await supabaseAdmin.from("letters").delete().eq("title", "The asking-her-out letter");

    return { ok: true as const, id: eventId };
  });

/** Admin-only: the editable configuration, including the hidden gift contents. */
export const getSurpriseConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId, supabase } = context;
    const { data: isAdmin } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });
    if (isAdmin !== true) throw new Error("Only the admin account can see this.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: events } = await supabaseAdmin
      .from("surprise_events")
      .select("*")
      .order("available_from", { ascending: true });

    const event = (events ?? [])[0] ?? null;
    if (!event) return { event: null, gifts: [] };

    const { data: gifts } = await supabaseAdmin
      .from("surprise_gifts")
      .select("position, code, title, image_url, why_message")
      .eq("event_id", event.id)
      .order("position", { ascending: true });

    return { event, gifts: gifts ?? [] };
  });

/**
 * Once every gift is unlocked, keep the closing letter in Letters forever.
 * Idempotent: the same event only ever produces one letter.
 */
export const archiveSurpriseLetter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ eventId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: event } = await supabaseAdmin
      .from("surprise_events")
      .select("id, title, final_message, final_photo, recipient, created_by")
      .eq("id", data.eventId)
      .maybeSingle();
    if (!event) return { ok: false as const };

    const { data: gifts } = await supabaseAdmin
      .from("surprise_gifts")
      .select("id")
      .eq("event_id", event.id);
    const giftIds = (gifts ?? []).map((g) => g.id);
    if (giftIds.length === 0) return { ok: false as const };

    const { data: unlocks } = await supabaseAdmin
      .from("surprise_unlocks")
      .select("gift_id")
      .eq("user_id", userId)
      .in("gift_id", giftIds);
    if ((unlocks ?? []).length < giftIds.length) return { ok: false as const };

    const title = "The asking-her-out letter";
    const { data: existing } = await supabaseAdmin
      .from("letters")
      .select("id")
      .eq("title", title)
      .maybeSingle();
    if (existing) return { ok: true as const, id: existing.id };

    const { data: inserted, error } = await supabaseAdmin
      .from("letters")
      .insert({
        title,
        body: event.final_message ?? "",
        recipient: event.recipient,
        photos: event.final_photo ? [event.final_photo] : [],
        created_by: event.created_by,
        opened_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { ok: true as const, id: inserted.id };
  });

/** Her answer: "Yes", signed. Appended to the archived letter and kept forever. */
export const signSurpriseAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        eventId: z.string().uuid(),
        name: z.string().trim().min(1).max(80),
        signature: z.string().trim().max(500).nullable().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: event } = await supabaseAdmin
      .from("surprise_events")
      .select("id, answer_signed_at")
      .eq("id", data.eventId)
      .maybeSingle();
    if (!event) return { ok: false as const };

    const signedAt = event.answer_signed_at ?? new Date().toISOString();

    if (!event.answer_signed_at) {
      const { error } = await supabaseAdmin
        .from("surprise_events")
        .update({
          answer_signed_at: signedAt,
          answer_name: data.name,
          answer_signature: data.signature ?? null,
          updated_by: userId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", event.id);
      if (error) throw new Error(error.message);
    }

    const title = "The asking-her-out letter";
    const { data: letter } = await supabaseAdmin
      .from("letters")
      .select("id, body, photos")
      .eq("title", title)
      .maybeSingle();

    if (letter && !letter.body.includes("So — yes or no?")) {
      const stamp = new Date(signedAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const photos = data.signature
        ? Array.from(new Set([...(letter.photos ?? []), data.signature]))
        : (letter.photos ?? []);
      await supabaseAdmin
        .from("letters")
        .update({
          body: `${letter.body}\n\n— So — yes or no?\n\nYes.\n\nSigned, ${data.name} · ${stamp}`,
          photos,
        })
        .eq("id", letter.id);
    }

    return { ok: true as const, name: data.name, signedAt };
  });

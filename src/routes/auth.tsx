import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { hearth, pageTitle } from "@/config/hearth";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { AmbientField } from "@/components/Shell";
import { PrimaryButton } from "@/components/bits";
import { ThemeToggle } from "@/components/theme";

import { updateOwnPassword } from "@/lib/account.functions";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: pageTitle("Come in") },
      { name: "description", content: "Private sign in for our place." },
      { property: "og:title", content: pageTitle("Come in") },
      { property: "og:description", content: "Private sign in for our place." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const schema = z.object({
  email: z.string().trim().email("That email doesn't look right").max(255),
  password: z.string().min(6, "At least 6 characters"),
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "update">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const changePassword = useServerFn(updateOwnPassword);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/home", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    if (mode === "update" && passphrase.trim().length === 0) {
      toast.error("The secret passphrase is missing");
      return;
    }
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) throw error;
        navigate({ to: "/home", replace: true });
      } else {
        const result = await changePassword({
          data: { email: parsed.data.email, password: parsed.data.password, passphrase },
        });
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        toast.success("Password updated — coming in…");
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) {
          setMode("in");
          setPassphrase("");
          return;
        }
        navigate({ to: "/home", replace: true });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center bg-frost px-4 py-10 font-body text-ink">
      <AmbientField />
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="animate-fade-up w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-[11px] uppercase tracking-[0.32em] text-brand">Private</p>
          <h1 className="mt-3 font-display text-5xl leading-[1.02]">{hearth.siteTitle}</h1>
          <p className="mt-3 text-sm text-mute">{hearth.welcome.signInLine}</p>
        </div>

        <form onSubmit={submit} className="glass rounded-3xl p-6">
          <div className="mb-5 flex rounded-full bg-frost-2 p-1 text-sm hairline">
            {(["in", "update"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 cursor-pointer rounded-full px-3 py-1.5 transition-colors ${
                  mode === m ? "bg-white font-semibold text-brand-deep shadow-sm" : "text-mute"
                }`}
              >
                {m === "in" ? "Come in" : "Update password"}
              </button>
            ))}
          </div>

          {mode === "update" ? (
            <p className="mb-4 rounded-2xl bg-white/60 p-3 text-xs leading-relaxed text-mute hairline">
              Put in your email, the new password you want, and our secret passphrase.
            </p>
          ) : null}

          <label className="block text-[11px] uppercase tracking-[0.18em] text-mute">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="mt-1.5 w-full rounded-xl border border-line bg-white/80 px-4 py-2.5 text-sm outline-none transition focus:border-brand"
          />

          <label className="mt-4 block text-[11px] uppercase tracking-[0.18em] text-mute">
            {mode === "in" ? "Password" : "New password"}
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            className="mt-1.5 w-full rounded-xl border border-line bg-white/80 px-4 py-2.5 text-sm outline-none transition focus:border-brand"
          />

          {mode === "update" ? (
            <>
              <label className="mt-4 block text-[11px] uppercase tracking-[0.18em] text-mute">
                Secret passphrase
              </label>
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                autoComplete="off"
                className="mt-1.5 w-full rounded-xl border border-line bg-white/80 px-4 py-2.5 text-sm outline-none transition focus:border-brand"
              />
            </>
          ) : null}

          <PrimaryButton type="submit" disabled={busy} className="mt-6 w-full justify-center">
            {busy ? "One moment…" : mode === "in" ? "Come in" : "Update my password"}
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
}

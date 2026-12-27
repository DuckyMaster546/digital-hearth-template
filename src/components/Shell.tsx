import { Link, useNavigate } from "@tanstack/react-router";
import { coupleInitials, coupleNames, hearth } from "@/config/hearth";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme";

const NAV = [
  { to: "/home", label: "Home" },
  { to: "/timeline", label: "Timeline" },
  { to: "/places", label: "Places" },
  { to: "/letters", label: "Letters" },
  { to: "/us", label: "Us" },
  { to: "/future", label: "Future" },
  { to: "/music", label: "Music" },
  { to: "/games", label: "Games" },
  { to: "/archive", label: "Archive" },
  { to: "/surprise", label: "Surprise" },
] as const;

export function AmbientField() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
      <div className="animate-float-a absolute -left-24 top-[-10%] h-[520px] w-[520px] rounded-full bg-brand/20 blur-3xl" />
      <div className="animate-float-b absolute right-[-8%] top-[8%] h-[460px] w-[460px] rounded-full bg-accent/20 blur-3xl" />
      <div className="animate-drift absolute bottom-[-12%] left-[30%] h-[420px] w-[420px] rounded-full bg-frost-2/80 blur-3xl" />
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(60% 50% at 50% 0%, rgba(255,249,245,0.9), transparent 70%)",
        }}
      />
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const initial = me ? me.displayName.charAt(0) : "·";

  return (
    <div className="relative min-h-screen w-full bg-frost font-body text-ink">
      <AmbientField />
      <div className="relative mx-auto max-w-6xl px-4 py-5 sm:px-8 sm:py-6">
        <header className="glass rounded-2xl px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <Link to="/home" className="flex items-center gap-3">
              <span className="relative grid size-9 place-items-center rounded-xl bg-brand/10 hairline">
                <span className="font-display text-xl leading-none text-brand-deep">
                  {hearth.partners.partner_a.charAt(0)}
                </span>
                <span className="absolute -bottom-1 -right-1 size-3 rounded-full bg-accent outline-2 outline-white" />
              </span>
              <span className="leading-tight">
                <span className="block font-display text-lg text-ink">{coupleNames}</span>
                <span className="block text-[10px] uppercase tracking-[0.22em] text-mute">
                  {hearth.siteTitle}
                </span>
              </span>
            </Link>

            <nav className="hidden items-center gap-1 text-sm md:flex">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="rounded-lg px-3 py-1.5 text-mute transition-colors hover:text-ink"
                  activeProps={{
                    className:
                      "rounded-lg bg-white/70 px-3 py-1.5 font-medium text-brand-deep shadow-sm",
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <div className="hidden items-center gap-2 rounded-full bg-white/60 py-1 pl-1 pr-3 hairline sm:flex">
                <span className="grid size-7 place-items-center rounded-full bg-brand-deep text-[10px] font-semibold text-frost">
                  {initial}
                </span>
                <span className="text-xs leading-tight">
                  <span className="block text-[10px] text-mute">Logged in as</span>
                  <span className="block font-semibold text-ink">{me?.displayName ?? "…"}</span>
                </span>
              </div>
              <button
                onClick={signOut}
                className="hidden cursor-pointer text-xs text-mute transition-colors hover:text-brand-deep sm:block"
              >
                Log out
              </button>
              <button
                onClick={() => setOpen((v) => !v)}
                aria-label="Menu"
                className="grid size-9 cursor-pointer place-items-center rounded-xl bg-white/70 text-brand-deep hairline md:hidden"
              >
                {open ? <X className="size-4" /> : <Menu className="size-4" />}
              </button>
            </div>
          </div>

          {open ? (
            <div className="mt-3 border-t border-line/70 pt-3 md:hidden">
              <nav className="grid grid-cols-2 gap-1 text-sm">
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-3 py-2 text-mute"
                    activeProps={{
                      className: "rounded-lg bg-white/70 px-3 py-2 font-medium text-brand-deep",
                    }}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3">
                <span className="text-xs text-mute">
                  Logged in as <span className="font-semibold text-ink">{me?.displayName}</span>
                </span>
                <button onClick={signOut} className="cursor-pointer text-xs text-brand-deep">
                  Log out
                </button>
              </div>
            </div>
          ) : null}
        </header>

        <main className="mt-7">{children}</main>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 pb-4 text-[11px] text-mute">
          <p>{hearth.footerLine}</p>
          <p className="font-display text-sm text-ink/70">{coupleInitials}</p>
        </footer>
      </div>
    </div>
  );
}

export function Card({
  children,
  className,
  span,
}: {
  children: ReactNode;
  className?: string | undefined;
  span?: string | undefined;
}) {
  return <article className={cn("glass rounded-3xl", span, className)}>{children}</article>;
}

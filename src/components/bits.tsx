import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Fades / slides children in as they scroll into view. */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string | undefined;
  delay?: number | undefined;
  as?: "div" | "article" | "section" | "li" | undefined;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(true);
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const Component = Tag as "div";
  return (
    <Component
      ref={ref as never}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn("reveal", shown && "reveal-in", className)}
    >
      {children}
    </Component>
  );
}

/** Animated number that eases up to its value. */
export function CountUp({ value, className }: { value: number; className?: string | undefined }) {
  const [display, setDisplay] = useState(0);
  const previous = useRef(0);

  useEffect(() => {
    const from = previous.current;
    const to = value;
    previous.current = value;
    if (from === to) {
      setDisplay(to);
      return;
    }
    const duration = 900;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span className={cn("tabular-nums", className)}>{display.toLocaleString()}</span>;
}

export function Eyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <p className={cn("text-[10px] uppercase tracking-[0.2em] text-mute", className)}>{children}</p>
  );
}

export function Chip({
  children,
  tone = "plain",
  className,
}: {
  children: ReactNode;
  tone?: "plain" | "warm" | "brand" | undefined;
  className?: string | undefined;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px]",
        tone === "plain" && "bg-frost text-ink hairline",
        tone === "warm" && "bg-accent-soft font-medium text-brand-deep",
        tone === "brand" && "bg-brand/12 font-medium text-brand-deep",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ByLine({ name, className }: { name: string; className?: string | undefined }) {
  return <span className={cn("text-[11px] text-mute", className)}>Added by {name}</span>;
}

export function EmptyState({
  title,
  hint,
  action,
  className,
}: {
  title: string;
  hint?: string | undefined;
  action?: ReactNode;
  className?: string | undefined;
}) {
  return (
    <div className={cn("glass rounded-3xl px-6 py-12 text-center", className)}>
      <p className="font-display text-2xl leading-tight text-ink">{title}</p>
      {hint ? <p className="mx-auto mt-2 max-w-sm text-sm text-mute">{hint}</p> : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  blurb,
  action,
}: {
  eyebrow: string;
  title: ReactNode;
  blurb?: string | undefined;
  action?: ReactNode;
}) {
  return (
    <div className="animate-fade-up flex flex-wrap items-end justify-between gap-4 pb-2">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-brand">{eyebrow}</p>
        <h1 className="mt-2 font-display text-4xl leading-[1.02] sm:text-5xl">{title}</h1>
        {blurb ? <p className="mt-3 max-w-xl text-mute">{blurb}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function SoftButton({
  children,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={cn(
        "inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white/70 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({
  children,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={cn(
        "inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-deep px-5 py-2.5 text-sm font-semibold text-frost transition-colors hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      {children}
    </button>
  );
}

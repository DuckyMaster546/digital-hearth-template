import { useEffect, useRef, useState, type ReactNode } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Photo, uploadPhotos } from "@/lib/photos";
import { cn } from "@/lib/utils";
import { PrimaryButton, SoftButton } from "./bits";

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string | undefined;
  children: ReactNode;
  wide?: boolean | undefined;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/25 px-3 py-8 backdrop-blur-sm">
      <div
        className={cn(
          "animate-fade-up glass-solid w-full rounded-3xl p-6",
          wide ? "max-w-3xl" : "max-w-xl",
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl leading-tight">{title}</h2>
            {subtitle ? <p className="mt-1 text-sm text-mute">{subtitle}</p> : null}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 cursor-pointer place-items-center rounded-full bg-frost text-mute hairline hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="text-[11px] uppercase tracking-[0.18em] text-mute">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint ? <span className="mt-1 block text-[11px] text-mute">{hint}</span> : null}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-line bg-white/80 px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-mute/70 focus:border-brand";

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(inputClass, "min-h-28 resize-y", props.className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputClass, "cursor-pointer", props.className)} />;
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex cursor-pointer items-center gap-2.5 text-sm text-ink"
    >
      <span
        className={cn(
          "relative h-5 w-9 rounded-full transition-colors",
          checked ? "bg-brand-deep" : "bg-line",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-4 rounded-full bg-white transition-all",
            checked ? "left-4.5" : "left-0.5",
          )}
        />
      </span>
      {label}
    </button>
  );
}

export function PhotoPicker({
  value,
  onChange,
  label = "Photos",
  max = 12,
}: {
  value: string[];
  onChange: (paths: string[]) => void;
  label?: string | undefined;
  max?: number | undefined;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    try {
      const paths = await uploadPhotos(files);
      onChange([...value, ...paths].slice(0, max));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="text-[11px] uppercase tracking-[0.18em] text-mute">{label}</span>
      <div className="mt-2 flex flex-wrap gap-2">
        {value.map((path) => (
          <div key={path} className="relative">
            <Photo path={path} alt="" className="size-20 rounded-xl hairline" />
            <button
              type="button"
              onClick={() => onChange(value.filter((p) => p !== path))}
              aria-label="Remove photo"
              className="absolute -right-1.5 -top-1.5 grid size-5 cursor-pointer place-items-center rounded-full bg-ink text-frost"
            >
              <X className="size-3" />
            </button>
          </div>
        ))}
        {value.length < max ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="grid size-20 cursor-pointer place-items-center rounded-xl border border-dashed border-line bg-white/60 text-mute transition-colors hover:border-brand hover:text-brand-deep"
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          </button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => pick(e.target.files)}
      />
    </div>
  );
}

export function FormActions({
  onCancel,
  saving,
  saveLabel = "Save",
  onDelete,
}: {
  onCancel: () => void;
  saving?: boolean | undefined;
  saveLabel?: string | undefined;
  onDelete?: (() => void) | undefined;
}) {
  return (
    <div className="mt-6 flex items-center justify-between gap-3">
      {onDelete ? (
        <button
          type="button"
          onClick={onDelete}
          className="cursor-pointer text-xs text-mute transition-colors hover:text-destructive"
        >
          Delete
        </button>
      ) : (
        <span />
      )}
      <div className="flex gap-2">
        <SoftButton type="button" onClick={onCancel}>
          Cancel
        </SoftButton>
        <PrimaryButton type="submit" disabled={saving}>
          {saving ? "Saving…" : saveLabel}
        </PrimaryButton>
      </div>
    </div>
  );
}

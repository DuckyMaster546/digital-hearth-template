import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { hearth } from "@/config/hearth";

export const DEFAULT_START_DATE = hearth.anniversaryDate;

export function startDateFrom(settings: Record<string, string> | undefined) {
  const raw = settings?.["relationship_start"];
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : DEFAULT_START_DATE;
}

export function daysTogether(startISO: string, today = new Date()) {
  return Math.max(0, differenceInCalendarDays(today, parseISO(startISO)));
}

export function nextAnniversary(startISO: string, today = new Date()) {
  const start = parseISO(startISO);
  const candidate = new Date(today.getFullYear(), start.getMonth(), start.getDate());
  if (differenceInCalendarDays(candidate, today) < 0) {
    candidate.setFullYear(candidate.getFullYear() + 1);
  }
  return {
    date: candidate,
    daysUntil: differenceInCalendarDays(candidate, today),
    yearNumber: candidate.getFullYear() - start.getFullYear(),
  };
}

export function prettyDate(value: string | null | undefined) {
  if (!value) return "";
  try {
    return format(parseISO(value.slice(0, 10)), "d MMMM yyyy");
  } catch {
    return value;
  }
}

export function shortDate(value: string | null | undefined) {
  if (!value) return "";
  try {
    return format(parseISO(value.slice(0, 10)), "d MMM yyyy");
  } catch {
    return value;
  }
}

export function isSameDayOfYear(value: string | null | undefined, today = new Date()) {
  if (!value) return false;
  const d = parseISO(value.slice(0, 10));
  return d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
}

export function formatDuration(ms: number) {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Deterministic-per-day pick so "random" cards feel like a daily discovery. */
export function dailyPick<T>(items: T[], salt = 0): T | undefined {
  if (items.length === 0) return undefined;
  const today = new Date();
  const seed = today.getFullYear() * 1000 + today.getMonth() * 40 + today.getDate() + salt * 7;
  return items[seed % items.length];
}

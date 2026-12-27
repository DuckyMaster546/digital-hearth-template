/**
 * Digital Hearth — customization
 * ------------------------------------------------------------------
 * Edit THIS file to make the site yours. Names, titles and copy here
 * flow into the page titles, sign-in screen, navigation, letters,
 * surprises and the footer.
 *
 * The two people are stored in the database as "partner_a" (the admin
 * account) and "partner_b". Only the display names below change what
 * visitors see, so you never have to touch the database to rename them.
 */

export type Person = "partner_a" | "partner_b";

export const hearth = {
  /** Shown in the browser tab, the sign-in screen and link previews. */
  siteTitle: "Our Digital Hearth",

  /** Short description used for page metadata. */
  description:
    "A private digital home for two: memories, timeline, places, letters and everything we make together.",

  /** The two accounts. partner_a is the admin (can set up surprises). */
  partners: {
    partner_a: "Alex",
    partner_b: "Sam",
  } satisfies Record<Person, string>,

  /**
   * Fallback "together since" date (YYYY-MM-DD), used until one is saved
   * from the Us page. The example seed uses the same date.
   */
  anniversaryDate: "2024-01-01",

  /** Copy on the sign-in screen and the home page. */
  welcome: {
    signInLine: "Everything between the two of you lives behind this door.",
    homeTitle: "Our hearth,",
    homeTitleAccent: "still being written",
    homeBody:
      "Every memory, letter, place and small silly thing between us — kept somewhere only the two of us can go.",
  },

  /** Small line in the footer. */
  footerLine: "This isn't a website about us. It's our place.",

  /** Theme accent colours (any CSS colour). */
  theme: {
    accent: "#d48c8c",
    accentDeep: "#8b4a4a",
  },
} as const;

/** "Alex & Sam" */
export const coupleNames = `${hearth.partners.partner_a} & ${hearth.partners.partner_b}`;

/** "A & S" */
export const coupleInitials = `${hearth.partners.partner_a.charAt(0)} & ${hearth.partners.partner_b.charAt(0)}`;

/** Browser-tab title, e.g. "Letters — Our Digital Hearth". */
export function pageTitle(page?: string) {
  return page ? `${page} — ${hearth.siteTitle}` : hearth.siteTitle;
}

/** Display name for a stored person key. */
export function partnerName(person: string | null | undefined) {
  if (person === "partner_a" || person === "partner_b") return hearth.partners[person];
  return "Someone";
}

/** CSS variables that apply the configured accent colours. */
export const themeCss = `:root{--brand:${hearth.theme.accent};--ring:${hearth.theme.accent};--brand-deep:${hearth.theme.accentDeep};--primary:${hearth.theme.accentDeep};}`;

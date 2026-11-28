// Deployment-level settings. The farm's own name, logo and colours come from
// the `farms` table; this is only the name of the app itself, used before
// anyone signs in (browser tab, install prompt, login page).
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Farm Manager";
/** The platform's own logo mark (public path or https address). */
export const APP_LOGO = process.env.NEXT_PUBLIC_APP_LOGO?.trim() || "/brand/logo-mark.png";
/**
 * The logo for screens. The built-in Oak Path mark also exists as a vector
 * (SVG) that stays sharp at any size; emails keep using APP_LOGO (PNG),
 * because many email apps don't show SVG.
 */
export const APP_LOGO_SHARP = APP_LOGO === "/brand/logo-mark.png" ? "/brand/logo-mark.svg" : APP_LOGO;
/**
 * True when the logo mark is itself the first letter of the name, as in the
 * Oak Path wordmark where the sun circle is the "O" of "Oak Path Farms". The
 * name is then written as the mark followed by "ak Path Farms", never
 * "mark + Oak Path Farms". Set NEXT_PUBLIC_APP_LOGO_IS_FIRST_LETTER to true or
 * false to override; by default it is on for the built-in mark and a name
 * starting with O.
 */
export const APP_LOGO_IS_FIRST_LETTER =
  (process.env.NEXT_PUBLIC_APP_LOGO_IS_FIRST_LETTER ?? "").trim() !== ""
    ? process.env.NEXT_PUBLIC_APP_LOGO_IS_FIRST_LETTER?.trim() === "true"
    : APP_LOGO === "/brand/logo-mark.png" && /^o/i.test(APP_NAME);
/** What is written after the mark: the name, minus its first letter when the mark is that letter. */
export const APP_NAME_AFTER_LOGO = APP_LOGO_IS_FIRST_LETTER ? APP_NAME.slice(1) : APP_NAME;
export const APP_DESCRIPTION = "Record stock, sales, expenses and work, and see how the farm is doing.";

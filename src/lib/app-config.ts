// Deployment-level settings. The farm's own name, logo and colours come from
// the `farms` table; this is only the name of the app itself, used before
// anyone signs in (browser tab, install prompt, login page).
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Farm Manager";
/** The platform's own logo mark (public path or https address). */
export const APP_LOGO = process.env.NEXT_PUBLIC_APP_LOGO?.trim() || "/brand/logo-mark.png";
export const APP_DESCRIPTION = "Record stock, sales, expenses and work, and see how the farm is doing.";

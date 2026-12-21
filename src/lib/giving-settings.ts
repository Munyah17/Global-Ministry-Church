// site_settings keys for the giving details shown on /donate — shared by the
// donate page (reads), the admin payments form and the upsert server action.
// Blank values fall back to the built-in defaults in src/lib/site.ts.
export const GIVING_SETTING_KEYS = [
  "bank_name",
  "bank_account_name",
  "bank_account_number",
  "bank_branch",
  "bank_swift",
  "pop_whatsapp",
  "pop_email",
  "pop_note",
] as const;

// Create member-portal logins for the leadership/team roster.
// Emails: <firstname>@talithacumiglobalmin.org, one shared temporary password,
// must_change_password flag in auth metadata → forced change on first login.
// Run: node scripts/create-leader-accounts.mjs
//
// NOTE: staff/team management in the admin dashboard is super-admin-only, so this
// script (service role key) is the bootstrap path for staff accounts. However the
// private.protect_super_admin trigger blocks granting super_admin or the
// super_admin_eligible flag through ANY client — including the service key. To seat
// a super admin you must deliberately drop the trigger in the SQL editor first,
// run this script (or update the row), then re-create the trigger from
// supabase/schema.sql. Never leave the trigger dropped.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DOMAIN = "talithacumiglobalmin.org";
const TEMP_PASSWORD = env.PORTAL_TEMP_PASSWORD || process.argv[2];
if (!TEMP_PASSWORD) {
  console.error("Set PORTAL_TEMP_PASSWORD in .env.local (or pass it as an argument).");
  process.exit(1);
}

// Fallback roster — matches site.ts leadership + department heads/deputies.
const SITE_PEOPLE = [
  "Apostle Karene Chingwanangwana",
  "Elder Phionah",
  "WOG Laura Rwodzi",
  "Teacher Jabulani",
  "Teacher Rose",
  "MOG Matthew",
  "Pastor Xoli",
  "Pastor Angela Mukuna",
  "Evangelist Esther Shonhiwa",
  "Apostle Ococo",
  "Prophetess Vivian",
  "Pastor Margaret",
  "Prophetess Trinidad",
  "Pastor Thoko",
  "Evangelist Nokuthula",
  "Evangelist Winnie",
];

const TITLE =
  /^(apostle|prophetess|prophet|pastor|elder|teacher|evangelist|wog|mog|bishop|rev|dr|deaconess|deacon|minister|mr|mrs|ms)\.?\s+/i;

// Apostle Karene is the founder — a protected super_admin. Additional
// protected seats (such as the ministry administrator) require deliberate SQL.
// Everyone else on the leadership/team roster is an admin.
const SUPER_ADMIN = "Apostle Karene Chingwanangwana";
const roleFor = (name) => (name === SUPER_ADMIN ? "super_admin" : "admin");

const firstName = (name) =>
  name
    .replace(TITLE, "")
    .trim()
    .split(/\s+/)[0]
    .toLowerCase()
    .replace(/[^a-z]/g, "");

// Pull names from the leaders table too (it may hold newer roster edits).
let names = [...SITE_PEOPLE];
const { data: leaders, error: leadersErr } = await sb.from("leaders").select("name");
if (!leadersErr && leaders?.length) names = [...names, ...leaders.map((l) => l.name)];
names = [...new Set(names.filter(Boolean))];

const used = new Set();
for (const name of names) {
  const local = firstName(name);
  if (!local || used.has(local)) {
    console.log("SKIP  (no/duplicate first name)", name);
    continue;
  }
  used.add(local);
  const email = `${local}@${DOMAIN}`;

  const { data, error } = await sb.auth.admin.createUser({
    email,
    password: TEMP_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: name },
    app_metadata: { must_change_password: true },
  });
  if (error) {
    // Account exists — still ensure the profile carries the right role.
    const { error: upErr } = await sb
      .from("profiles")
      .update({ role: roleFor(name), is_admin: true, full_name: name, username: local })
      .eq("email", email);
    console.log(upErr ? "ROLE-ERR " : "UPDATED ", email, `→ ${roleFor(name)}`, `(${name})`, upErr?.message ?? "");
    continue;
  }
  const { error: pErr } = await sb.from("profiles").upsert({
    id: data.user.id,
    email,
    full_name: name,
    username: local,
    role: roleFor(name),
    is_admin: true,
  });
  console.log(pErr ? "PROFILE-ERR" : "OK      ", email, `→ ${roleFor(name)}`, pErr?.message ?? "");
}
console.log("Done.");

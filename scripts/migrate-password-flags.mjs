// One-time migration: move legacy user_metadata.must_change_password flags into
// server-controlled app_metadata, then remove the user-editable legacy flag.
// Run with the project env loaded: node scripts/migrate-password-flags.mjs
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

if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in .env.local");
  process.exit(1);
}

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let migrated = 0;
let scanned = 0;
for (let page = 1; ; page += 1) {
  const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) {
    console.error(error.message);
    process.exit(1);
  }
  const users = data?.users ?? [];
  if (users.length === 0) break;

  for (const user of users) {
    scanned += 1;
    const hasLegacyKey = Object.prototype.hasOwnProperty.call(
      user.user_metadata ?? {},
      "must_change_password"
    );
    if (!hasLegacyKey) continue;
    const userMetadata = { ...(user.user_metadata ?? {}) };
    userMetadata.must_change_password = null;
    const appMetadata = { ...(user.app_metadata ?? {}) };
    if (user.user_metadata?.must_change_password === true) appMetadata.must_change_password = true;
    const { error: updateError } = await sb.auth.admin.updateUserById(user.id, {
      user_metadata: userMetadata,
      app_metadata: appMetadata,
    });
    if (updateError) {
      console.error("ERR", user.id, updateError.message);
    } else {
      migrated += 1;
      console.log("MIGRATED", user.id);
    }
  }

  if (users.length < 1000) break;
}

console.log(`Done. Scanned ${scanned}; migrated ${migrated}.`);

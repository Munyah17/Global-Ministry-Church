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

let lines = [];
try {
  lines = readFileSync("content/enquiries.jsonl", "utf8").split("\n").filter(Boolean);
} catch {
  console.log("No content/enquiries.jsonl file found; nothing to migrate.");
  process.exit(0);
}

const rows = lines.map((line) => {
  const e = JSON.parse(line);
  return {
    id: e.id,
    name: e.name,
    email: e.email,
    phone: e.phone ?? "",
    subject: e.subject ?? "General enquiry",
    message: e.message,
    emailed: Boolean(e.emailed),
    received_at: e.receivedAt,
  };
});

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const { error } = await sb.from("enquiries").upsert(rows, { onConflict: "id" });
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`Migrated ${rows.length} enquiries. Keep or archive the JSONL file manually after verifying the admin list.`);

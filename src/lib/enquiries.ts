import fs from "node:fs";
import path from "node:path";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  receivedAt: string;
  emailed: boolean;
  status?: string;
  assignedTo?: string | null;
  resolutionNotes?: string;
  storage?: "database" | "file";
};

const FILE = path.join(process.cwd(), "content", "enquiries.jsonl");

type DbEnquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  received_at: string;
  emailed: boolean;
  status: string;
  assigned_to: string | null;
  resolution_notes: string | null;
};

function fromDb(row: DbEnquiry): Enquiry {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? "",
    subject: row.subject,
    message: row.message,
    receivedAt: row.received_at,
    emailed: row.emailed,
    status: row.status,
    assignedTo: row.assigned_to,
    resolutionNotes: row.resolution_notes ?? "",
    storage: "database",
  };
}

function saveEnquiryFile(e: Enquiry) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.appendFileSync(FILE, JSON.stringify(e) + "\n");
    return true;
  } catch {
    return false; // read-only filesystem (e.g. serverless) — email still goes out
  }
}

function getEnquiriesFile(): Enquiry[] {
  try {
    return fs
      .readFileSync(FILE, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => ({ ...(JSON.parse(l) as Enquiry), storage: "file" as const }))
      .reverse();
  } catch {
    return [];
  }
}

export async function saveEnquiry(e: Enquiry) {
  if (!serviceConfigured()) return saveEnquiryFile(e);
  try {
    const { error } = await createServiceSupabase().from("enquiries").insert({
      id: e.id,
      name: e.name,
      email: e.email,
      phone: e.phone ?? "",
      subject: e.subject,
      message: e.message,
      received_at: e.receivedAt,
      emailed: e.emailed,
    });
    if (!error) return true;
    console.error("Enquiry database save failed:", error.message);
    return saveEnquiryFile(e);
  } catch (error) {
    console.error("Enquiry database save failed:", error);
    return saveEnquiryFile(e);
  }
}

export async function getEnquiries(): Promise<Enquiry[]> {
  if (!serviceConfigured()) return getEnquiriesFile();
  try {
    const { data, error } = await createServiceSupabase()
      .from("enquiries")
      .select("id,name,email,phone,subject,message,received_at,emailed,status,assigned_to,resolution_notes")
      .order("received_at", { ascending: false })
      .limit(500);
    if (!error) {
      const dbRows = ((data ?? []) as DbEnquiry[]).map(fromDb);
      const dbIds = new Set(dbRows.map((row) => row.id));
      const legacyRows = getEnquiriesFile().filter((row) => !dbIds.has(row.id));
      return [...dbRows, ...legacyRows].sort(
        (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
      );
    }
    if (error.code === "42P01" || error.message.includes("schema cache")) return getEnquiriesFile();
    console.error("Enquiry database read failed:", error.message);
    return [];
  } catch (error) {
    console.error("Enquiry database read failed:", error);
    return [];
  }
}

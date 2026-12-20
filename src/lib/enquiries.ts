import fs from "node:fs";
import path from "node:path";

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  receivedAt: string;
  emailed: boolean;
};

const FILE = path.join(process.cwd(), "content", "enquiries.jsonl");

export function saveEnquiry(e: Enquiry) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.appendFileSync(FILE, JSON.stringify(e) + "\n");
    return true;
  } catch {
    return false; // read-only filesystem (e.g. serverless) — email still goes out
  }
}

export function getEnquiries(): Enquiry[] {
  try {
    return fs
      .readFileSync(FILE, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l) as Enquiry)
      .reverse();
  } catch {
    return [];
  }
}

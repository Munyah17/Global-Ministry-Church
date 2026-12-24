import fs from "node:fs";
import path from "node:path";
import { cache } from "react";

// Resolves portraits dropped into public/leaders/. Files are matched by
// slugified name — e.g. "Apostle Ococo" → apostle-ococo.(jpg|png|…). A file
// may carry extra name parts (apostle-karene-chingwanangwana.jpg matches
// "Apostle Karene" too). SERVER-SIDE only — imported by server components.

const DIR = path.join(process.cwd(), "public", "leaders");

const IMAGE_EXT = /\.(jpe?g|png|webp|avif|gif)$/i;

function slug(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const leaderFiles = cache((): string[] => {
  try {
    return fs.readdirSync(DIR).filter((f) => IMAGE_EXT.test(f));
  } catch {
    return [];
  }
});

export function peoplePhotoSrc(name: string): string | null {
  const s = slug(name);
  if (!s) return null;
  const files = leaderFiles();
  const exact = files.find((f) => slug(f.replace(IMAGE_EXT, "")) === s);
  if (exact) return `/leaders/${exact}`;
  const longer = files.find((f) => slug(f.replace(IMAGE_EXT, "")).startsWith(s + "-"));
  if (longer) return `/leaders/${longer}`;
  const shorter = files.find((f) => s.startsWith(slug(f.replace(IMAGE_EXT, "")) + "-"));
  if (shorter) return `/leaders/${shorter}`;
  // Loose last resort: "pastor-xolile.jpg" should still match "Pastor Xoli".
  const loose = files.find((f) => slug(f.replace(IMAGE_EXT, "")).startsWith(s));
  return loose ? `/leaders/${loose}` : null;
}

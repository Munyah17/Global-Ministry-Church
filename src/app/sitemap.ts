import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/posts";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/about", "/ministries", "/news", "/contact", "/donate"].map((p) => ({
    url: `${site.url}${p}`,
    lastModified: new Date(),
  }));
  const posts = getPosts().map((p) => ({
    url: `${site.url}/news/${p.slug}`,
    lastModified: new Date(p.date),
  }));
  return [...pages, ...posts];
}

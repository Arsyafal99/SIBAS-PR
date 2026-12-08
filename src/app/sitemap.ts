
import type { MetadataRoute } from "next";

const siteUrl = "https://bank-sampah-pinang-ranti.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/informasi`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/laporan`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];
}

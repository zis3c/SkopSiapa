import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SkopSiapa",
    short_name: "SkopSiapa",
    description:
      "Task and role routing assistant for Persatuan STEM USAS (Sem 1 2026/2027).",
    start_url: "/",
    display: "standalone",
    background_color: "#181816",
    theme_color: "#181816",
    icons: [
      {
        src: "/stem-logo.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/stem-logo.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

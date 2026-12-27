import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "QARICA",
    short_name: "QARICA",
    description: "Nền tảng quản trị chất lượng & cải tiến: kế hoạch, chỉ số, giám sát, sự cố, rủi ro và CAPA.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#ffffff",
    theme_color: "#0b1e46",
    lang: "vi",
    icons: [
      { src: "/icons/qarica-q-192.png?v=7", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/qarica-q-512.png?v=7", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/qarica-q-maskable-192.png?v=7", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/qarica-q-maskable-512.png?v=7", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

import type { NextConfig } from "next";

import { sagaQueryKeys, storyQueryKeys } from "./lib/catalog-params";

// One rule per key: multiple conditions on a single rule would require every filter.
const catalogs = ["historias", "autoras", "sagas"];
const nextConfig: NextConfig = {
  // Each page can query several Notion sources. Avoid bursts of eight pages per worker.
  experimental: { staticGenerationMaxConcurrency: 1 },
  allowedDevOrigins: ["127.0.0.1"],
  rewrites() {
    return {
      beforeFiles: catalogs.flatMap((catalog) => {
        const keys = catalog === "historias" ? ["page", ...storyQueryKeys]
          : catalog === "sagas" ? ["page", ...sagaQueryKeys] : ["page"];
        return keys.map((key) => ({
          source: `/${catalog}`,
          has: [{ type: "query" as const, key, value: ".*" }],
          destination: `/${catalog}/listado/consulta`,
        }));
      }),
      afterFiles: [],
      fallback: [],
    };
  },
  redirects() {
    // Preserve legacy list URLs independently of Notion's canonical Ruta field.
    const listRedirects = [
      "libros-parecidos-a-credence",
      "mafia-romance-en-espanol",
      "reverse-harem-en-espanol",
    ].map((slug) => ({
      source: `/${slug}`,
      destination: `/listas/${slug}`,
      permanent: true,
    }));

    return [
      ...listRedirects,
      // Redirects precede rewrites. Keep the internal render targets out of search results.
      ...catalogs.map((catalog) => ({
        source: `/${catalog}/listado/consulta`,
        destination: `/${catalog}`,
        permanent: true,
      })),
      {
        source: "/:path*/opengraph-image",
        destination: "/images/batreads-social.png",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

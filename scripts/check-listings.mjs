import { readFileSync } from "node:fs";

// Check effective ISR intervals, including fetches in shared layouts and boundaries.
const { routes } = JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8"));
const catalogs = ["/historias", "/autoras", "/sagas", "/listas"];

function checkInterval(path, seconds) {
  const ttl = routes[path]?.initialRevalidateSeconds;
  if (ttl !== seconds) {
    throw new Error(`${path} debe usar ISR de ${seconds} s. Valor obtenido: ${ttl}`);
  }
}

for (const path of ["/", "/sitemap.xml", ...catalogs]) checkInterval(path, 21600);
for (const path of ["/apoya", "/politica-de-cookies", "/condiciones-y-aviso-legal"]) {
  checkInterval(path, 86400);
}

const detailRoutes = new Set(catalogs.map((path) => `${path}/[slug]`));
for (const [path, entry] of Object.entries(routes)) {
  if (detailRoutes.has(entry.srcRoute)) checkInterval(path, 21600);
}

for (const path of ["/historias", "/autoras", "/sagas"]) {
  if (routes[`${path}/listado/consulta`]) {
    throw new Error(`Las consultas de ${path} deben ser dinámicas`);
  }
}

import { readFileSync } from "node:fs";

// Check the effective ISR interval, including fetches in shared layouts and boundaries.
const { routes } = JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8"));
for (const path of ["/historias", "/autoras", "/sagas"]) {
  const ttl = routes[path]?.initialRevalidateSeconds;
  if (ttl !== 14400) {
    throw new Error(`${path} debe usar ISR de 14400 s. Valor obtenido: ${ttl}`);
  }
  if (routes[`${path}/listado/consulta`]) {
    throw new Error(`Las consultas de ${path} deben ser dinámicas`);
  }
}

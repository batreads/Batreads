export const filterKeys = ["subgenre", "tropes", "relationship", "rhythm", "dark", "spicy", "toxicity", "violence", "plot"] as const;
export const storyQueryKeys = [...filterKeys, "mood", "trope", "wattpad", "kindle-unlimited", "sort"] as const;
export const sagaQueryKeys = ["q", "estado", "lectura", "orden"] as const;

export type CatalogQuery = Record<string, string | string[] | undefined>;

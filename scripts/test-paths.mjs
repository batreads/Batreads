import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

// Mirror the app's TypeScript alias and extension lookup for the Node test runner.
const root = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const local = specifier.startsWith("@/") ? new URL(specifier.slice(2), root)
      : specifier.startsWith(".") && context.parentURL ? new URL(specifier, context.parentURL) : null;
    if (local?.href.startsWith(root.href) && !local.href.includes("/node_modules/")) {
      for (const suffix of [".ts", "/index.ts"]) {
        const candidate = new URL(local.href + suffix);
        if (existsSync(candidate)) return nextResolve(candidate.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

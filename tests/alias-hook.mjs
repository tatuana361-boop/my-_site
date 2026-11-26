import { existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

function withExtension(base) {
  const direct = [".ts", ".tsx", ".js", ".mjs", ".cjs"].map((ext) => base + ext).find((item) => existsSync(item));
  if (direct) return direct;
  if (existsSync(base) && statSync(base).isDirectory()) {
    return [".ts", ".tsx", ".js"].map((ext) => join(base, `index${ext}`)).find((item) => existsSync(item));
  }
  return undefined;
}

export async function resolve(specifier, context, nextResolve) {
  const parent = context.parentURL ? fileURLToPath(context.parentURL) : "";
  const inProject = parent.startsWith(root) && !parent.includes("node_modules");

  if (specifier.startsWith("@/")) {
    const file = withExtension(join(root, specifier.slice(2)));
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
  }

  if (inProject && (specifier.startsWith("./") || specifier.startsWith("../")) && !/\.[a-z]+$/i.test(specifier)) {
    const file = withExtension(join(dirname(parent), specifier));
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
  }

  return nextResolve(specifier, context);
}

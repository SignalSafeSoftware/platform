/** Node-only artifact imports exercise browser ESM while browser builds own CSS rendering. */
export async function load(url, context, nextLoad) {
  if (url.endsWith(".css")) return { format: "module", source: "export {};", shortCircuit: true };
  return nextLoad(url, context);
}

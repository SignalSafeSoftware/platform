import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
const workspace = fileURLToPath(new URL("../typescript/", import.meta.url));
const source = fileURLToPath(new URL("../typescript/src/", import.meta.url));
const target = fileURLToPath(new URL("../typescript/dist/", import.meta.url));
rmSync(target, { recursive: true, force: true });
execFileSync(
  process.execPath,
  [
    fileURLToPath(new URL("../typescript/node_modules/typescript/bin/tsc", import.meta.url)),
    "-p",
    workspace + "tsconfig.json",
  ],
  { stdio: "inherit" },
);
mkdirSync(target, { recursive: true });
for (const name of readdirSync(source)) {
  if (name.endsWith(".css") || name.endsWith(".d.ts")) copyFileSync(source + name, target + name);
}

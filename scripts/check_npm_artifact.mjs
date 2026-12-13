import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const npmCli = realpathSync(join(dirname(process.execPath), "npm"));
const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = mkdtempSync(join(tmpdir(), "platform-core-artifact-"));
try {
  const [packed] = JSON.parse(
    execFileSync(
      process.execPath,
      [
        npmCli,
        "pack",
        "--json",
        "--ignore-scripts",
        "--pack-destination",
        temporary,
        "--workspace",
        "@signalsafe/platform-core",
      ],
      { encoding: "utf8", cwd: root },
    ),
  );
  if (packed.files.some((file) => file.path.startsWith("src/") || file.path.endsWith(".py")))
    throw new Error("Artifact contains wrong-language/source files");
  if (!packed.files.some((file) => file.path.endsWith(".d.ts")))
    throw new Error("Missing declarations");
  const manifest = JSON.parse(readFileSync(join(root, "typescript/package.json"), "utf8"));
  if (!manifest.exports || Object.keys(manifest.exports).length === 0)
    throw new Error("Missing exports");
  console.log("Packed artifact boundaries and public export declarations passed");
} finally {
  rmSync(temporary, { recursive: true, force: true });
}

import assert from "node:assert/strict";
import process from "node:process";
import console from "node:console";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const npmLocation =
  process.platform === "win32"
    ? "node_modules/npm/bin/npm-cli.js"
    : "../lib/node_modules/npm/bin/npm-cli.js";
const npmCli = resolve(dirname(process.execPath), npmLocation);
assert.ok(statSync(npmCli).isFile(), "The active Node installation must include npm");
const temporary = mkdtempSync(join(tmpdir(), "platform-react-artifact-"));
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
        "@signalsafe/platform-react",
      ],
      { encoding: "utf8", cwd: root },
    ),
  );
  assert.ok(
    !packed.files.some((file) => file.path.startsWith("src/") || file.path.endsWith(".py")),
    "Artifact contains wrong-language/source files",
  );
  assert.ok(
    packed.files.some((file) => file.path.endsWith(".d.ts")),
    "Missing declarations",
  );
  const manifest = JSON.parse(readFileSync(join(root, "typescript/package.json"), "utf8"));
  assert.ok(manifest.exports && Object.keys(manifest.exports).length, "Missing exports");
  assert.ok(
    !("./companies" in manifest.exports) &&
      !packed.files.some((file) => /CompanyForm/.test(file.path)),
    "Company presentation must be administration-owned",
  );
  // A normal clean install exercises npm's actual peer parser and resolver.
  // Hoisted/symlinked source dependencies cannot detect invalid published ranges.
  const dependencies = {
    "@signalsafe/platform-react": `file:${join(temporary, packed.filename)}`,
    react: "18.3.1",
    "react-dom": "18.3.1",
    "react-bootstrap": "2.10.10",
    "@signalsafe/platform-core": `file:${join(root, "vendor/npm/signalsafe-platform-core-0.1.0.tgz")}`,
  };
  writeFileSync(
    join(temporary, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      dependencies,
    }),
  );
  execFileSync(
    process.execPath,
    [npmCli, "install", "--ignore-scripts", "--strict-peer-deps", "--no-audit", "--no-fund"],
    { cwd: temporary, stdio: "pipe" },
  );
  const installedRoot = join(temporary, "node_modules", "@signalsafe/platform-react");
  const installed = JSON.parse(readFileSync(join(installedRoot, "package.json"), "utf8"));
  assert.equal(installed.version, manifest.version);
  assert.deepEqual(installed.exports, manifest.exports);
  for (const entry of Object.values(installed.exports)) {
    if (typeof entry === "string") {
      assert.ok(statSync(join(installedRoot, entry)).isFile());
    } else {
      assert.ok(statSync(join(installedRoot, entry.types)).isFile());
      assert.ok(statSync(join(installedRoot, entry.import)).isFile());
      const exported = await import(pathToFileURL(join(installedRoot, entry.import)).href);
      assert.ok(Object.values(exported).some((value) => typeof value === "function"));
    }
  }
  console.log("Clean installed artifact boundaries, peers and public exports passed");
} finally {
  rmSync(temporary, { recursive: true, force: true });
}

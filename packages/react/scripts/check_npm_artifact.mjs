import { packForConsumer } from "../../../scripts/release.mjs";
import assert from "node:assert/strict";
import process from "node:process";
import console from "node:console";
import { registerHooks } from "node:module";
import { load } from "./fixtures/css-loader.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
export function npmCliPath(executable = process.execPath, platform = process.platform) {
  const location =
    platform === "win32"
      ? "node_modules/npm/bin/npm-cli.js"
      : "../lib/node_modules/npm/bin/npm-cli.js";
  return resolve(dirname(executable), location);
}
export async function checkNpmArtifact(
  root = fileURLToPath(new URL("../", import.meta.url)),
  dependencyArtifacts = {},
  rehearsalDir = null,
) {
  const npmCli = npmCliPath();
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
    if (rehearsalDir) packed.integrity = packForConsumer(temporary, packed);
    // A normal clean install exercises npm's actual peer parser and resolver.
    // Hoisted/symlinked source dependencies cannot detect invalid published ranges.
    const dependencies = {
      ...dependencyArtifacts,
      "@signalsafe/platform-react": `file:${join(temporary, packed.filename)}`,
      react: "18.3.1",
      "react-dom": "18.3.1",
      "react-bootstrap": "2.10.10",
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
    execFileSync(
      process.execPath,
      [npmCli, "audit", "--package-lock-only", "--ignore-scripts", "--audit-level=info", "--include=dev", "--include=optional", "--include=peer"],
      { cwd: temporary, stdio: "pipe" },
    );
    const installedRoot = join(temporary, "node_modules", "@signalsafe/platform-react");
    const installed = JSON.parse(readFileSync(join(installedRoot, "package.json"), "utf8"));
    assert.equal(installed.version, manifest.version);
    assert.deepEqual(installed.exports, manifest.exports);
    const hooks = registerHooks({ load });
    try {
      await Object.entries(installed.exports).reduce(async (previous, [specifier, entry]) => {
        await previous;
        if (typeof entry === "string") {
          assert.ok(statSync(join(installedRoot, entry)).isFile());
        } else {
          assert.ok(statSync(join(installedRoot, entry.types)).isFile());
          assert.ok(statSync(join(installedRoot, entry.import)).isFile());
          const exported = await import(pathToFileURL(join(installedRoot, entry.import)).href);
          if (specifier === "./passwords" || specifier === "./LayoutTypes") {
            assert.deepEqual(
              Object.keys(exported),
              [],
              "Value-only contracts must not grow runtime policy",
            );
          } else {
            assert.ok(Object.values(exported).some((value) => typeof value === "function"));
          }
        }
      }, Promise.resolve());
    } finally {
      hooks.deregister();
    }
    console.log("Clean installed artifact boundaries, peers and public exports passed");
    if (rehearsalDir) {
      const destination = join(rehearsalDir, packed.filename);
      writeFileSync(destination, readFileSync(join(temporary, packed.filename)), { flag: "wx" });
      writeFileSync(destination + ".sri", packed.integrity, { flag: "wx" });
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await checkNpmArtifact(undefined, undefined, process.env.REHEARSAL_DIR);
}

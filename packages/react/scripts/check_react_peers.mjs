import { checkBuildPaths, checkNpmMatcher, matcherOverride } from "../../../scripts/check-paths.mjs";
import assert from "node:assert/strict";
import console from "node:console";
import process from "node:process";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { npmCliPath } from "./check_npm_artifact.mjs";

export function checkReactPeers(
  root = fileURLToPath(new URL("../", import.meta.url)),
  dependencyArtifacts = {},
) {
  const npmCli = npmCliPath();
  const manifest = JSON.parse(readFileSync(join(root, "typescript/package.json"), "utf8"));
  assert.equal(manifest.peerDependencies["react-bootstrap"], ">=2.10.10 <3", "Refresh the audited Bootstrap peer cohort when its supported range changes");
  const temporary = mkdtempSync(join(tmpdir(), manifest.name.split("/")[1] + "-react-peers-"));
  const peers = [
    { react: "18.3.1", types: "18.3.3", domTypes: "18.3.7" },
    { react: "19.3.1", types: "19.3.0", domTypes: "19.3.0" },
  ];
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
          manifest.name,
        ],
        {
          cwd: root,
          encoding: "utf8",
        },
      ),
    );
    for (const peer of peers) {
      const consumer = join(temporary, "react-" + peer.react);
      mkdirSync(consumer);
      const dependencies = {
        ...dependencyArtifacts,
        [manifest.name]: "file:" + join(process.env.REHEARSAL_DIR ?? temporary, packed.filename),
        react: peer.react,
        "react-dom": peer.react,
        "react-bootstrap": "2.10.10",
      };
      writeFileSync(
        join(consumer, "package.json"),
        JSON.stringify({
          private: true,
          overrides: matcherOverride,
          type: "module",
          dependencies,
          devDependencies: {
            "@types/react": peer.types,
            "@types/react-dom": peer.domTypes,
            "@types/node": "24.13.3",
            typescript: manifest.devDependencies.typescript,
            "@testing-library/react": "16.3.3",
            jsdom: "31.2.0",
            vitest: "5.1.2",
            vite: "8.4.0",
          },
        }),
      );
      const flags = ["--ignore-scripts", "--strict-peer-deps", "--no-audit", "--no-fund"];
      const options = { cwd: consumer, stdio: "pipe" };
      execFileSync(process.execPath, [npmCli, "install", "--package-lock-only", ...flags], options);
      checkNpmMatcher(JSON.parse(readFileSync(join(consumer, "package-lock.json"), "utf8")).packages);
      execFileSync(process.execPath, [npmCli, "ci", ...flags], options);
      execFileSync(
        process.execPath,
        [npmCli, "audit", "--package-lock-only", "--ignore-scripts", "--audit-level=info", "--include=dev", "--include=optional", "--include=peer"],
        { cwd: consumer, stdio: "pipe" },
      );
      const localRequire = createRequire(join(consumer, "package.json"));
      const installedRequire = createRequire(
        join(consumer, "node_modules", manifest.name, "package.json"),
      );
      assert.equal(
        installedRequire.resolve("react"),
        localRequire.resolve("react"),
        "Duplicate React runtime",
      );
      assert.equal(
        createRequire(localRequire.resolve("react-bootstrap")).resolve("react"),
        localRequire.resolve("react"),
      );
      writeFileSync(
        join(consumer, "consumer.test.tsx"),
        readFileSync(join(root, "scripts/fixtures/react-peer-consumer.tsx")),
      );
      writeFileSync(
        join(consumer, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            target: "ES2022",
            module: "NodeNext",
            moduleResolution: "NodeNext",
            strict: true,
            noUncheckedIndexedAccess: true,
            exactOptionalPropertyTypes: true,
            skipLibCheck: false,
            jsx: "react-jsx",
            noEmit: true,
            types: ["node", "react", "react-dom", "vite/client"],
            lib: ["ES2022", "DOM", "DOM.Iterable", "ESNext.Disposable"],
          },
          include: ["consumer.test.tsx"],
        }),
      );
      writeFileSync(
        join(consumer, "vitest.config.mjs"),
        `export default {
            test: { environment: 'jsdom', include: ['consumer.test.tsx'],
                server: { deps: { inline: ['${manifest.name}', '@signalsafe/data-table', '@mdxeditor/editor'] } } },
        };`,
      );
      execFileSync(
        process.execPath,
        [join(consumer, "node_modules/typescript/bin/tsc"), "--noEmit"],
        { cwd: consumer, stdio: "pipe" },
      );
      checkBuildPaths(consumer);
      execFileSync(
        process.execPath,
        [
          join(consumer, "node_modules/vitest/vitest.mjs"),
          "run",
          "--configLoader",
          "runner",
          "--no-cache",
        ],
        { cwd: consumer, stdio: "pipe" },
      );
      writeFileSync(
        join(consumer, "bootstrap-provider-consumer.jsx"),
        readFileSync(join(root, "scripts/fixtures/bootstrap-provider-consumer.jsx")),
      );
      writeFileSync(
        join(consumer, "check-bootstrap-provider.mjs"),
        readFileSync(join(root, "scripts/fixtures/check-bootstrap-provider.mjs")),
      );
      checkBuildPaths(consumer);
      execFileSync(process.execPath, [join(consumer, "check-bootstrap-provider.mjs")], {
        cwd: consumer,
        stdio: "inherit",
      });
      console.log(
        `${manifest.name}: normal packed React ${peer.react}/Bootstrap 2.10.10 audited strict UI and client-bundle provider context passed`,
      );
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  checkReactPeers();
}

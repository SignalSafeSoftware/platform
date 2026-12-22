import { packForConsumer } from "../../../scripts/release.mjs";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const npmCli = realpathSync(join(dirname(process.execPath), "npm"));
const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = mkdtempSync(join(tmpdir(), "platform-core-artifact-"));
try {
  const rehearsalDir = process.env.REHEARSAL_DIR;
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
  if (rehearsalDir) packed.integrity = packForConsumer(temporary, packed);
  const consumer = join(temporary, "consumer");
  mkdirSync(consumer);
  writeFileSync(join(consumer, "package.json"), JSON.stringify({ private: true, type: "module" }));
  execFileSync(
    process.execPath,
    [
      npmCli,
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      join(temporary, packed.filename),
    ],
    { cwd: consumer, stdio: "inherit" },
  );
  writeFileSync(
    join(consumer, "consumer.ts"),
    `
import type { ProfileFormValues } from '@signalsafe/platform-core/profiles';
import { invitationExpired } from '@signalsafe/platform-core/invitations';
import { nativeText } from '@signalsafe/platform-core/nativeText';
import { operationId } from '@signalsafe/platform-core/operationId';
import { timestampMicros } from '@signalsafe/platform-core/timestampMicros';
const profile: ProfileFormValues = { username: 'user', email: 'person@example.test', first_name: 'First', last_name: 'Last', phone_number: '' };
if (!nativeText(profile.first_name) || nativeText('bad\\u0000')) throw new Error('text contract');
if (!invitationExpired(null, new Date())) throw new Error('expiry contract');
if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(operationId())) throw new Error('identity contract');
if (timestampMicros('2026-01-01T00:00:00.000001Z') !== 1767225600000001n) throw new Error('timestamp contract');
`,
  );
  execFileSync(
    process.execPath,
    [
      join(root, "typescript/node_modules/typescript/bin/tsc"),
      "--strict",
      "--noUncheckedIndexedAccess",
      "--exactOptionalPropertyTypes",
      "--module",
      "NodeNext",
      "--moduleResolution",
      "NodeNext",
      "--target",
      "ES2022",
      "consumer.ts",
    ],
    { cwd: consumer, stdio: "inherit" },
  );
  execFileSync(process.execPath, ["consumer.js"], { cwd: consumer, stdio: "inherit" });
  console.log(
    "Packed artifact boundaries and strict isolated public-export consumer passed",
    packed.integrity,
  );
  if (rehearsalDir) {
    const destination = join(rehearsalDir, packed.filename);
    writeFileSync(destination, readFileSync(join(temporary, packed.filename)), { flag: "wx" });
    writeFileSync(destination + ".sri", packed.integrity, { flag: "wx" });
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}

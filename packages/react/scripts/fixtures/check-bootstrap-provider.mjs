import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, createLogger } from "vite";
import { JSDOM } from "jsdom";

const consumer = dirname(fileURLToPath(import.meta.url));
// This fixture emits one browser-only bundle. Move dependency directives to
// its prologue so they still apply after Vite combines the modules.
const clientDirective = '"use client";';
const clientModules = new Set();
const clientBoundary = {
  name: "preserve-client-boundary",
  transform(code, id) {
    if (!id.endsWith(".js") || !code.startsWith(clientDirective)) return;
    clientModules.add(id);
    return code.slice(clientDirective.length);
  },
  banner({ moduleIds }) {
    return moduleIds.some((id) => clientModules.has(id)) ? clientDirective : "";
  },
};
const logger = createLogger();
const bundle = await build({
  root: consumer,
  configFile: false,
  customLogger: logger,
  plugins: [clientBoundary],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    write: false,
    minify: false,
    lib: {
      entry: join(consumer, "bootstrap-provider-consumer.jsx"),
      formats: ["iife"],
      name: "BootstrapProviderConsumer",
    },
  },
});
const chunks = (Array.isArray(bundle) ? bundle : [bundle])
  .flatMap((output) => output.output)
  .filter((output) => output.type === "chunk");
assert.equal(chunks.length, 1, "One actual client production bundle");
assert.equal(logger.hasWarned, false, "Unexpected browser build warning");
assert.ok(chunks[0].code.startsWith(clientDirective), "Client boundary must survive bundling");
const channels = [];
const browser = new JSDOM("", {
  runScripts: "outside-only",
  beforeParse(window) {
    window.TextEncoder = TextEncoder;
    window.TextDecoder = TextDecoder;
    window.ReadableStream = ReadableStream;
    window.TransformStream = TransformStream;
    window.MessageChannel = class extends MessageChannel {
      constructor() {
        super();
        channels.push(this);
      }
    };
  },
});
try {
  browser.window.eval(chunks[0].code);
  const document = browser.window.document;
  for (const section of ["reference", "department", "member"]) {
    const node = document.getElementById(section);
    assert.ok(node?.querySelector("label.provider-label"), `${section}: shared label context`);
    assert.ok(node.querySelector("input.provider-control"), `${section}: shared control context`);
  }
  for (const section of ["department", "member"]) {
    assert.ok(document.querySelector(`#${section} .provider-button`), `${section}: button context`);
  }
  assert.ok(document.querySelector("#member .provider-alert"), "member: shared alert context");
  assert.ok(
    document.querySelector("#account label.form-label"),
    "Account fields retain semantic markup",
  );
  assert.ok(
    document.querySelector("#account input.form-control"),
    "Account controls retain shared styling",
  );
  const select = document.querySelector("#selector select.provider-select");
  assert.ok(select, "Shared select context");
  assert.equal(select.value, "9223372036854775000");
  assert.equal(select.disabled, true);
} finally {
  browser.window.close();
  for (const channel of channels) {
    channel.port1.close();
    channel.port2.close();
  }
}

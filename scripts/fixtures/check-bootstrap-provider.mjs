import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { JSDOM } from "jsdom";

const consumer = dirname(fileURLToPath(import.meta.url));
const bundle = await build({
  root: consumer,
  configFile: false,
  logLevel: "silent",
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
  for (const section of ["reference", "department", "profile", "password", "member"]) {
    const node = document.getElementById(section);
    assert.ok(node?.querySelector("label.provider-label"), `${section}: shared label context`);
    assert.ok(node.querySelector("input.provider-control"), `${section}: shared control context`);
  }
  for (const section of ["department", "profile", "password", "member"]) {
    assert.ok(document.querySelector(`#${section} .provider-button`), `${section}: button context`);
  }
  for (const section of ["profile", "password"]) {
    assert.ok(document.querySelector(`#${section} .provider-card`), `${section}: card context`);
  }
  for (const section of ["password", "member"]) {
    assert.ok(document.querySelector(`#${section} .provider-alert`), `${section}: alert context`);
  }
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

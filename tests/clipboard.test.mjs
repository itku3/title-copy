import test from "node:test";
import assert from "node:assert/strict";

import { copyToClipboard } from "../lib/clipboard.ts";

// 네이티브 API가 거부된 상황에서 execCommand의 결과에 따른 동작을 확인한다
function stubBrowser(execCommand) {
  const focused = { calls: 0, focus: () => focused.calls++ };
  const textArea = { style: {}, select() {}, remove() {} };

  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { clipboard: { writeText: () => Promise.reject(new Error("denied")) } },
  });
  globalThis.document = {
    activeElement: focused,
    createElement: () => textArea,
    body: { appendChild() {} },
    execCommand,
  };

  return focused;
}

test("reports failure when the fallback copy is refused", async () => {
  stubBrowser(() => false);
  assert.equal(await copyToClipboard("text"), false);
});

test("reports failure when the fallback copy throws", async () => {
  stubBrowser(() => {
    throw new Error("unsupported");
  });
  assert.equal(await copyToClipboard("text"), false);
});

test("reports success and restores focus after the fallback copy", async () => {
  const focused = stubBrowser(() => true);
  assert.equal(await copyToClipboard("text"), true);
  assert.equal(focused.calls, 1);
});

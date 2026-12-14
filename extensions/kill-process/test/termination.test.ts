import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import test from "node:test";
import { isProcessRunning, terminateProcess } from "../src/utils/process";

for (const ignore of [false, true]) {
  test(
    `individual termination reports ${ignore ? "a surviving process" : "a graceful exit"}`,
    { skip: process.platform !== "darwin" },
    async () => {
      const child = spawn(process.execPath, [
        "-e",
        `
      process.on("SIGTERM", () => { if (!${ignore}) process.exit(23); });
      setTimeout(() => process.exit(1), 12000);
      console.log("ready");
    `,
      ]);
      const exit = once(child, "exit");
      try {
        await once(child.stdout, "data");
        assert.equal(await terminateProcess(child.pid!), !ignore);
        if (ignore) assert.equal(child.exitCode, null);
        else assert.deepEqual(await exit, [23, null]);
      } finally {
        if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
        await exit;
      }
    },
  );
}

test("only a missing process counts as an exit", (t) => {
  let code = "EPERM";
  t.mock.method(process, "kill", (_pid: number, signal: number) => {
    assert.equal(signal, 0);
    throw Object.assign(new Error("probe failed"), { code });
  });
  assert.equal(isProcessRunning(42), true);
  code = "ESRCH";
  assert.equal(isProcessRunning(42), false);
  code = "EINVAL";
  assert.throws(() => isProcessRunning(42), /probe failed/);
});

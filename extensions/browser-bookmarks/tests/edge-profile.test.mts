import { join } from "node:path";
import assert from "node:assert/strict";
import test from "node:test";
import { edgeArguments, openEdgeProfile } from "../src/utils/edgeProfile.ts";

test("Edge receives the bookmark profile in both opening modes", () => {
  const url = "https://example.org/?a=1&b=2";
  assert.deepEqual(edgeArguments("Profile 1", url, false), ["--profile-directory=Profile 1", url]);
  assert.deepEqual(edgeArguments("Default", url, true), ["--profile-directory=Default", "--new-window", url]);
});

test("rejects unrecognized profiles and command line switches", () => {
  assert.throws(() => edgeArguments("../Default", "https://example.org", false));
  assert.throws(() => edgeArguments("Default", "--new-window", false));
});

test("a stale profile is rejected before launching Edge", async () => {
  await assert.rejects(
    openEdgeProfile("/missing/Edge.app", "/missing/EdgeData", "Profile 1", "https://example.org", false),
    { code: "ENOENT", syscall: "stat", path: join("/missing/EdgeData", "Profile 1") },
  );
});

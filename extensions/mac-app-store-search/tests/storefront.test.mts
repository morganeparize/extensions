import assert from "node:assert/strict";
import test from "node:test";
import { storefrontCountry } from "../src/storefront.ts";

test("matches the macOS region unless a country is configured", () => {
  assert.equal(storefrontCountry("", "fr_BE"), "be");
  assert.equal(storefrontCountry(" FR ", "fr_BE"), "fr");
  assert.equal(storefrontCountry("invalid", "zh_Hant_TW@calendar=gregorian"), "tw");
  assert.equal(storefrontCountry(undefined, "en-US"), "us");
  assert.equal(storefrontCountry(undefined, "invalid!"), "us");
});

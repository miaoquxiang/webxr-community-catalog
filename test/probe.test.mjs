import assert from "node:assert/strict";
import { test } from "node:test";
import { isPublicAddress } from "../src/probe.mjs";

test("limits network probes to publicly routable addresses", () => {
  for (const address of [
    "127.0.0.1", "10.0.0.1", "169.254.169.254", "100.64.0.1", "192.0.2.1",
    "::1", "::ffff:127.0.0.1", "fd00::1", "fe80::1", "2001:db8::1", "3fff::1",
  ]) assert.equal(isPublicAddress(address), false, address);
  for (const address of ["1.1.1.1", "2606:4700:4700::1111"]) {
    assert.equal(isPublicAddress(address), true, address);
  }
});

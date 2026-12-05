import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isValidEmail, isValidIndianPhone } from "./validators.js";

describe("form validators", () => {
  it("accepts Indian mobile numbers and rejects malformed values", () => {
    assert.equal(isValidIndianPhone("9876543210"), true);
    assert.equal(isValidIndianPhone(" 6876543210 "), true);
    assert.equal(isValidIndianPhone("5876543210"), false);
    assert.equal(isValidIndianPhone("98765"), false);
  });

  it("allows an omitted email and rejects malformed email addresses", () => {
    assert.equal(isValidEmail(""), true);
    assert.equal(isValidEmail(" farmer@example.in "), true);
    assert.equal(isValidEmail("farmer@"), false);
  });
});

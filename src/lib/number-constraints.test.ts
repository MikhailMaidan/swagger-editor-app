import { describe, expect, it } from "vitest";
import { isMultipleOf } from "./number-constraints";

describe("isMultipleOf", () => {
  it("accepts values whose decimal division is inexact in binary", () => {
    expect(isMultipleOf(0.3, 0.1)).toBe(true);
    expect(isMultipleOf(19.99, 0.01)).toBe(true);
    expect(isMultipleOf(30, 10)).toBe(true);
  });

  it("rejects values that are genuinely off-step", () => {
    expect(isMultipleOf(0.35, 0.1)).toBe(false);
    expect(isMultipleOf(25, 10)).toBe(false);
    expect(isMultipleOf(19.995, 0.01)).toBe(false);
  });

  it("does not falsely reject large valid amounts", () => {
    // A fixed 1e-9 tolerance rejected all of these valid cent amounts.
    for (const amount of [1000089.44, 1000009.94, 1000021.44, 1000023.94]) {
      expect(isMultipleOf(amount, 0.01)).toBe(true);
    }

    expect(isMultipleOf(1000089.445, 0.01)).toBe(false);
  });
});

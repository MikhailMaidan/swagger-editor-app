/** Decimal places in the shortest round-trip form of `value` (e.g. 1e-7 -> 7). */
function countDecimals(value: number) {
  const [mantissa, exponent = "0"] = String(Math.abs(value)).split("e");
  const fraction = mantissa.split(".")[1] ?? "";

  return Math.max(0, fraction.length - Number(exponent));
}

/**
 * Whether `value` is an integer multiple of `divisor` (JSON Schema
 * `multipleOf`), without binary floating-point error.
 *
 * Dividing directly is unreliable either way: 0.3 / 0.1 is not exactly 3, and
 * a tolerance that is fixed falsely rejects large valid amounts (1000089.44
 * with multipleOf 0.01), while one that scales with the quotient falsely
 * accepts large integers (1000000000000001 with multipleOf 2). Instead, both
 * numbers are scaled by 10^decimals - their shortest decimal form is exact -
 * so the check becomes exact integer arithmetic.
 */
export function isMultipleOf(value: number, divisor: number) {
  const decimals = Math.max(countDecimals(value), countDecimals(divisor));

  if (decimals <= 15) {
    const scale = 10 ** decimals;
    const scaledValue = Math.round(value * scale);
    const scaledDivisor = Math.round(divisor * scale);

    if (
      Number.isSafeInteger(scaledValue) &&
      Number.isSafeInteger(scaledDivisor) &&
      scaledDivisor !== 0
    ) {
      return scaledValue % scaledDivisor === 0;
    }
  }

  // Beyond the safe-integer range precision is already lost, so fall back to
  // a tolerance that scales with the quotient.
  const quotient = value / divisor;
  const tolerance = Math.max(1e-9, 8 * Number.EPSILON * Math.abs(quotient));

  return Math.abs(quotient - Math.round(quotient)) <= tolerance;
}

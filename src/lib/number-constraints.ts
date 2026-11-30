/**
 * Whether `value` is an integer multiple of `divisor` (JSON Schema
 * `multipleOf`), tolerant of binary floating-point error.
 *
 * The quotient's rounding error grows with its magnitude, so a fixed absolute
 * tolerance falsely rejects valid values once they get large: with
 * `multipleOf: 0.01`, 1000089.44 / 0.01 lands far enough from an integer that
 * a 1e-9 tolerance calls a valid cent amount invalid. Scaling the tolerance
 * with the quotient keeps large values correct while still rejecting genuine
 * off-step values such as half a cent.
 */
export function isMultipleOf(value: number, divisor: number) {
  const quotient = value / divisor;
  const tolerance = Math.max(1e-9, 8 * Number.EPSILON * Math.abs(quotient));

  return Math.abs(quotient - Math.round(quotient)) <= tolerance;
}

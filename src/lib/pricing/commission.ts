/**
 * PioCamp's referral fee on a registration, in cents.
 * Charged on what the family actually pays for that registration (after discounts).
 * Rounded half-up to the nearest cent; never negative, never more than the amount.
 */
export function commissionCents(amountCents: number, commissionPct: number): number {
  if (!Number.isInteger(amountCents) || amountCents < 0)
    throw new RangeError("amountCents must be a non-negative integer");
  if (!Number.isFinite(commissionPct) || commissionPct < 0 || commissionPct > 100) {
    throw new RangeError("commissionPct must be between 0 and 100");
  }
  // Work in hundredths of a percent to avoid float drift (e.g. 7.5%).
  const basisPoints = Math.round(commissionPct * 100);
  return Math.floor((amountCents * basisPoints + 5000) / 10000);
}

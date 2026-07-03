/**
 * Mask a Social Security Number, showing only the last 4 digits.
 *
 * @param {string|null|undefined} ssn  Raw SSN (any format).
 * @returns {string} Masked SSN in the form `***-**-1234`, or `***-**-****`
 *                   when the input is missing or too short.
 */
export function maskSSN(ssn) {
  if (!ssn) return '***-**-****';
  const digits = ssn.replace(/\D/g, '');
  const last4 = digits.length >= 4 ? digits.slice(-4) : '****';
  return `***-**-${last4}`;
}

/**
 * Mask a Medicare Beneficiary Identifier (MBI) or other full
 * account/insurance number, showing only the last 4 characters.
 *
 * @param {string|null|undefined} mbi  Raw MBI or account number.
 * @returns {string} Masked value in the form `****1234`, or `********`
 *                   when the input is missing or too short.
 */
export function maskMBI(mbi) {
  if (!mbi) return '********';
  const last4 = mbi.length >= 4 ? mbi.slice(-4) : '****';
  return `****${last4}`;
}

/**
 * Unique ID Generators and Formatters for GYMON Portal
 * 
 * Logic specified:
 * - Provider ID: GNP-26-00001 (GN - P - Year - serial no)
 * - Gym ID:      GN-G-26-00001 (GN - G - Year - serial no)
 */

export const CURRENT_YEAR_CODE = new Date().getFullYear().toString().slice(-2); // e.g. "26"

/**
 * Normalizes any provider ID into the standard GNP-YY-XXXXX format.
 * Examples:
 *   "GYMON-PROID00007" -> "GNP-26-00007"
 *   "GYMON-PROID7"     -> "GNP-26-00007"
 *   "GN-P-26-00001"    -> "GNP-26-00001"
 *   "GNP-26-00001"     -> "GNP-26-00001"
 */
export function formatProviderId(rawId?: string | null, fallbackIndex?: number): string {
  if (!rawId || typeof rawId !== 'string') {
    const seq = (fallbackIndex !== undefined ? fallbackIndex + 1 : 1);
    return `GNP-${CURRENT_YEAR_CODE}-${String(seq).padStart(5, '0')}`;
  }

  const trimmed = rawId.trim();

  // Already valid GNP-26-XXXXX
  if (/^GNP-\d{2}-\d{5,}$/.test(trimmed)) {
    return trimmed;
  }

  // GN-P-26-XXXXX -> GNP-26-XXXXX
  if (/^GN-P-\d{2}-\d{5,}$/.test(trimmed)) {
    return trimmed.replace('GN-P-', 'GNP-');
  }

  // GYMON-PROID00007 or similar
  const gymonMatch = trimmed.match(/^GYMON-PROID(\d+)$/i);
  if (gymonMatch && gymonMatch[1]) {
    const num = parseInt(gymonMatch[1], 10);
    return `GNP-${CURRENT_YEAR_CODE}-${String(num).padStart(5, '0')}`;
  }

  // Extract trailing digits if any
  const trailingDigits = trimmed.match(/(\d+)$/);
  if (trailingDigits && trailingDigits[1]) {
    const num = parseInt(trailingDigits[1], 10);
    return `GNP-${CURRENT_YEAR_CODE}-${String(num).padStart(5, '0')}`;
  }

  const seq = (fallbackIndex !== undefined ? fallbackIndex + 1 : 1);
  return `GNP-${CURRENT_YEAR_CODE}-${String(seq).padStart(5, '0')}`;
}

/**
 * Normalizes any Gym ID into the standard GN-G-YY-XXXXX format.
 * Examples:
 *   "GN-G-26-00001"     -> "GN-G-26-00001"
 *   "GNG-26-00001"      -> "GN-G-26-00001"
 *   "GYMON-GYMID00001"  -> "GN-G-26-00001"
 *   undefined, 0        -> "GN-G-26-00001"
 *   undefined, 1        -> "GN-G-26-00002"
 */
export function formatGymId(rawId?: string | null, fallbackIndex?: number): string {
  if (!rawId || typeof rawId !== 'string') {
    const seq = (fallbackIndex !== undefined ? fallbackIndex + 1 : 1);
    return `GN-G-${CURRENT_YEAR_CODE}-${String(seq).padStart(5, '0')}`;
  }

  const trimmed = rawId.trim();

  // Already valid GN-G-26-XXXXX
  if (/^GN-G-\d{2}-\d{5,}$/.test(trimmed)) {
    return trimmed;
  }

  // GNG-26-XXXXX -> GN-G-26-XXXXX
  if (/^GNG-\d{2}-\d{5,}$/.test(trimmed)) {
    return trimmed.replace('GNG-', 'GN-G-');
  }

  // GYMON-GYMID00001 or similar
  const gymonMatch = trimmed.match(/^GYMON-GYMID(\d+)$/i);
  if (gymonMatch && gymonMatch[1]) {
    const num = parseInt(gymonMatch[1], 10);
    return `GN-G-${CURRENT_YEAR_CODE}-${String(num).padStart(5, '0')}`;
  }

  // Extract trailing digits if any
  const trailingDigits = trimmed.match(/(\d+)$/);
  if (trailingDigits && trailingDigits[1]) {
    const num = parseInt(trailingDigits[1], 10);
    return `GN-G-${CURRENT_YEAR_CODE}-${String(num).padStart(5, '0')}`;
  }

  const seq = (fallbackIndex !== undefined ? fallbackIndex + 1 : 1);
  return `GN-G-${CURRENT_YEAR_CODE}-${String(seq).padStart(5, '0')}`;
}

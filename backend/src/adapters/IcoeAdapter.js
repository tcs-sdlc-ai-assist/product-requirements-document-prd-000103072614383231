import { AdapterError } from '../errors/index.js';

/**
 * ICOE (Integrated Center of Excellence) Adapter — stub implementation.
 * Enriches member data with demographics and risk scoring.
 */

/** Circuit breaker state */
let failures = 0;
let circuitOpen = false;
let lastFailureTime = 0;
const FAILURE_THRESHOLD = 3;
const COOLDOWN_MS = 30_000;

function checkCircuit() {
  if (circuitOpen) {
    if (Date.now() - lastFailureTime >= COOLDOWN_MS) {
      circuitOpen = false;
    } else {
      throw new AdapterError('ICOE circuit breaker is open — service unavailable');
    }
  }
}

function recordSuccess() {
  failures = 0;
  circuitOpen = false;
}

function recordFailure() {
  failures += 1;
  lastFailureTime = Date.now();
  if (failures >= FAILURE_THRESHOLD) {
    circuitOpen = true;
  }
}

/**
 * Enriches member data with demographics and risk score (stub).
 * @param {string} memberId - The member identifier.
 * @returns {Promise<{memberId: string, enrichedAt: string, demographics: object, riskScore: number}>}
 */
export async function enrichData(memberId) {
  checkCircuit();
  try {
    const result = {
      memberId,
      enrichedAt: new Date().toISOString(),
      demographics: {
        county: 'Sample County',
        state: 'FL',
      },
      riskScore: 1.25,
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`ICOE enrichData failed: ${error.message}`);
  }
}

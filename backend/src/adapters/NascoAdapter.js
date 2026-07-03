import { AdapterError } from '../errors/index.js';

/**
 * NASCO Adapter — stub implementation.
 * Submits claims to the NASCO claims processing system.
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
      throw new AdapterError('NASCO circuit breaker is open — service unavailable');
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
 * Submits a claim to the NASCO system (stub).
 * @param {object} claimData - The claim payload.
 * @returns {Promise<{nascoClaimId: string, status: string, submittedAt: string}>}
 */
export async function submitClaim(claimData) {
  checkCircuit();
  try {
    const result = {
      nascoClaimId: 'NASCO-' + Date.now(),
      status: 'received',
      submittedAt: new Date().toISOString(),
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`NASCO submitClaim failed: ${error.message}`);
  }
}

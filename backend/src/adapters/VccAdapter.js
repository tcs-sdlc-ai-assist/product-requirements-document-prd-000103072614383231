import { AdapterError } from '../errors/index.js';

/**
 * VCC (Verification & Compliance Check) Adapter — stub implementation.
 * Validates enrollment documents against VCC system.
 */

/** Circuit breaker state */
let failures = 0;
let circuitOpen = false;
let lastFailureTime = 0;
const FAILURE_THRESHOLD = 3;
const COOLDOWN_MS = 30_000;

/**
 * Checks circuit breaker state and throws AdapterError if open.
 * Transitions from open → half-open after cooldown.
 */
function checkCircuit() {
  if (circuitOpen) {
    if (Date.now() - lastFailureTime >= COOLDOWN_MS) {
      circuitOpen = false;
    } else {
      throw new AdapterError('VCC circuit breaker is open — service unavailable');
    }
  }
}

/** Records a successful call and resets the failure counter. */
function recordSuccess() {
  failures = 0;
  circuitOpen = false;
}

/** Records a failure and opens the circuit after the threshold. */
function recordFailure() {
  failures += 1;
  lastFailureTime = Date.now();
  if (failures >= FAILURE_THRESHOLD) {
    circuitOpen = true;
  }
}

/**
 * Validates enrollment documents via the VCC system (stub).
 * @param {object} enrollmentData - Enrollment payload with a `documents` array.
 * @returns {Promise<{valid: boolean, details: {documentCount: number, validatedAt: string}}>}
 */
export async function validateDocuments(enrollmentData) {
  checkCircuit();
  try {
    const result = {
      valid: true,
      details: {
        documentCount: enrollmentData?.documents?.length || 0,
        validatedAt: new Date().toISOString(),
      },
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`VCC validateDocuments failed: ${error.message}`);
  }
}

import { AdapterError } from '../errors/index.js';

/**
 * IKA (Integrated Knowledge & Administration) Adapter — stub implementation.
 * Handles enrollment submissions and TRR (Transaction Reconciliation Report) processing.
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
      throw new AdapterError('IKA circuit breaker is open — service unavailable');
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
 * Submits enrollment data to the IKA system (stub).
 * @param {object} enrollmentData - The enrollment payload.
 * @returns {Promise<{submissionId: string, status: string, submittedAt: string}>}
 */
export async function submitEnrollment(enrollmentData) {
  checkCircuit();
  try {
    const result = {
      submissionId: 'IKA-' + Date.now(),
      status: 'accepted',
      submittedAt: new Date().toISOString(),
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`IKA submitEnrollment failed: ${error.message}`);
  }
}

/**
 * Processes a Transaction Reconciliation Report for an enrollment (stub).
 * @param {string} enrollmentId - The enrollment identifier.
 * @returns {Promise<{trrId: string, status: string, processedAt: string}>}
 */
export async function processTRR(enrollmentId) {
  checkCircuit();
  try {
    const result = {
      trrId: 'TRR-' + Date.now(),
      status: 'completed',
      processedAt: new Date().toISOString(),
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`IKA processTRR failed: ${error.message}`);
  }
}

import { AdapterError } from '../errors/index.js';

/**
 * Guiding Care Adapter — stub implementation.
 * Triggers care management workflows for enrolled members.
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
      throw new AdapterError('GuidingCare circuit breaker is open — service unavailable');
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
 * Triggers a care management workflow in GuidingCare (stub).
 * @param {string} memberId - The member identifier.
 * @param {string} program - The care program name.
 * @returns {Promise<{workflowId: string, status: string, program: string}>}
 */
export async function triggerCareWorkflow(memberId, program) {
  checkCircuit();
  try {
    const result = {
      workflowId: 'GC-' + Date.now(),
      status: 'initiated',
      program,
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`GuidingCare triggerCareWorkflow failed: ${error.message}`);
  }
}

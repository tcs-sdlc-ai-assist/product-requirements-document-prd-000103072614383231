import { AdapterError } from '../errors/index.js';

/**
 * ADT (Admission, Discharge, Transfer) Adapter — stub implementation.
 * Processes ADT events from hospital/facility feeds.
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
      throw new AdapterError('ADT circuit breaker is open — service unavailable');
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
 * Processes an ADT event (stub).
 * @param {object} eventData - The ADT event payload with an optional `type` field.
 * @returns {Promise<{eventId: string, processed: boolean, eventType: string}>}
 */
export async function processADTEvent(eventData) {
  checkCircuit();
  try {
    const result = {
      eventId: 'ADT-' + Date.now(),
      processed: true,
      eventType: eventData?.type || 'admission',
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`ADT processADTEvent failed: ${error.message}`);
  }
}

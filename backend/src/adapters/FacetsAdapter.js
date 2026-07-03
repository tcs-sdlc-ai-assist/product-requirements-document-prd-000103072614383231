import { AdapterError } from '../errors/index.js';

/**
 * Facets Adapter — stub implementation.
 * Submits billing data to the Facets billing/claims system.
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
      throw new AdapterError('Facets circuit breaker is open — service unavailable');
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
 * Submits billing data to the Facets system (stub).
 * @param {object} billingData - The billing payload with an optional `amount` field.
 * @returns {Promise<{facetsBillingId: string, status: string, amount: number}>}
 */
export async function submitBilling(billingData) {
  checkCircuit();
  try {
    const result = {
      facetsBillingId: 'FAC-' + Date.now(),
      status: 'processed',
      amount: billingData?.amount || 0,
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`Facets submitBilling failed: ${error.message}`);
  }
}

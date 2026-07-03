import { AdapterError } from '../errors/index.js';

/**
 * FHIR (Fast Healthcare Interoperability Resources) Adapter — stub implementation.
 * Handles FHIR resource exchange and prior-authorization checks.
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
      throw new AdapterError('FHIR circuit breaker is open — service unavailable');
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
 * Exchanges FHIR resource data (stub).
 * @param {string} resourceType - The FHIR resource type (e.g. 'Patient', 'Encounter').
 * @param {object} data - The resource data payload.
 * @returns {Promise<{resourceType: string, bundleId: string, entries: number}>}
 */
export async function exchangeData(resourceType, data) {
  checkCircuit();
  try {
    const result = {
      resourceType,
      bundleId: 'FHIR-' + Date.now(),
      entries: 1,
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`FHIR exchangeData failed: ${error.message}`);
  }
}

/**
 * Checks prior authorization for a member and service type (stub).
 * @param {string} memberId - The member identifier.
 * @param {string} serviceType - The type of service requiring authorization.
 * @returns {Promise<{authorized: boolean, authorizationId: string, memberId: string, serviceType: string, validUntil: string}>}
 */
export async function checkPriorAuth(memberId, serviceType) {
  checkCircuit();
  try {
    const result = {
      authorized: true,
      authorizationId: 'PA-' + Date.now(),
      memberId,
      serviceType,
      validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    };
    recordSuccess();
    return result;
  } catch (error) {
    if (error instanceof AdapterError) throw error;
    recordFailure();
    throw new AdapterError(`FHIR checkPriorAuth failed: ${error.message}`);
  }
}

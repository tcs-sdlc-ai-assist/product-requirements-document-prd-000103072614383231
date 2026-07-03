import axios from 'axios';

/**
 * Axios instance for the C-SNP Lifecycle Management Platform API.
 *
 * Base URL defaults to same-origin (empty string) so the Vite dev proxy
 * forwards `/api` requests to the backend. In production the SPA is served
 * behind the same ALB, so `/api/v1/...` routes reach the backend directly.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '',
  headers: { 'Content-Type': 'application/json' },
});

/* ------------------------------------------------------------------ */
/*  Request interceptor — attach Bearer token                         */
/* ------------------------------------------------------------------ */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('csnpToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

/* ------------------------------------------------------------------ */
/*  Response interceptor — global 401 handler                         */
/*  EXCLUDES auth endpoints so a bad-credentials 401 on login/refresh */
/*  surfaces inline, not as a redirect.                               */
/* ------------------------------------------------------------------ */
const AUTH_PATHS = ['/auth/login', '/auth/refresh'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const url = error.config?.url ?? '';
      const isAuthEndpoint = AUTH_PATHS.some((p) => url.includes(p));

      if (!isAuthEndpoint) {
        localStorage.removeItem('csnpToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

/* ================================================================== */
/*  AUTH                                                               */
/* ================================================================== */

/** POST /api/v1/auth/login */
export function login(email, password) {
  return api.post('/api/v1/auth/login', { email, password });
}

/** POST /api/v1/auth/refresh */
export function refreshToken() {
  return api.post('/api/v1/auth/refresh');
}

/* ================================================================== */
/*  DASHBOARD                                                         */
/* ================================================================== */

/** GET /api/v1/dashboard/metrics */
export function fetchDashboardMetrics() {
  return api.get('/api/v1/dashboard/metrics');
}

/* ================================================================== */
/*  ELIGIBILITY                                                       */
/* ================================================================== */

/** POST /api/v1/eligibility/validate */
export function validateEligibility(data) {
  return api.post('/api/v1/eligibility/validate', data);
}

/** GET /api/v1/eligibility/:memberId */
export function getEligibility(memberId) {
  return api.get(`/api/v1/eligibility/${memberId}`);
}

/** POST /api/v1/eligibility/reverify */
export function reverifyEligibility(data) {
  return api.post('/api/v1/eligibility/reverify', data);
}

/* ================================================================== */
/*  ENROLLMENTS                                                       */
/* ================================================================== */

/** POST /api/v1/enrollments */
export function createEnrollment(data) {
  return api.post('/api/v1/enrollments', data);
}

/** GET /api/v1/enrollments */
export function listEnrollments(params) {
  return api.get('/api/v1/enrollments', { params });
}

/** GET /api/v1/enrollments/:id */
export function getEnrollment(id) {
  return api.get(`/api/v1/enrollments/${id}`);
}

/** PUT /api/v1/enrollments/:id */
export function updateEnrollment(id, data) {
  return api.put(`/api/v1/enrollments/${id}`, data);
}

/** POST /api/v1/enrollments/:id/submit */
export function submitEnrollment(id) {
  return api.post(`/api/v1/enrollments/${id}/submit`);
}

/* ================================================================== */
/*  CARE MANAGEMENT                                                   */
/* ================================================================== */

/** GET /api/v1/care */
export function listCarePlans(params) {
  return api.get('/api/v1/care', { params });
}

/** GET /api/v1/care/:memberId */
export function getCarePlan(memberId) {
  return api.get(`/api/v1/care/${memberId}`);
}

/** POST /api/v1/care/trigger */
export function triggerCare(data) {
  return api.post('/api/v1/care/trigger', data);
}

/** POST /api/v1/care/hra */
export function submitHRA(data) {
  return api.post('/api/v1/care/hra', data);
}

/** GET /api/v1/care/tasks */
export function listCareTasks(params) {
  return api.get('/api/v1/care/tasks', { params });
}

/** PUT /api/v1/care/tasks/:id */
export function updateCareTask(id, data) {
  return api.put(`/api/v1/care/tasks/${id}`, data);
}

/* ================================================================== */
/*  BENEFITS                                                          */
/* ================================================================== */

/** GET /api/v1/benefits */
export function listBenefits(params) {
  return api.get('/api/v1/benefits', { params });
}

/** GET /api/v1/benefits/:id */
export function getBenefit(id) {
  return api.get(`/api/v1/benefits/${id}`);
}

/** POST /api/v1/benefits */
export function createBenefit(data) {
  return api.post('/api/v1/benefits', data);
}

/** PUT /api/v1/benefits/:id */
export function updateBenefit(id, data) {
  return api.put(`/api/v1/benefits/${id}`, data);
}

/** GET /api/v1/benefits/lookup */
export function lookupBenefitCoverage(params) {
  return api.get('/api/v1/benefits/lookup', { params });
}

/* ================================================================== */
/*  PROVIDERS                                                         */
/* ================================================================== */

/** GET /api/v1/providers */
export function listProviders(params) {
  return api.get('/api/v1/providers', { params });
}

/** GET /api/v1/providers/:id */
export function getProvider(id) {
  return api.get(`/api/v1/providers/${id}`);
}

/** POST /api/v1/providers */
export function createProvider(data) {
  return api.post('/api/v1/providers', data);
}

/** PUT /api/v1/providers/:id */
export function updateProvider(id, data) {
  return api.put(`/api/v1/providers/${id}`, data);
}

/** POST /api/v1/providers/referrals */
export function createReferral(data) {
  return api.post('/api/v1/providers/referrals', data);
}

/** GET /api/v1/providers/referrals/:id */
export function getReferral(id) {
  return api.get(`/api/v1/providers/referrals/${id}`);
}

/* ================================================================== */
/*  CLAIMS                                                            */
/* ================================================================== */

/** POST /api/v1/claims */
export function submitClaim(data) {
  return api.post('/api/v1/claims', data);
}

/** GET /api/v1/claims */
export function listClaims(params) {
  return api.get('/api/v1/claims', { params });
}

/** GET /api/v1/claims/:id */
export function getClaim(id) {
  return api.get(`/api/v1/claims/${id}`);
}

/** POST /api/v1/claims/:id/adjudicate */
export function adjudicateClaim(id) {
  return api.post(`/api/v1/claims/${id}/adjudicate`);
}

/** GET /api/v1/claims/prior-auth */
export function getPriorAuth(params) {
  return api.get('/api/v1/claims/prior-auth', { params });
}

/* ================================================================== */
/*  COMPLIANCE                                                        */
/* ================================================================== */

/** GET /api/v1/compliance/audit-logs */
export function listAuditLogs(params) {
  return api.get('/api/v1/compliance/audit-logs', { params });
}

/** GET /api/v1/compliance/reports */
export function listReports(params) {
  return api.get('/api/v1/compliance/reports', { params });
}

/** POST /api/v1/compliance/reports/generate */
export function generateReport(data) {
  return api.post('/api/v1/compliance/reports/generate', data);
}

/** GET /api/v1/compliance/reports/:id */
export function getReport(id) {
  return api.get(`/api/v1/compliance/reports/${id}`);
}

export default api;

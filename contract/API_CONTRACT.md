# C-SNP Lifecycle Management Platform — API Contract

> **This file is the single source of truth for the FE↔BE interface.**
> Both frontend and backend MUST match every path, field name, type, enum value,
> and status code listed here. Any deviation is a bug.

---

## Table of Contents

1. [Global Conventions](#1-global-conventions)
2. [Authentication Contract](#2-authentication-contract)
3. [Shared Enums](#3-shared-enums)
4. [Shared Entity Shapes](#4-shared-entity-shapes)
5. [Health](#5-health)
6. [Auth Endpoints](#6-auth-endpoints)
7. [Dashboard Endpoints](#7-dashboard-endpoints)
8. [Eligibility Endpoints](#8-eligibility-endpoints)
9. [Enrollment Endpoints](#9-enrollment-endpoints)
10. [Care Management Endpoints](#10-care-management-endpoints)
11. [Benefits Endpoints](#11-benefits-endpoints)
12. [Providers Endpoints](#12-providers-endpoints)
13. [Claims Endpoints](#13-claims-endpoints)
14. [Compliance Endpoints](#14-compliance-endpoints)
15. [Error Contract](#15-error-contract)

---

## 1. Global Conventions

| Convention | Value |
|---|---|
| **Versioned base path** | `/api/v1` (all business routes) |
| **Health path** | `/api/health` (exempt from `/api/v1` prefix) |
| **Trailing slashes** | **NONE** — no endpoint has a trailing slash |
| **Pagination shape** | Body wrapper: `{ items: T[], total: number, page: number, pageSize: number }` |
| **Page index** | **1-based** (`page=1` is the first page) |
| **Max page size** | `100` — the backend rejects any `pageSize > 100` with `400` |
| **Default page size** | `20` |
| **Frontend API base URL env var** | `VITE_API_URL` — defaults to `''` (empty string = same-origin) |
| **Dev proxy** | Vite `server.proxy` forwards `/api` → backend (`http://localhost:5000`). No `localhost` literal in shipped client code. |
| **Date format** | ISO 8601 strings (`"2024-07-01T00:00:00.000Z"`) |
| **ID format** | All IDs are strings (MongoDB ObjectId hex or generated prefixed IDs like `ENR7890`) |
| **ICD-10 format** | Regex: `^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$` |

---

## 2. Authentication Contract

| Item | Value |
|---|---|
| **Transport** | `Authorization: Bearer <token>` header |
| **Token format** | Signed JWT (HS256), real signature |
| **Signing secret** | Read from env `JWT_SECRET` — MUST be non-empty and identical for sign + verify |
| **Token storage key** | `csnpToken` in `localStorage` |
| **Token issuing endpoint** | `POST /api/v1/auth/login` |
| **Token refresh endpoint** | `POST /api/v1/auth/refresh` |
| **Public (no-auth) endpoints** | `POST /api/v1/auth/login`, `GET /api/health` |
| **All other endpoints** | Require a valid Bearer token |
| **401 on login** | Means "wrong credentials" — frontend shows inline error, does NOT redirect/refresh |

---

## 3. Shared Enums

All enum values MUST be identical across frontend types, backend models, seed data,
and this contract. Case-sensitive, lowercase unless noted.

### User Roles

```
payer_ops | claims | care_management | qa_readonly
```

### Eligibility Status

```
valid | expired | pending_reverification | invalid
```

### Enrollment Status

```
draft | submitted | vcc_validated | enriched | cms_submitted | approved | rejected
```

### Enrollment Channel

```
portal | paper | broker | provider
```

### Care Plan Status

```
active | completed | pending
```

### Care Task Status

```
open | in_progress | completed | cancelled
```

### Claim Status

```
submitted | adjudicated | denied
```

### Provider Network Tier

```
in-network | out-of-network
```

### Referral Status

```
pending | approved | rejected
```

### Report Status

```
pending | completed | failed
```

### CSNP Categories

```
cardiac | diabetes | chronic_lung | esrd | other
```

### VCC Status

```
pending | validated | failed
```

### TRR Status

```
approved | rejected | pending
```

---

## 4. Shared Entity Shapes

These are the canonical response shapes. Every field name and type below is the
contract — frontend types and backend response models MUST match exactly.

### User

```jsonc
{
  "id":    "string",   // MongoDB _id
  "email": "string",   // unique
  "name":  "string",
  "role":  "string"    // enum: User Roles
}
```

### Eligibility Record

```jsonc
{
  "id":                     "string",   // MongoDB _id
  "memberId":               "string",
  "icd10Codes":             ["string"],
  "csnpCategory":           "string",   // enum: CSNP Categories
  "status":                 "string",   // enum: Eligibility Status
  "effectiveDate":          "string",   // ISO 8601
  "retroDate":              "string | null",
  "reverificationDueDate":  "string | null",
  "createdAt":              "string",   // ISO 8601
  "updatedAt":              "string"    // ISO 8601
}
```

### Enrollment Record

```jsonc
{
  "id":                "string",   // MongoDB _id
  "enrollmentId":      "string",   // unique generated ID (e.g. "ENR7890")
  "memberId":          "string",
  "channel":           "string",   // enum: Enrollment Channel
  "status":            "string",   // enum: Enrollment Status
  "effectiveDate":     "string",   // ISO 8601
  "retroDate":         "string | null",
  "vccStatus":         "string",   // enum: VCC Status
  "icoeData":          "object | null",
  "cmsSubmissionDate": "string | null",
  "trrStatus":         "string",   // enum: TRR Status
  "documents":         ["object"],
  "history":           ["object"],
  "createdAt":         "string",   // ISO 8601
  "updatedAt":         "string"    // ISO 8601
}
```

### Care Plan

```jsonc
{
  "id":            "string",   // MongoDB _id
  "memberId":      "string",
  "careManagerId": "string",
  "program":       "string",
  "tasks":         ["object"],
  "hraResults":    "object | null",
  "status":        "string",   // enum: Care Plan Status
  "createdAt":     "string",   // ISO 8601
  "updatedAt":     "string"    // ISO 8601
}
```

### Care Task

```jsonc
{
  "id":            "string",   // MongoDB _id
  "taskId":        "string",   // unique generated ID
  "memberId":      "string",
  "careManagerId": "string",
  "type":          "string",
  "status":        "string",   // enum: Care Task Status
  "dueDate":       "string",   // ISO 8601
  "createdAt":     "string",   // ISO 8601
  "updatedAt":     "string"    // ISO 8601
}
```

### Benefit

```jsonc
{
  "id":                 "string",   // MongoDB _id
  "packageId":          "string",   // unique generated ID (e.g. "BEN12345")
  "conditionCode":      "string",
  "partA":              "boolean",
  "partB":              "boolean",
  "partD":              "boolean",
  "copays": {
    "officeVisit":      "number",
    "specialist":       "number"
  },
  "deductibles": {
    "medical":          "number",
    "drug":             "number"
  },
  "additionalBenefits": ["string"],
  "createdAt":          "string",   // ISO 8601
  "updatedAt":          "string"    // ISO 8601
}
```

### Provider

```jsonc
{
  "id":               "string",   // MongoDB _id
  "providerId":       "string",   // unique generated ID
  "npi":              "string",   // unique
  "name":             "string",
  "specialty":        "string",
  "contractDetails":  "string | null",
  "networkTier":      "string",   // enum: Provider Network Tier
  "csnpAffiliations": ["string"],
  "createdAt":        "string",   // ISO 8601
  "updatedAt":        "string"    // ISO 8601
}
```

### Referral

```jsonc
{
  "id":             "string",   // MongoDB _id
  "referralId":     "string",   // unique generated ID
  "memberId":       "string",
  "fromProviderId": "string",
  "toProviderId":   "string",
  "reason":         "string",
  "status":         "string",   // enum: Referral Status
  "createdAt":      "string",   // ISO 8601
  "updatedAt":      "string"    // ISO 8601
}
```

### Claim

```jsonc
{
  "id":            "string",   // MongoDB _id
  "claimId":       "string",   // unique generated ID (e.g. "CLM789")
  "memberId":      "string",
  "enrollmentId":  "string",
  "status":        "string",   // enum: Claim Status
  "serviceDate":   "string",   // ISO 8601
  "amount":        "number",
  "serviceType":   "string",
  "diagnosisCodes":  ["string"],
  "procedureCodes":  ["string"],
  "adjudicationResult": {
    "covered":       "boolean",
    "copay":         "number",
    "deductible":    "number",
    "denialReason":  "string | null"
  } | null,
  "priorAuthId":   "string | null",
  "createdAt":     "string",   // ISO 8601
  "updatedAt":     "string"    // ISO 8601
}
```

### Audit Log

```jsonc
{
  "id":            "string",   // MongoDB _id
  "timestamp":     "string",   // ISO 8601
  "userId":        "string",
  "role":          "string",
  "action":        "string",
  "entity":        "string",
  "entityId":      "string",
  "previousValue": "object | null",
  "newValue":      "object | null",
  "ipAddress":     "string"
}
```

### Report

```jsonc
{
  "id":          "string",   // MongoDB _id
  "reportId":    "string",   // unique generated ID
  "type":        "string",
  "generatedAt": "string",   // ISO 8601
  "status":      "string",   // enum: Report Status
  "filePath":    "string",
  "createdAt":   "string",   // ISO 8601
  "updatedAt":   "string"    // ISO 8601
}
```

---

## 5. Health

### `GET /api/health`

> **No auth required.** Exempt from `/api/v1` prefix.

**Response `200`:**

```json
{
  "status": "ok"
}
```

---

## 6. Auth Endpoints

### `POST /api/v1/auth/login`

> **No auth required.**

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `email` | string | ✅ | User email |
| `password` | string | ✅ | Plaintext password |

```json
{
  "email": "admin@csnp.com",
  "password": "Admin123!"
}
```

**Response `200`:**

| Field | Type | Notes |
|---|---|---|
| `token` | string | Signed JWT |
| `user` | object | User object (see §4 User shape) |

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "665a1b2c3d4e5f6a7b8c9d0e",
    "email": "admin@csnp.com",
    "name": "Admin User",
    "role": "payer_ops"
  }
}
```

**Error `401`:**

```json
{
  "error": "Invalid email or password"
}
```

---

### `POST /api/v1/auth/refresh`

> **Auth required.** Send current valid token in `Authorization: Bearer` header.

**Request body:** _none_

**Response `200`:**

| Field | Type | Notes |
|---|---|---|
| `token` | string | New signed JWT |

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Error `401`:**

```json
{
  "error": "Token expired or invalid"
}
```

---

## 7. Dashboard Endpoints

### `GET /api/v1/dashboard/metrics`

> **Auth required.** Roles: all.

**Query params:** _none_

**Response `200`:**

| Field | Type | Notes |
|---|---|---|
| `enrollmentsByStatus` | object | Counts keyed by Enrollment Status subset |
| `enrollmentsByStatus.draft` | number | |
| `enrollmentsByStatus.submitted` | number | |
| `enrollmentsByStatus.approved` | number | |
| `enrollmentsByStatus.rejected` | number | |
| `eligibilityCounts` | object | |
| `eligibilityCounts.valid` | number | |
| `eligibilityCounts.expired` | number | |
| `eligibilityCounts.pending` | number | Pending reverification count |
| `openCareTasks` | number | Count of tasks with status `open` |
| `claimsByStatus` | object | |
| `claimsByStatus.submitted` | number | |
| `claimsByStatus.adjudicated` | number | |
| `claimsByStatus.denied` | number | |
| `complianceAlerts` | number | Count of active compliance alerts |
| `recentActivity` | array | Last 10 audit log entries |
| `recentActivity[].timestamp` | string | ISO 8601 |
| `recentActivity[].action` | string | |
| `recentActivity[].entity` | string | |
| `recentActivity[].entityId` | string | |
| `recentActivity[].userId` | string | |
| `enrollmentTrend` | array | Monthly enrollment counts (last 6 months) |
| `enrollmentTrend[].month` | string | e.g. `"2024-06"` |
| `enrollmentTrend[].count` | number | |

```json
{
  "enrollmentsByStatus": {
    "draft": 100,
    "submitted": 400,
    "approved": 600,
    "rejected": 100
  },
  "eligibilityCounts": {
    "valid": 1100,
    "expired": 50,
    "pending": 50
  },
  "openCareTasks": 30,
  "claimsByStatus": {
    "submitted": 900,
    "adjudicated": 800,
    "denied": 100
  },
  "complianceAlerts": 5,
  "recentActivity": [
    {
      "timestamp": "2024-07-01T14:30:00.000Z",
      "action": "create",
      "entity": "enrollment",
      "entityId": "ENR7890",
      "userId": "665a1b2c3d4e5f6a7b8c9d0e"
    }
  ],
  "enrollmentTrend": [
    { "month": "2024-02", "count": 180 },
    { "month": "2024-03", "count": 210 },
    { "month": "2024-04", "count": 195 },
    { "month": "2024-05", "count": 230 },
    { "month": "2024-06", "count": 250 },
    { "month": "2024-07", "count": 135 }
  ]
}
```

---

## 8. Eligibility Endpoints

### `POST /api/v1/eligibility/validate`

> **Auth required.** Roles: `payer_ops`, `claims`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `memberId` | string | ✅ | Member ID |
| `icd10Codes` | string[] | ✅ | Array of ICD-10 codes matching `^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$` |

```json
{
  "memberId": "M123456",
  "icd10Codes": ["E11.9", "I10"]
}
```

**Response `200`:**

| Field | Type | Notes |
|---|---|---|
| `memberId` | string | |
| `csnpCategory` | string | enum: CSNP Categories |
| `status` | string | enum: Eligibility Status |
| `effectiveDate` | string | ISO 8601 |

```json
{
  "memberId": "M123456",
  "csnpCategory": "diabetes",
  "status": "valid",
  "effectiveDate": "2024-07-01T00:00:00.000Z"
}
```

**Error `422`:** Business rule violation (invalid ICD-10, no CSNP match).

---

### `GET /api/v1/eligibility/:memberId`

> **Auth required.** Roles: all.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `memberId` | string | Member ID |

**Response `200`:** Full Eligibility Record (see §4).

**Error `404`:** Member eligibility not found.

---

### `POST /api/v1/eligibility/reverify`

> **Auth required.** Roles: `payer_ops`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `memberIds` | string[] | ✅ | Array of member IDs to re-verify |

```json
{
  "memberIds": ["M123456", "M789012"]
}
```

**Response `200`:**

| Field | Type | Notes |
|---|---|---|
| `results` | array | One entry per member |
| `results[].memberId` | string | |
| `results[].status` | string | enum: Eligibility Status |

```json
{
  "results": [
    { "memberId": "M123456", "status": "valid" },
    { "memberId": "M789012", "status": "expired" }
  ]
}
```

---

## 9. Enrollment Endpoints

### `POST /api/v1/enrollments`

> **Auth required.** Roles: `payer_ops`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `memberId` | string | ✅ | |
| `channel` | string | ✅ | enum: Enrollment Channel |
| `effectiveDate` | string | ✅ | ISO 8601 |
| `retroDate` | string | ❌ | ISO 8601 |
| `documents` | object[] | ❌ | `[{ type: string, file: string }]` (base64) |

```json
{
  "memberId": "M123456",
  "channel": "portal",
  "effectiveDate": "2024-07-01",
  "documents": [
    { "type": "proof_of_diagnosis", "file": "base64string..." }
  ]
}
```

**Response `201`:** Full Enrollment Record (see §4). Initial `status` is `"draft"`.

---

### `GET /api/v1/enrollments`

> **Auth required.** Roles: all.

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | number | `1` | 1-based |
| `pageSize` | number | `20` | Max `100` |
| `status` | string | _(none)_ | Filter by Enrollment Status enum |
| `search` | string | _(none)_ | Search by memberId or enrollmentId |

**Response `200`:**

```json
{
  "items": [ /* Enrollment Record[] */ ],
  "total": 142,
  "page": 1,
  "pageSize": 20
}
```

---

### `GET /api/v1/enrollments/:id`

> **Auth required.** Roles: all.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or enrollmentId |

**Response `200`:** Full Enrollment Record (see §4).

**Error `404`:** Enrollment not found.

---

### `PUT /api/v1/enrollments/:id`

> **Auth required.** Roles: `payer_ops`.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or enrollmentId |

**Request body:** Partial Enrollment fields to update.

| Field | Type | Required | Notes |
|---|---|---|---|
| `channel` | string | ❌ | enum: Enrollment Channel |
| `effectiveDate` | string | ❌ | ISO 8601 |
| `retroDate` | string | ❌ | ISO 8601 |
| `documents` | object[] | ❌ | |

**Response `200`:** Updated Enrollment Record (see §4).

**Error `404`:** Enrollment not found.

---

### `POST /api/v1/enrollments/:id/submit`

> **Auth required.** Roles: `payer_ops`.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or enrollmentId |

**Request body:** _none_

**Response `200`:** Updated Enrollment Record with workflow status advanced
(e.g. `status` → `"submitted"` or further through the pipeline).

**Error `404`:** Enrollment not found.
**Error `422`:** Enrollment not in a submittable state.

---

## 10. Care Management Endpoints

### `GET /api/v1/care`

> **Auth required.** Roles: `care_management`, `payer_ops`.

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | number | `1` | 1-based |
| `pageSize` | number | `20` | Max `100` |

**Response `200`:**

```json
{
  "items": [ /* Care Plan[] */ ],
  "total": 45,
  "page": 1,
  "pageSize": 20
}
```

---

### `GET /api/v1/care/:memberId`

> **Auth required.** Roles: `care_management`, `payer_ops`.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `memberId` | string | Member ID |

**Response `200`:** Full Care Plan (see §4).

**Error `404`:** Care plan not found for member.

---

### `POST /api/v1/care/trigger`

> **Auth required.** Roles: `care_management`, `payer_ops`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `memberId` | string | ✅ | |
| `program` | string | ✅ | Care program name |

```json
{
  "memberId": "M123456",
  "program": "diabetes_management"
}
```

**Response `201`:**

| Field | Type | Notes |
|---|---|---|
| `carePlanId` | string | ID of the created care plan |
| `workflowId` | string | ID of the triggered workflow |

```json
{
  "carePlanId": "665a1b2c3d4e5f6a7b8c9d0e",
  "workflowId": "WF-20240701-001"
}
```

---

### `POST /api/v1/care/hra`

> **Auth required.** Roles: `care_management`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `memberId` | string | ✅ | |
| `hraData` | object | ✅ | HRA assessment data (flexible schema) |

```json
{
  "memberId": "M123456",
  "hraData": {
    "physicalHealth": 3,
    "mentalHealth": 4,
    "socialDeterminants": 2,
    "medicationAdherence": 5,
    "fallRisk": 1,
    "notes": "Patient reports improved mobility"
  }
}
```

**Response `200`:** Updated Care Plan (see §4) with `hraResults` populated.

---

### `GET /api/v1/care/tasks`

> **Auth required.** Roles: `care_management`.

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | number | `1` | 1-based |
| `pageSize` | number | `20` | Max `100` |

**Response `200`:**

```json
{
  "items": [ /* Care Task[] */ ],
  "total": 87,
  "page": 1,
  "pageSize": 20
}
```

---

### `PUT /api/v1/care/tasks/:id`

> **Auth required.** Roles: `care_management`.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or taskId |

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `status` | string | ❌ | enum: Care Task Status |
| `type` | string | ❌ | |
| `dueDate` | string | ❌ | ISO 8601 |

```json
{
  "status": "completed"
}
```

**Response `200`:** Updated Care Task (see §4).

**Error `404`:** Task not found.

---

## 11. Benefits Endpoints

### `GET /api/v1/benefits`

> **Auth required.** Roles: all.

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | number | `1` | 1-based |
| `pageSize` | number | `20` | Max `100` |

**Response `200`:**

```json
{
  "items": [ /* Benefit[] */ ],
  "total": 12,
  "page": 1,
  "pageSize": 20
}
```

---

### `POST /api/v1/benefits`

> **Auth required.** Roles: `payer_ops`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `conditionCode` | string | ✅ | CSNP condition code |
| `partA` | boolean | ✅ | |
| `partB` | boolean | ✅ | |
| `partD` | boolean | ✅ | |
| `copays` | object | ✅ | |
| `copays.officeVisit` | number | ✅ | Non-negative |
| `copays.specialist` | number | ✅ | Non-negative |
| `deductibles` | object | ✅ | |
| `deductibles.medical` | number | ✅ | Non-negative |
| `deductibles.drug` | number | ✅ | Non-negative |
| `additionalBenefits` | string[] | ❌ | e.g. `["transportation", "meals"]` |

```json
{
  "conditionCode": "CHF",
  "partA": true,
  "partB": true,
  "partD": true,
  "copays": { "officeVisit": 20, "specialist": 40 },
  "deductibles": { "medical": 500, "drug": 100 },
  "additionalBenefits": ["transportation", "meals"]
}
```

**Response `201`:** Full Benefit record (see §4).

---

### `GET /api/v1/benefits/:id`

> **Auth required.** Roles: all.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or packageId |

**Response `200`:** Full Benefit record (see §4).

**Error `404`:** Benefit not found.

---

### `PUT /api/v1/benefits/:id`

> **Auth required.** Roles: `payer_ops`.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or packageId |

**Request body:** Partial Benefit fields to update (same fields as POST, all optional).

**Response `200`:** Updated Benefit record (see §4).

**Error `404`:** Benefit not found.

---

### `GET /api/v1/benefits/lookup`

> **Auth required.** Roles: all.

**Query params:**

| Param | Type | Required | Notes |
|---|---|---|---|
| `conditionCode` | string | ✅ | CSNP condition code |
| `serviceType` | string | ✅ | Service type to look up coverage for |

**Response `200`:**

| Field | Type | Notes |
|---|---|---|
| `benefit` | Benefit | The matching benefit record (see §4) |

```json
{
  "benefit": {
    "id": "665a1b2c3d4e5f6a7b8c9d0e",
    "packageId": "BEN12345",
    "conditionCode": "CHF",
    "partA": true,
    "partB": true,
    "partD": true,
    "copays": { "officeVisit": 20, "specialist": 40 },
    "deductibles": { "medical": 500, "drug": 100 },
    "additionalBenefits": ["transportation", "meals"],
    "createdAt": "2024-06-01T12:00:00.000Z",
    "updatedAt": "2024-06-01T12:00:00.000Z"
  }
}
```

**Error `404`:** No benefit found for the given condition/service combination.

---

## 12. Providers Endpoints

### `GET /api/v1/providers`

> **Auth required.** Roles: all.

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | number | `1` | 1-based |
| `pageSize` | number | `20` | Max `100` |
| `search` | string | _(none)_ | Search by name, NPI, or specialty |

**Response `200`:**

```json
{
  "items": [ /* Provider[] */ ],
  "total": 56,
  "page": 1,
  "pageSize": 20
}
```

---

### `POST /api/v1/providers`

> **Auth required.** Roles: `payer_ops`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `npi` | string | ✅ | National Provider Identifier (unique) |
| `name` | string | ✅ | |
| `specialty` | string | ✅ | |
| `contractDetails` | string | ❌ | |
| `networkTier` | string | ✅ | enum: Provider Network Tier |
| `csnpAffiliations` | string[] | ❌ | CSNP condition affiliations |

```json
{
  "npi": "1234567890",
  "name": "Dr. Jane Smith",
  "specialty": "Cardiology",
  "contractDetails": "Tier 1 contract, effective 2024",
  "networkTier": "in-network",
  "csnpAffiliations": ["cardiac"]
}
```

**Response `201`:** Full Provider record (see §4).

---

### `GET /api/v1/providers/:id`

> **Auth required.** Roles: all.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or providerId |

**Response `200`:** Full Provider record (see §4).

**Error `404`:** Provider not found.

---

### `PUT /api/v1/providers/:id`

> **Auth required.** Roles: `payer_ops`.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or providerId |

**Request body:** Partial Provider fields to update (same fields as POST, all optional).

**Response `200`:** Updated Provider record (see §4).

**Error `404`:** Provider not found.

---

### `POST /api/v1/providers/referrals`

> **Auth required.** Roles: `payer_ops`, `care_management`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `memberId` | string | ✅ | |
| `fromProviderId` | string | ✅ | Referring provider |
| `toProviderId` | string | ✅ | Receiving provider |
| `reason` | string | ✅ | Reason for referral |

```json
{
  "memberId": "M123456",
  "fromProviderId": "PROV001",
  "toProviderId": "PROV002",
  "reason": "Specialist consultation for cardiac condition"
}
```

**Response `201`:** Full Referral record (see §4). Initial `status` is `"pending"`.

---

### `GET /api/v1/providers/referrals/:id`

> **Auth required.** Roles: all.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or referralId |

**Response `200`:** Full Referral record (see §4).

**Error `404`:** Referral not found.

---

## 13. Claims Endpoints

### `POST /api/v1/claims`

> **Auth required.** Roles: `claims`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `memberId` | string | ✅ | |
| `enrollmentId` | string | ✅ | Must reference an approved enrollment |
| `serviceDate` | string | ✅ | ISO 8601 |
| `amount` | number | ✅ | Positive number |
| `serviceType` | string | ✅ | e.g. `"hospital"`, `"office"`, `"pharmacy"` |
| `diagnosisCodes` | string[] | ✅ | Valid ICD-10 codes |
| `procedureCodes` | string[] | ✅ | CPT/HCPCS codes |
| `priorAuthId` | string | ❌ | Prior authorization ID if applicable |

```json
{
  "memberId": "M123456",
  "enrollmentId": "ENR7890",
  "serviceDate": "2024-06-01",
  "amount": 1200.00,
  "serviceType": "hospital",
  "diagnosisCodes": ["I50.1"],
  "procedureCodes": ["99213"],
  "priorAuthId": "PA123"
}
```

**Response `201`:** Full Claim record (see §4). Initial `status` is `"submitted"`,
`adjudicationResult` is `null`.

---

### `GET /api/v1/claims`

> **Auth required.** Roles: all.

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | number | `1` | 1-based |
| `pageSize` | number | `20` | Max `100` |
| `status` | string | _(none)_ | Filter by Claim Status enum |
| `search` | string | _(none)_ | Search by claimId or memberId |

**Response `200`:**

```json
{
  "items": [ /* Claim[] */ ],
  "total": 320,
  "page": 1,
  "pageSize": 20
}
```

---

### `GET /api/v1/claims/:id`

> **Auth required.** Roles: all.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or claimId |

**Response `200`:** Full Claim record (see §4).

**Error `404`:** Claim not found.

---

### `POST /api/v1/claims/:id/adjudicate`

> **Auth required.** Roles: `claims`.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or claimId |

**Request body:** _none_ (adjudication runs server-side rules)

**Response `200`:** Updated Claim record (see §4) with `adjudicationResult` populated
and `status` set to `"adjudicated"` or `"denied"`.

```json
{
  "id": "665a1b2c3d4e5f6a7b8c9d0e",
  "claimId": "CLM789",
  "memberId": "M123456",
  "enrollmentId": "ENR7890",
  "status": "adjudicated",
  "serviceDate": "2024-06-01T00:00:00.000Z",
  "amount": 1200.00,
  "serviceType": "hospital",
  "diagnosisCodes": ["I50.1"],
  "procedureCodes": ["99213"],
  "adjudicationResult": {
    "covered": true,
    "copay": 40,
    "deductible": 500,
    "denialReason": null
  },
  "priorAuthId": "PA123",
  "createdAt": "2024-06-01T12:00:00.000Z",
  "updatedAt": "2024-06-01T12:05:00.000Z"
}
```

**Error `404`:** Claim not found.
**Error `422`:** Claim not in a submittable state for adjudication.

---

### `GET /api/v1/claims/prior-auth`

> **Auth required.** Roles: all.

**Query params:**

| Param | Type | Required | Notes |
|---|---|---|---|
| `memberId` | string | ✅ | |
| `serviceType` | string | ✅ | |

**Response `200`:**

| Field | Type | Notes |
|---|---|---|
| `authorized` | boolean | Whether prior auth is granted |
| `details` | object or null | Authorization details if applicable |

```json
{
  "authorized": true,
  "details": {
    "priorAuthId": "PA123",
    "serviceType": "hospital",
    "validUntil": "2024-12-31T23:59:59.000Z"
  }
}
```

---

## 14. Compliance Endpoints

### `GET /api/v1/compliance/audit-logs`

> **Auth required.** Roles: `payer_ops`, `qa_readonly`.

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | number | `1` | 1-based |
| `pageSize` | number | `20` | Max `100` |
| `entity` | string | _(none)_ | Filter by entity type (e.g. `"enrollment"`, `"claim"`) |
| `action` | string | _(none)_ | Filter by action (e.g. `"create"`, `"update"`) |
| `startDate` | string | _(none)_ | ISO 8601 — inclusive lower bound on `timestamp` |
| `endDate` | string | _(none)_ | ISO 8601 — inclusive upper bound on `timestamp` |

**Response `200`:**

```json
{
  "items": [ /* Audit Log[] */ ],
  "total": 1500,
  "page": 1,
  "pageSize": 20
}
```

---

### `GET /api/v1/compliance/reports`

> **Auth required.** Roles: `payer_ops`, `qa_readonly`.

**Query params:**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | number | `1` | 1-based |
| `pageSize` | number | `20` | Max `100` |

**Response `200`:**

```json
{
  "items": [ /* Report[] */ ],
  "total": 25,
  "page": 1,
  "pageSize": 20
}
```

---

### `POST /api/v1/compliance/reports/generate`

> **Auth required.** Roles: `payer_ops`.

**Request body:**

| Field | Type | Required | Notes |
|---|---|---|---|
| `type` | string | ✅ | Report type (e.g. `"cms_enrollment_extract"`, `"compliance_data"`, `"weekly_csnp_audit"`) |

```json
{
  "type": "weekly_csnp_audit"
}
```

**Response `201`:** Full Report record (see §4). Initial `status` is `"pending"`.

---

### `GET /api/v1/compliance/reports/:id`

> **Auth required.** Roles: `payer_ops`, `qa_readonly`.

**Path params:**

| Param | Type | Notes |
|---|---|---|
| `id` | string | MongoDB _id or reportId |

**Response `200`:** Full Report record (see §4).

**Error `404`:** Report not found.

---

## 15. Error Contract

All error responses use this shape:

```json
{
  "error": "Human-readable error message",
  "details": null
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `error` | string | ✅ | Short description of the error |
| `details` | any | ❌ | Additional context (validation errors, field-level messages, etc.) |

### Status Code Reference

| Code | Meaning | When |
|---|---|---|
| `200` | OK | Successful GET, PUT, POST (action) |
| `201` | Created | Successful POST (create) |
| `400` | Bad Request | Malformed request body, invalid query params, `pageSize > 100` |
| `401` | Unauthorized | Missing/invalid/expired JWT, **wrong login credentials** |
| `403` | Forbidden | Valid JWT but insufficient role for the endpoint |
| `404` | Not Found | Entity does not exist |
| `409` | Conflict | Duplicate unique field (e.g. duplicate NPI, duplicate enrollmentId) |
| `422` | Unprocessable Entity | Business rule violation (invalid ICD-10, enrollment not submittable, etc.) |
| `500` | Internal Server Error | Unexpected server error |

---

## RBAC Summary

| Endpoint | `payer_ops` | `claims` | `care_management` | `qa_readonly` |
|---|---|---|---|---|
| `POST /api/v1/auth/login` | ✅ (public) | ✅ (public) | ✅ (public) | ✅ (public) |
| `POST /api/v1/auth/refresh` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/v1/dashboard/metrics` | ✅ | ✅ | ✅ | ✅ |
| `POST /api/v1/eligibility/validate` | ✅ | ✅ | ❌ | ❌ |
| `GET /api/v1/eligibility/:memberId` | ✅ | ✅ | ✅ | ✅ |
| `POST /api/v1/eligibility/reverify` | ✅ | ❌ | ❌ | ❌ |
| `POST /api/v1/enrollments` | ✅ | ❌ | ❌ | ❌ |
| `GET /api/v1/enrollments` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/v1/enrollments/:id` | ✅ | ✅ | ✅ | ✅ |
| `PUT /api/v1/enrollments/:id` | ✅ | ❌ | ❌ | ❌ |
| `POST /api/v1/enrollments/:id/submit` | ✅ | ❌ | ❌ | ❌ |
| `GET /api/v1/benefits` | ✅ | ✅ | ✅ | ✅ |
| `POST /api/v1/benefits` | ✅ | ❌ | ❌ | ❌ |
| `GET /api/v1/benefits/:id` | ✅ | ✅ | ✅ | ✅ |
| `PUT /api/v1/benefits/:id` | ✅ | ❌ | ❌ | ❌ |
| `GET /api/v1/benefits/lookup` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/v1/providers` | ✅ | ✅ | ✅ | ✅ |
| `POST /api/v1/providers` | ✅ | ❌ | ❌ | ❌ |
| `GET /api/v1/providers/:id` | ✅ | ✅ | ✅ | ✅ |
| `PUT /api/v1/providers/:id` | ✅ | ❌ | ❌ | ❌ |
| `POST /api/v1/providers/referrals` | ✅ | ❌ | ✅ | ❌ |
| `GET /api/v1/providers/referrals/:id` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/v1/care` | ✅ | ❌ | ✅ | ❌ |
| `GET /api/v1/care/:memberId` | ✅ | ❌ | ✅ | ❌ |
| `POST /api/v1/care/trigger` | ✅ | ❌ | ✅ | ❌ |
| `POST /api/v1/care/hra` | ❌ | ❌ | ✅ | ❌ |
| `GET /api/v1/care/tasks` | ❌ | ❌ | ✅ | ❌ |
| `PUT /api/v1/care/tasks/:id` | ❌ | ❌ | ✅ | ❌ |
| `POST /api/v1/claims` | ❌ | ✅ | ❌ | ❌ |
| `GET /api/v1/claims` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/v1/claims/:id` | ✅ | ✅ | ✅ | ✅ |
| `POST /api/v1/claims/:id/adjudicate` | ❌ | ✅ | ❌ | ❌ |
| `GET /api/v1/claims/prior-auth` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/v1/compliance/audit-logs` | ✅ | ❌ | ❌ | ✅ |
| `GET /api/v1/compliance/reports` | ✅ | ❌ | ❌ | ✅ |
| `POST /api/v1/compliance/reports/generate` | ✅ | ❌ | ❌ | ❌ |
| `GET /api/v1/compliance/reports/:id` | ✅ | ❌ | ❌ | ✅ |
| `GET /api/health` | ✅ (public) | ✅ (public) | ✅ (public) | ✅ (public) |

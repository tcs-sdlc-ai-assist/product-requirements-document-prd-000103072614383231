import { useState, useEffect, useCallback } from 'react';
import { listClaims, submitClaim, adjudicateClaim, getPriorAuth } from '../services/api';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import Button from '../components/Button';
import FormField from '../components/FormField';
import Select from '../components/Select';
import Alert from '../components/Alert';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const CLAIM_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'adjudicated', label: 'Adjudicated' },
  { value: 'denied', label: 'Denied' },
];

const SERVICE_TYPE_OPTIONS = [
  { value: 'hospital', label: 'Hospital' },
  { value: 'office', label: 'Office' },
  { value: 'pharmacy', label: 'Pharmacy' },
];

/**
 * Format an ISO 8601 date string to a readable locale date.
 * @param {string|null|undefined} iso
 * @returns {string}
 */
function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

/**
 * Format a number as USD currency.
 * @param {number|null|undefined} amount
 * @returns {string}
 */
function formatCurrency(amount) {
  if (amount == null) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

/* ------------------------------------------------------------------ */
/*  Claims Management Page                                             */
/* ------------------------------------------------------------------ */

export default function Claims() {
  /* ---- Claims list state ---- */
  const [claims, setClaims] = useState([]);
  const [claimsTotal, setClaimsTotal] = useState(0);
  const [claimsLoading, setClaimsLoading] = useState(false);
  const [claimsError, setClaimsError] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortKey, setSortKey] = useState('');
  const [sortOrder, setSortOrder] = useState('none');

  /* ---- Modal state ---- */
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showPriorAuthModal, setShowPriorAuthModal] = useState(false);

  /* ---- Submit Claim form ---- */
  const [claimForm, setClaimForm] = useState({
    memberId: '',
    enrollmentId: '',
    serviceDate: '',
    amount: '',
    serviceType: 'hospital',
    diagnosisCodes: '',
    procedureCodes: '',
  });
  const [claimErrors, setClaimErrors] = useState({});
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState('');

  /* ---- Prior Auth form ---- */
  const [priorAuthForm, setPriorAuthForm] = useState({
    memberId: '',
    serviceType: 'hospital',
  });
  const [priorAuthErrors, setPriorAuthErrors] = useState({});
  const [priorAuthLoading, setPriorAuthLoading] = useState(false);
  const [priorAuthResult, setPriorAuthResult] = useState(null);

  /* ---- Adjudication loading ---- */
  const [adjudicatingId, setAdjudicatingId] = useState(null);

  /* ================================================================ */
  /*  Data fetching                                                    */
  /* ================================================================ */

  const fetchClaims = useCallback(async () => {
    setClaimsLoading(true);
    setClaimsError(null);
    try {
      const params = { page, pageSize };
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await listClaims(params);
      const body = res.data;
      setClaims(body?.items ?? []);
      setClaimsTotal(body?.total ?? 0);
    } catch (err) {
      setClaimsError(err.response?.data?.error || 'Failed to load claims');
      setClaims([]);
    } finally {
      setClaimsLoading(false);
    }
  }, [page, pageSize, statusFilter, search]);

  useEffect(() => {
    fetchClaims();
  }, [fetchClaims]);

  /* ================================================================ */
  /*  Submit Claim                                                     */
  /* ================================================================ */

  function validateClaimForm() {
    const errs = {};
    if (!claimForm.memberId.trim()) errs.memberId = 'Member ID is required';
    if (!claimForm.enrollmentId.trim()) errs.enrollmentId = 'Enrollment ID is required';
    if (!claimForm.serviceDate) errs.serviceDate = 'Service date is required';
    if (!claimForm.amount.trim()) {
      errs.amount = 'Amount is required';
    } else if (Number.isNaN(Number(claimForm.amount)) || Number(claimForm.amount) <= 0) {
      errs.amount = 'Amount must be a positive number';
    }
    if (!claimForm.serviceType) errs.serviceType = 'Service type is required';
    if (!claimForm.diagnosisCodes.trim()) errs.diagnosisCodes = 'At least one diagnosis code is required';
    if (!claimForm.procedureCodes.trim()) errs.procedureCodes = 'At least one procedure code is required';
    return errs;
  }

  async function handleClaimSubmit(e) {
    e.preventDefault();
    const errs = validateClaimForm();
    setClaimErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setClaimSubmitting(true);
    setClaimSuccess('');
    try {
      await submitClaim({
        memberId: claimForm.memberId.trim(),
        enrollmentId: claimForm.enrollmentId.trim(),
        serviceDate: claimForm.serviceDate,
        amount: Number(claimForm.amount),
        serviceType: claimForm.serviceType,
        diagnosisCodes: claimForm.diagnosisCodes
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        procedureCodes: claimForm.procedureCodes
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
      });
      setClaimSuccess('Claim submitted successfully');
      setClaimForm({
        memberId: '',
        enrollmentId: '',
        serviceDate: '',
        amount: '',
        serviceType: 'hospital',
        diagnosisCodes: '',
        procedureCodes: '',
      });
      setClaimErrors({});
      fetchClaims();
    } catch (err) {
      setClaimErrors({
        submit: err.response?.data?.error || 'Failed to submit claim',
      });
    } finally {
      setClaimSubmitting(false);
    }
  }

  function closeSubmitModal() {
    setShowSubmitModal(false);
    setClaimForm({
      memberId: '',
      enrollmentId: '',
      serviceDate: '',
      amount: '',
      serviceType: 'hospital',
      diagnosisCodes: '',
      procedureCodes: '',
    });
    setClaimErrors({});
    setClaimSuccess('');
  }

  /* ================================================================ */
  /*  Adjudicate                                                       */
  /* ================================================================ */

  async function handleAdjudicate(claimId) {
    setAdjudicatingId(claimId);
    try {
      await adjudicateClaim(claimId);
      fetchClaims();
    } catch {
      /* The table will still show the old status */
    } finally {
      setAdjudicatingId(null);
    }
  }

  /* ================================================================ */
  /*  Prior Auth                                                       */
  /* ================================================================ */

  function validatePriorAuthForm() {
    const errs = {};
    if (!priorAuthForm.memberId.trim()) errs.memberId = 'Member ID is required';
    if (!priorAuthForm.serviceType) errs.serviceType = 'Service type is required';
    return errs;
  }

  async function handlePriorAuthSubmit(e) {
    e.preventDefault();
    const errs = validatePriorAuthForm();
    setPriorAuthErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setPriorAuthLoading(true);
    setPriorAuthResult(null);
    try {
      const res = await getPriorAuth({
        memberId: priorAuthForm.memberId.trim(),
        serviceType: priorAuthForm.serviceType,
      });
      setPriorAuthResult(res.data);
    } catch (err) {
      setPriorAuthErrors({
        submit: err.response?.data?.error || 'Failed to check prior authorization',
      });
    } finally {
      setPriorAuthLoading(false);
    }
  }

  function closePriorAuthModal() {
    setShowPriorAuthModal(false);
    setPriorAuthForm({ memberId: '', serviceType: 'hospital' });
    setPriorAuthErrors({});
    setPriorAuthResult(null);
  }

  /* ================================================================ */
  /*  Sort handler                                                     */
  /* ================================================================ */

  function handleSort(key, order) {
    setSortKey(key);
    setSortOrder(order);
  }

  /* ================================================================ */
  /*  Search handler (debounced via DataTable is client-side;          */
  /*  we use a controlled input + effect for server-side search)       */
  /* ================================================================ */

  function handleSearchChange(e) {
    setSearch(e.target.value);
    setPage(1);
  }

  /* ================================================================ */
  /*  Column definitions                                               */
  /* ================================================================ */

  const columns = [
    { key: 'claimId', label: 'Claim ID', sortable: true },
    { key: 'memberId', label: 'Member ID', sortable: true },
    {
      key: 'status',
      label: 'Status',
      sortable: false,
      render: (val) => <StatusBadge status={val ?? 'submitted'} />,
    },
    {
      key: 'serviceDate',
      label: 'Service Date',
      sortable: true,
      render: (val) => formatDate(val),
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (val) => formatCurrency(val),
    },
    { key: 'serviceType', label: 'Service Type', sortable: true },
  ];

  /* ================================================================ */
  /*  Render                                                           */
  /* ================================================================ */

  return (
    <div className="space-y-8">
      {/* ---- Header ---- */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Claims Management
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Submit, review, and adjudicate claims.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => setShowPriorAuthModal(true)}>
            Prior Auth
          </Button>
          <Button size="sm" onClick={() => setShowSubmitModal(true)}>
            Submit Claim
          </Button>
        </div>
      </div>

      {/* ---- Filters ---- */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full max-w-xs">
          <FormField label="Search" id="claims-search">
            <input
              id="claims-search"
              type="text"
              value={search}
              onChange={handleSearchChange}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="Search by claim or member ID…"
            />
          </FormField>
        </div>
        <div className="w-full max-w-xs">
          <Select
            label="Status"
            id="claims-status-filter"
            options={CLAIM_STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by status"
          />
        </div>
      </div>

      {/* ---- Claims DataTable ---- */}
      <DataTable
        columns={columns}
        data={claims}
        loading={claimsLoading}
        error={claimsError}
        onRetry={fetchClaims}
        pagination
        page={page}
        pageSize={pageSize}
        total={claimsTotal}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onSort={handleSort}
        sortKey={sortKey}
        sortOrder={sortOrder}
        emptyMessage="No claims found"
        rowActions={(row) => (
          <div className="flex items-center justify-end gap-2">
            {row.status === 'submitted' && (
              <Button
                variant="secondary"
                size="sm"
                loading={adjudicatingId === row.id}
                disabled={adjudicatingId === row.id}
                onClick={() => handleAdjudicate(row.id)}
              >
                Adjudicate
              </Button>
            )}
          </div>
        )}
      />

      {/* ---- Submit Claim Modal ---- */}
      <Modal
        isOpen={showSubmitModal}
        onClose={closeSubmitModal}
        title="Submit Claim"
      >
        <form onSubmit={handleClaimSubmit} className="space-y-4" noValidate>
          {claimErrors.submit && (
            <Alert variant="error">{claimErrors.submit}</Alert>
          )}
          {claimSuccess && (
            <Alert variant="success">{claimSuccess}</Alert>
          )}

          <FormField
            label="Member ID"
            id="claim-memberId"
            required
            error={claimErrors.memberId}
          >
            <input
              id="claim-memberId"
              type="text"
              value={claimForm.memberId}
              onChange={(e) =>
                setClaimForm((prev) => ({ ...prev, memberId: e.target.value }))
              }
              aria-required="true"
              aria-invalid={claimErrors.memberId ? true : undefined}
              aria-describedby={claimErrors.memberId ? 'claim-memberId-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="e.g. M123456"
            />
          </FormField>

          <FormField
            label="Enrollment ID"
            id="claim-enrollmentId"
            required
            error={claimErrors.enrollmentId}
          >
            <input
              id="claim-enrollmentId"
              type="text"
              value={claimForm.enrollmentId}
              onChange={(e) =>
                setClaimForm((prev) => ({ ...prev, enrollmentId: e.target.value }))
              }
              aria-required="true"
              aria-invalid={claimErrors.enrollmentId ? true : undefined}
              aria-describedby={claimErrors.enrollmentId ? 'claim-enrollmentId-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="e.g. ENR7890"
            />
          </FormField>

          <FormField
            label="Service Date"
            id="claim-serviceDate"
            required
            error={claimErrors.serviceDate}
          >
            <input
              id="claim-serviceDate"
              type="date"
              value={claimForm.serviceDate}
              onChange={(e) =>
                setClaimForm((prev) => ({ ...prev, serviceDate: e.target.value }))
              }
              aria-required="true"
              aria-invalid={claimErrors.serviceDate ? true : undefined}
              aria-describedby={claimErrors.serviceDate ? 'claim-serviceDate-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <FormField
            label="Amount ($)"
            id="claim-amount"
            required
            error={claimErrors.amount}
          >
            <input
              id="claim-amount"
              type="number"
              step="0.01"
              min="0"
              value={claimForm.amount}
              onChange={(e) =>
                setClaimForm((prev) => ({ ...prev, amount: e.target.value }))
              }
              aria-required="true"
              aria-invalid={claimErrors.amount ? true : undefined}
              aria-describedby={claimErrors.amount ? 'claim-amount-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="e.g. 1200.00"
            />
          </FormField>

          <Select
            label="Service Type"
            id="claim-serviceType"
            required
            options={SERVICE_TYPE_OPTIONS}
            value={claimForm.serviceType}
            onChange={(e) =>
              setClaimForm((prev) => ({ ...prev, serviceType: e.target.value }))
            }
            error={claimErrors.serviceType}
          />

          <FormField
            label="Diagnosis Codes"
            id="claim-diagnosisCodes"
            required
            error={claimErrors.diagnosisCodes}
          >
            <input
              id="claim-diagnosisCodes"
              type="text"
              value={claimForm.diagnosisCodes}
              onChange={(e) =>
                setClaimForm((prev) => ({ ...prev, diagnosisCodes: e.target.value }))
              }
              aria-required="true"
              aria-invalid={claimErrors.diagnosisCodes ? true : undefined}
              aria-describedby={claimErrors.diagnosisCodes ? 'claim-diagnosisCodes-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="e.g. I50.1, E11.9"
            />
          </FormField>

          <FormField
            label="Procedure Codes"
            id="claim-procedureCodes"
            required
            error={claimErrors.procedureCodes}
          >
            <input
              id="claim-procedureCodes"
              type="text"
              value={claimForm.procedureCodes}
              onChange={(e) =>
                setClaimForm((prev) => ({ ...prev, procedureCodes: e.target.value }))
              }
              aria-required="true"
              aria-invalid={claimErrors.procedureCodes ? true : undefined}
              aria-describedby={claimErrors.procedureCodes ? 'claim-procedureCodes-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="e.g. 99213, 99214"
            />
          </FormField>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={closeSubmitModal}>
              Cancel
            </Button>
            <Button type="submit" loading={claimSubmitting} disabled={claimSubmitting}>
              Submit Claim
            </Button>
          </div>
        </form>
      </Modal>

      {/* ---- Prior Auth Modal ---- */}
      <Modal
        isOpen={showPriorAuthModal}
        onClose={closePriorAuthModal}
        title="Prior Authorization Check"
      >
        <form onSubmit={handlePriorAuthSubmit} className="space-y-4" noValidate>
          {priorAuthErrors.submit && (
            <Alert variant="error">{priorAuthErrors.submit}</Alert>
          )}

          <FormField
            label="Member ID"
            id="pa-memberId"
            required
            error={priorAuthErrors.memberId}
          >
            <input
              id="pa-memberId"
              type="text"
              value={priorAuthForm.memberId}
              onChange={(e) =>
                setPriorAuthForm((prev) => ({ ...prev, memberId: e.target.value }))
              }
              aria-required="true"
              aria-invalid={priorAuthErrors.memberId ? true : undefined}
              aria-describedby={priorAuthErrors.memberId ? 'pa-memberId-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="e.g. M123456"
            />
          </FormField>

          <Select
            label="Service Type"
            id="pa-serviceType"
            required
            options={SERVICE_TYPE_OPTIONS}
            value={priorAuthForm.serviceType}
            onChange={(e) =>
              setPriorAuthForm((prev) => ({ ...prev, serviceType: e.target.value }))
            }
            error={priorAuthErrors.serviceType}
          />

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={closePriorAuthModal}>
              Cancel
            </Button>
            <Button type="submit" loading={priorAuthLoading} disabled={priorAuthLoading}>
              Check Authorization
            </Button>
          </div>
        </form>

        {/* ---- Prior Auth Result ---- */}
        {priorAuthResult && (
          <div className="mt-6 rounded-md border border-border bg-surface-raised p-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground">
              Authorization Result
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-foreground-muted">Authorized:</span>
                <StatusBadge
                  status={priorAuthResult.authorized ? 'approved' : 'denied'}
                />
              </div>
              {priorAuthResult.details && (
                <>
                  {priorAuthResult.details.priorAuthId && (
                    <div className="flex items-center gap-2">
                      <span className="text-foreground-muted">Prior Auth ID:</span>
                      <span className="font-medium text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {priorAuthResult.details.priorAuthId}
                      </span>
                    </div>
                  )}
                  {priorAuthResult.details.serviceType && (
                    <div className="flex items-center gap-2">
                      <span className="text-foreground-muted">Service Type:</span>
                      <span className="text-foreground">
                        {priorAuthResult.details.serviceType}
                      </span>
                    </div>
                  )}
                  {priorAuthResult.details.validUntil && (
                    <div className="flex items-center gap-2">
                      <span className="text-foreground-muted">Valid Until:</span>
                      <span className="text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatDate(priorAuthResult.details.validUntil)}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

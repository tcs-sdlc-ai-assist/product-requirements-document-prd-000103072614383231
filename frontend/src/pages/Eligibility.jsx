import { useState, useCallback } from 'react';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  ClipboardCheck,
  AlertTriangle,
} from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import FormField from '../components/FormField';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import Alert from '../components/Alert';
import Skeleton from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/ToastProvider';
import {
  validateEligibility,
  getEligibility,
  reverifyEligibility,
} from '../services/api';

/* ------------------------------------------------------------------ */
/*  ICD-10 regex from the API contract                                 */
/* ------------------------------------------------------------------ */
const ICD10_RE = /^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$/;

/* ------------------------------------------------------------------ */
/*  Date formatter                                                     */
/* ------------------------------------------------------------------ */
function fmtDate(iso) {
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

/* ------------------------------------------------------------------ */
/*  CSNP category label lookup                                         */
/* ------------------------------------------------------------------ */
const CSNP_LABELS = {
  cardiac: 'Cardiac',
  diabetes: 'Diabetes',
  chronic_lung: 'Chronic Lung',
  esrd: 'ESRD',
  other: 'Other',
};

function csnpLabel(val) {
  return CSNP_LABELS[val] || val || '—';
}

/* ================================================================== */
/*  Eligibility Page                                                   */
/* ================================================================== */
export default function Eligibility() {
  const { addToast } = useToast();

  /* ---- Validate Eligibility ---- */
  const [valMemberId, setValMemberId] = useState('');
  const [valCodes, setValCodes] = useState('');
  const [valErrors, setValErrors] = useState({});
  const [valLoading, setValLoading] = useState(false);
  const [valResult, setValResult] = useState(null);
  const [valApiError, setValApiError] = useState('');

  /* ---- Look Up Member ---- */
  const [lookupId, setLookupId] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupData, setLookupData] = useState(null);
  const [lookupError, setLookupError] = useState('');

  /* ---- Batch Re-verify Modal ---- */
  const [showReverify, setShowReverify] = useState(false);
  const [reverifyIds, setReverifyIds] = useState('');
  const [reverifyLoading, setReverifyLoading] = useState(false);
  const [reverifyResults, setReverifyResults] = useState(null);
  const [reverifyError, setReverifyError] = useState('');

  /* ---------------------------------------------------------------- */
  /*  Validate Eligibility handler                                     */
  /* ---------------------------------------------------------------- */
  const handleValidate = useCallback(
    async (e) => {
      e.preventDefault();
      const errors = {};
      const memberId = valMemberId.trim();
      if (!memberId) errors.memberId = 'Member ID is required';

      const rawCodes = valCodes
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      if (rawCodes.length === 0) {
        errors.icd10Codes = 'At least one ICD-10 code is required';
      } else {
        const invalid = rawCodes.filter((c) => !ICD10_RE.test(c));
        if (invalid.length > 0) {
          errors.icd10Codes = `Invalid ICD-10 code(s): ${invalid.join(', ')}`;
        }
      }

      setValErrors(errors);
      if (Object.keys(errors).length > 0) return;

      setValLoading(true);
      setValApiError('');
      setValResult(null);
      try {
        const res = await validateEligibility({
          memberId,
          icd10Codes: rawCodes,
        });
        setValResult(res.data);
        addToast('Eligibility validated successfully', 'success');
      } catch (err) {
        const msg =
          err.response?.data?.error ||
          err.response?.data?.detail ||
          'Validation failed. Please try again.';
        setValApiError(msg);
      } finally {
        setValLoading(false);
      }
    },
    [valMemberId, valCodes, addToast],
  );

  /* ---------------------------------------------------------------- */
  /*  Look Up Member handler                                           */
  /* ---------------------------------------------------------------- */
  const handleLookup = useCallback(
    async (e) => {
      e.preventDefault();
      const memberId = lookupId.trim();
      if (!memberId) return;

      setLookupLoading(true);
      setLookupError('');
      setLookupData(null);
      try {
        const res = await getEligibility(memberId);
        setLookupData(res.data);
      } catch (err) {
        if (err.response?.status === 404) {
          setLookupError('No eligibility record found for this member.');
        } else {
          setLookupError(
            err.response?.data?.error ||
              err.response?.data?.detail ||
              'Failed to fetch eligibility record.',
          );
        }
      } finally {
        setLookupLoading(false);
      }
    },
    [lookupId],
  );

  /* ---------------------------------------------------------------- */
  /*  Batch Re-verify handler                                          */
  /* ---------------------------------------------------------------- */
  const handleReverify = useCallback(
    async (e) => {
      e.preventDefault();
      const ids = reverifyIds
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (ids.length === 0) return;

      setReverifyLoading(true);
      setReverifyError('');
      setReverifyResults(null);
      try {
        const res = await reverifyEligibility({ memberIds: ids });
        setReverifyResults(res.data?.results ?? []);
        addToast(
          `Re-verification completed for ${ids.length} member(s)`,
          'success',
        );
      } catch (err) {
        setReverifyError(
          err.response?.data?.error ||
            err.response?.data?.detail ||
            'Re-verification failed. Please try again.',
        );
      } finally {
        setReverifyLoading(false);
      }
    },
    [reverifyIds, addToast],
  );

  /* ================================================================ */
  /*  Render                                                           */
  /* ================================================================ */
  return (
    <div className="space-y-10">
      {/* Page header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Eligibility
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Validate C-SNP eligibility, look up member records, and batch
            re-verify.
          </p>
        </div>
        <Button
          variant="secondary"
          size="md"
          onClick={() => {
            setShowReverify(true);
            setReverifyIds('');
            setReverifyResults(null);
            setReverifyError('');
          }}
        >
          <RefreshCw size={16} strokeWidth={1.5} aria-hidden="true" />
          Batch Re-verify
        </Button>
      </div>

      {/* ---- Validate Eligibility ---- */}
      <Card title="Validate Eligibility">
        <form onSubmit={handleValidate} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Member ID"
              id="val-memberId"
              required
              error={valErrors.memberId}
            >
              <input
                id="val-memberId"
                type="text"
                value={valMemberId}
                onChange={(e) => setValMemberId(e.target.value)}
                placeholder="e.g. M123456"
                aria-required="true"
                aria-invalid={valErrors.memberId ? true : undefined}
                aria-describedby={
                  valErrors.memberId ? 'val-memberId-error' : undefined
                }
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted/60 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </FormField>

            <FormField
              label="ICD-10 Codes"
              id="val-icd10"
              required
              error={valErrors.icd10Codes}
            >
              <input
                id="val-icd10"
                type="text"
                value={valCodes}
                onChange={(e) => setValCodes(e.target.value)}
                placeholder="e.g. E11.9, I10"
                aria-required="true"
                aria-invalid={valErrors.icd10Codes ? true : undefined}
                aria-describedby={
                  valErrors.icd10Codes ? 'val-icd10-error' : undefined
                }
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted/60 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </FormField>
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit" loading={valLoading}>
              <ClipboardCheck
                size={16}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              Validate
            </Button>
          </div>
        </form>

        {/* Validation API error */}
        {valApiError && (
          <Alert variant="error" className="mt-5">
            {valApiError}
          </Alert>
        )}

        {/* Validation result */}
        {valResult && (
          <div className="mt-6 rounded-md border border-border bg-surface-raised p-5">
            <h4 className="mb-3 text-sm font-medium text-foreground">
              Validation Result
            </h4>
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-foreground-muted">Member ID</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {valResult.memberId}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">C-SNP Category</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {csnpLabel(valResult.csnpCategory)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Status</dt>
                <dd className="mt-0.5">
                  <StatusBadge status={valResult.status} />
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Effective Date</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(valResult.effectiveDate)}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Card>

      {/* ---- Look Up Member ---- */}
      <Card title="Look Up Member Eligibility">
        <form onSubmit={handleLookup} className="flex items-end gap-3">
          <FormField label="Member ID" id="lookup-memberId" className="flex-1">
            <input
              id="lookup-memberId"
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="Enter member ID"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted/60 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>
          <Button
            type="submit"
            variant="secondary"
            loading={lookupLoading}
            disabled={!lookupId.trim()}
          >
            <Search size={16} strokeWidth={1.5} aria-hidden="true" />
            Look Up
          </Button>
        </form>

        {/* Lookup loading skeleton */}
        {lookupLoading && (
          <div className="mt-6 space-y-3">
            <Skeleton variant="text" width="60%" height="1rem" />
            <Skeleton variant="text" width="80%" height="1rem" />
            <Skeleton variant="text" width="45%" height="1rem" />
          </div>
        )}

        {/* Lookup error */}
        {lookupError && (
          <Alert variant="error" className="mt-5">
            {lookupError}
          </Alert>
        )}

        {/* Lookup result */}
        {lookupData && !lookupLoading && (
          <div className="mt-6 rounded-md border border-border bg-surface-raised p-5">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck
                size={20}
                strokeWidth={1.5}
                className="text-primary-600 dark:text-primary-400"
                aria-hidden="true"
              />
              <h4 className="text-sm font-medium text-foreground">
                Eligibility Record
              </h4>
            </div>

            <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              <div>
                <dt className="text-foreground-muted">Member ID</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {lookupData.memberId}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">ICD-10 Codes</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {lookupData.icd10Codes?.join(', ') || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">C-SNP Category</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {csnpLabel(lookupData.csnpCategory)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Status</dt>
                <dd className="mt-0.5">
                  <StatusBadge status={lookupData.status} />
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Effective Date</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(lookupData.effectiveDate)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Retro Date</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(lookupData.retroDate)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">
                  Reverification Due Date
                </dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(lookupData.reverificationDueDate)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Created</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(lookupData.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Updated</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(lookupData.updatedAt)}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {/* Empty state when no lookup has been performed */}
        {!lookupData && !lookupLoading && !lookupError && (
          <EmptyState
            icon={Search}
            message="Enter a member ID above to look up their eligibility record."
            className="mt-4"
          />
        )}
      </Card>

      {/* ---- Batch Re-verify Modal ---- */}
      <Modal
        isOpen={showReverify}
        onClose={() => setShowReverify(false)}
        title="Batch Re-verify Eligibility"
      >
        <form onSubmit={handleReverify} className="space-y-5">
          <FormField
            label="Member IDs"
            id="reverify-ids"
            required
          >
            <textarea
              id="reverify-ids"
              rows={6}
              value={reverifyIds}
              onChange={(e) => setReverifyIds(e.target.value)}
              placeholder={'M123456\nM789012\nM345678'}
              aria-required="true"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted/60 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>
          <p className="text-xs text-foreground-muted">
            Enter one member ID per line.
          </p>

          {reverifyError && (
            <Alert variant="error">{reverifyError}</Alert>
          )}

          {reverifyResults && (
            <div className="rounded-md border border-border bg-surface-raised">
              <div className="border-b border-border px-4 py-2">
                <h4 className="text-xs font-medium uppercase tracking-wider text-foreground-muted">
                  Results
                </h4>
              </div>
              <ul className="divide-y divide-border">
                {reverifyResults.map((r) => (
                  <li
                    key={r.memberId}
                    className="flex items-center justify-between px-4 py-2.5 text-sm"
                  >
                    <span
                      className="font-medium text-foreground"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {r.memberId}
                    </span>
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => setShowReverify(false)}
            >
              {reverifyResults ? 'Close' : 'Cancel'}
            </Button>
            {!reverifyResults && (
              <Button
                type="submit"
                loading={reverifyLoading}
                disabled={
                  !reverifyIds
                    .split('\n')
                    .some((l) => l.trim())
                }
              >
                <RefreshCw
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Re-verify
              </Button>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}

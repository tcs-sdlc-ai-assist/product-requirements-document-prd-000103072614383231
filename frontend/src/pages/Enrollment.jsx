import { useState, useCallback, useMemo } from 'react';
import {
  Plus,
  Send,
  Eye,
  X,
} from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import Select from '../components/Select';
import Card from '../components/Card';
import Alert from '../components/Alert';
import Skeleton from '../components/Skeleton';
import { useToast } from '../components/ToastProvider';
import useFetch from '../hooks/useFetch';
import {
  listEnrollments,
  createEnrollment,
  getEnrollment,
  submitEnrollment,
} from '../services/api';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */
const ENROLLMENT_STATUSES = [
  { value: '', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'vcc_validated', label: 'VCC Validated' },
  { value: 'enriched', label: 'Enriched' },
  { value: 'cms_submitted', label: 'CMS Submitted' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const CHANNEL_OPTIONS = [
  { value: 'portal', label: 'Portal' },
  { value: 'paper', label: 'Paper' },
  { value: 'broker', label: 'Broker' },
  { value: 'provider', label: 'Provider' },
];

const CHANNEL_LABELS = {
  portal: 'Portal',
  paper: 'Paper',
  broker: 'Broker',
  provider: 'Provider',
};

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

/* ================================================================== */
/*  Enrollment Page                                                    */
/* ================================================================== */
export default function Enrollment() {
  const { addToast } = useToast();

  /* ---- List state ---- */
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortKey, setSortKey] = useState('');
  const [sortOrder, setSortOrder] = useState('ascending');

  /* ---- Create modal ---- */
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    memberId: '',
    channel: 'portal',
    effectiveDate: '',
  });
  const [createErrors, setCreateErrors] = useState({});
  const [createLoading, setCreateLoading] = useState(false);
  const [createApiError, setCreateApiError] = useState('');

  /* ---- Detail panel ---- */
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  /* ---- Submit action ---- */
  const [submittingId, setSubmittingId] = useState(null);

  /* ---------------------------------------------------------------- */
  /*  Fetch enrollments                                                */
  /* ---------------------------------------------------------------- */
  const fetchParams = useMemo(() => {
    const params = { page, pageSize };
    if (statusFilter) params.status = statusFilter;
    if (search.trim()) params.search = search.trim();
    return params;
  }, [page, pageSize, statusFilter, search]);

  const {
    data: listData,
    loading: listLoading,
    error: listError,
    refetch,
  } = useFetch(() => listEnrollments(fetchParams), [
    page,
    pageSize,
    statusFilter,
    search,
  ]);

  const items = listData?.items ?? [];
  const total = listData?.total ?? 0;

  /* ---------------------------------------------------------------- */
  /*  Table columns                                                    */
  /* ---------------------------------------------------------------- */
  const columns = useMemo(
    () => [
      {
        key: 'enrollmentId',
        label: 'Enrollment ID',
        sortable: true,
      },
      {
        key: 'memberId',
        label: 'Member ID',
        sortable: true,
      },
      {
        key: 'channel',
        label: 'Channel',
        sortable: true,
        render: (val) => CHANNEL_LABELS[val] || val || '—',
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        render: (val) => <StatusBadge status={val} />,
      },
      {
        key: 'effectiveDate',
        label: 'Effective Date',
        sortable: true,
        render: (val) => fmtDate(val),
      },
    ],
    [],
  );

  /* ---------------------------------------------------------------- */
  /*  Sort handler                                                     */
  /* ---------------------------------------------------------------- */
  const handleSort = useCallback((key, order) => {
    setSortKey(key);
    setSortOrder(order);
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Search handler (debounced reset to page 1)                       */
  /* ---------------------------------------------------------------- */
  const handleSearch = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Row click → detail                                               */
  /* ---------------------------------------------------------------- */
  const handleRowClick = useCallback(async (row) => {
    setDetailLoading(true);
    setDetailError('');
    setSelectedEnrollment(null);
    try {
      const res = await getEnrollment(row.id);
      setSelectedEnrollment(res.data);
    } catch (err) {
      setDetailError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          'Failed to load enrollment details.',
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Submit enrollment handler                                        */
  /* ---------------------------------------------------------------- */
  const handleSubmitEnrollment = useCallback(
    async (id) => {
      setSubmittingId(id);
      try {
        await submitEnrollment(id);
        addToast('Enrollment submitted successfully', 'success');
        refetch();
        if (selectedEnrollment?.id === id) {
          try {
            const res = await getEnrollment(id);
            setSelectedEnrollment(res.data);
          } catch {
            /* detail refresh is best-effort */
          }
        }
      } catch (err) {
        const msg =
          err.response?.data?.error ||
          err.response?.data?.detail ||
          'Failed to submit enrollment.';
        addToast(msg, 'error');
      } finally {
        setSubmittingId(null);
      }
    },
    [addToast, refetch, selectedEnrollment],
  );

  /* ---------------------------------------------------------------- */
  /*  Create enrollment handler                                        */
  /* ---------------------------------------------------------------- */
  const handleCreate = useCallback(
    async (e) => {
      e.preventDefault();
      const errors = {};
      if (!createForm.memberId.trim())
        errors.memberId = 'Member ID is required';
      if (!createForm.effectiveDate)
        errors.effectiveDate = 'Effective date is required';

      setCreateErrors(errors);
      if (Object.keys(errors).length > 0) return;

      setCreateLoading(true);
      setCreateApiError('');
      try {
        await createEnrollment({
          memberId: createForm.memberId.trim(),
          channel: createForm.channel,
          effectiveDate: createForm.effectiveDate,
        });
        addToast('Enrollment created successfully', 'success');
        setShowCreate(false);
        setCreateForm({ memberId: '', channel: 'portal', effectiveDate: '' });
        setCreateErrors({});
        refetch();
      } catch (err) {
        setCreateApiError(
          err.response?.data?.error ||
            err.response?.data?.detail ||
            'Failed to create enrollment.',
        );
      } finally {
        setCreateLoading(false);
      }
    },
    [createForm, addToast, refetch],
  );

  /* ---------------------------------------------------------------- */
  /*  Row actions                                                      */
  /* ---------------------------------------------------------------- */
  const rowActions = useCallback(
    (row) => (
      <div className="flex items-center justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            handleRowClick(row);
          }}
          aria-label={`View enrollment ${row.enrollmentId}`}
        >
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          View
        </Button>
        {row.status === 'draft' && (
          <Button
            variant="primary"
            size="sm"
            loading={submittingId === row.id}
            onClick={(e) => {
              e.stopPropagation();
              handleSubmitEnrollment(row.id);
            }}
            aria-label={`Submit enrollment ${row.enrollmentId}`}
          >
            <Send size={14} strokeWidth={1.5} aria-hidden="true" />
            Submit
          </Button>
        )}
      </div>
    ),
    [handleRowClick, handleSubmitEnrollment, submittingId],
  );

  /* ================================================================ */
  /*  Render                                                           */
  /* ================================================================ */
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Enrollments
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Manage C-SNP enrollment applications and submissions.
          </p>
        </div>
        <Button
          onClick={() => {
            setShowCreate(true);
            setCreateForm({
              memberId: '',
              channel: 'portal',
              effectiveDate: '',
            });
            setCreateErrors({});
            setCreateApiError('');
          }}
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
          New Enrollment
        </Button>
      </div>

      {/* Filters row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full sm:w-56">
          <Select
            label="Status"
            id="enrollment-status-filter"
            options={ENROLLMENT_STATUSES}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="flex-1">
          <FormField label="Search" id="enrollment-search">
            <input
              id="enrollment-search"
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by member ID or enrollment ID…"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted/60 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>
        </div>
      </div>

      {/* Data table */}
      <DataTable
        columns={columns}
        data={items}
        loading={listLoading}
        error={
          listError
            ? listError.response?.data?.error ||
              listError.message ||
              'Failed to load enrollments'
            : undefined
        }
        onRetry={refetch}
        pagination
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onSort={handleSort}
        sortKey={sortKey}
        sortOrder={sortOrder}
        rowActions={rowActions}
        onRowClick={handleRowClick}
        emptyMessage="No enrollments found"
      />

      {/* ---- Detail panel ---- */}
      {(selectedEnrollment || detailLoading || detailError) && (
        <Card
          title="Enrollment Detail"
          className="relative"
          footer={
            selectedEnrollment?.status === 'draft' ? (
              <div className="flex justify-end">
                <Button
                  size="sm"
                  loading={submittingId === selectedEnrollment?.id}
                  onClick={() =>
                    handleSubmitEnrollment(selectedEnrollment.id)
                  }
                >
                  <Send size={14} strokeWidth={1.5} aria-hidden="true" />
                  Submit Enrollment
                </Button>
              </div>
            ) : undefined
          }
        >
          {/* Close button */}
          <button
            type="button"
            onClick={() => {
              setSelectedEnrollment(null);
              setDetailError('');
            }}
            className="absolute right-4 top-4 rounded-md p-1 text-foreground-muted hover:text-foreground hover:bg-surface-raised transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Close detail panel"
          >
            <X size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>

          {detailLoading && (
            <div className="space-y-3">
              <Skeleton variant="text" width="50%" height="1rem" />
              <Skeleton variant="text" width="70%" height="1rem" />
              <Skeleton variant="text" width="40%" height="1rem" />
              <Skeleton variant="text" width="60%" height="1rem" />
            </div>
          )}

          {detailError && (
            <Alert variant="error">{detailError}</Alert>
          )}

          {selectedEnrollment && !detailLoading && (
            <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              <div>
                <dt className="text-foreground-muted">Enrollment ID</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {selectedEnrollment.enrollmentId}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Member ID</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {selectedEnrollment.memberId}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Channel</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {CHANNEL_LABELS[selectedEnrollment.channel] ||
                    selectedEnrollment.channel}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Status</dt>
                <dd className="mt-0.5">
                  <StatusBadge status={selectedEnrollment.status} />
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Effective Date</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(selectedEnrollment.effectiveDate)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Retro Date</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(selectedEnrollment.retroDate)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">VCC Status</dt>
                <dd className="mt-0.5">
                  <StatusBadge status={selectedEnrollment.vccStatus} />
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">TRR Status</dt>
                <dd className="mt-0.5">
                  <StatusBadge status={selectedEnrollment.trrStatus} />
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">CMS Submission Date</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(selectedEnrollment.cmsSubmissionDate)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Created</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(selectedEnrollment.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-muted">Updated</dt>
                <dd
                  className="mt-0.5 font-medium text-foreground"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {fmtDate(selectedEnrollment.updatedAt)}
                </dd>
              </div>
            </dl>
          )}
        </Card>
      )}

      {/* ---- Create Enrollment Modal ---- */}
      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="New Enrollment"
      >
        <form onSubmit={handleCreate} className="space-y-5">
          <FormField
            label="Member ID"
            id="create-memberId"
            required
            error={createErrors.memberId}
          >
            <input
              id="create-memberId"
              type="text"
              value={createForm.memberId}
              onChange={(e) =>
                setCreateForm((prev) => ({
                  ...prev,
                  memberId: e.target.value,
                }))
              }
              placeholder="e.g. M123456"
              aria-required="true"
              aria-invalid={createErrors.memberId ? true : undefined}
              aria-describedby={
                createErrors.memberId ? 'create-memberId-error' : undefined
              }
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted/60 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <Select
            label="Channel"
            id="create-channel"
            required
            options={CHANNEL_OPTIONS}
            value={createForm.channel}
            onChange={(e) =>
              setCreateForm((prev) => ({
                ...prev,
                channel: e.target.value,
              }))
            }
          />

          <FormField
            label="Effective Date"
            id="create-effectiveDate"
            required
            error={createErrors.effectiveDate}
          >
            <input
              id="create-effectiveDate"
              type="date"
              value={createForm.effectiveDate}
              onChange={(e) =>
                setCreateForm((prev) => ({
                  ...prev,
                  effectiveDate: e.target.value,
                }))
              }
              aria-required="true"
              aria-invalid={createErrors.effectiveDate ? true : undefined}
              aria-describedby={
                createErrors.effectiveDate
                  ? 'create-effectiveDate-error'
                  : undefined
              }
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          {createApiError && (
            <Alert variant="error">{createApiError}</Alert>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => setShowCreate(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={createLoading}>
              <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
              Create Enrollment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

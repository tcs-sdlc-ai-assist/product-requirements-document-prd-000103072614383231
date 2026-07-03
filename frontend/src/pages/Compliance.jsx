import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { ShieldCheck, FileText, Eye } from 'lucide-react';
import Tabs from '../components/Tabs';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import Select from '../components/Select';
import {
  listAuditLogs,
  listReports,
  generateReport,
  getReport,
} from '../services/api';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const TAB_ITEMS = [
  { key: 'audit', label: 'Audit Logs' },
  { key: 'reports', label: 'Reports' },
];

const ENTITY_OPTIONS = [
  { value: '', label: 'All Entities' },
  { value: 'eligibility', label: 'Eligibility' },
  { value: 'enrollment', label: 'Enrollment' },
  { value: 'care_plan', label: 'Care Plan' },
  { value: 'care_task', label: 'Care Task' },
  { value: 'claim', label: 'Claim' },
  { value: 'provider', label: 'Provider' },
  { value: 'benefit', label: 'Benefit' },
  { value: 'referral', label: 'Referral' },
];

const REPORT_TYPE_OPTIONS = [
  { value: 'compliance_summary', label: 'Compliance Summary' },
  { value: 'audit_trail', label: 'Audit Trail' },
  { value: 'enrollment_report', label: 'Enrollment Report' },
  { value: 'claims_report', label: 'Claims Report' },
];

const DEFAULT_PAGE_SIZE = 20;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

/**
 * Format an ISO 8601 date string to a readable date + time.
 *
 * @param {string|null|undefined} iso
 * @returns {string}
 */
function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return iso;
  }
}

/**
 * Format a report type slug into a human-readable label.
 *
 * @param {string} type
 * @returns {string}
 */
function formatReportType(type) {
  return type
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/* ------------------------------------------------------------------ */
/*  Audit Logs Tab                                                     */
/* ------------------------------------------------------------------ */

const AUDIT_COLUMNS = [
  {
    key: 'timestamp',
    label: 'Timestamp',
    sortable: true,
    render: (val) => (
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
        {formatDateTime(val)}
      </span>
    ),
  },
  { key: 'userId', label: 'User ID' },
  { key: 'role', label: 'Role' },
  { key: 'action', label: 'Action' },
  { key: 'entity', label: 'Entity' },
  { key: 'entityId', label: 'Entity ID' },
];

function AuditLogsTab() {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* Filters */
  const [entityFilter, setEntityFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, pageSize };
      if (entityFilter) params.entity = entityFilter;
      if (actionFilter.trim()) params.action = actionFilter.trim();
      if (startDate) params.startDate = new Date(startDate).toISOString();
      if (endDate) params.endDate = new Date(endDate).toISOString();

      const res = await listAuditLogs(params);
      const body = res.data;
      setData(body?.items ?? []);
      setTotal(body?.total ?? 0);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load audit logs');
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, entityFilter, actionFilter, startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleApplyFilters = useCallback(() => {
    setPage(1);
  }, []);

  const handleClearFilters = useCallback(() => {
    setEntityFilter('');
    setActionFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  }, []);

  return (
    <div className="space-y-6">
      {/* Filter controls */}
      <div className="rounded-md border border-border bg-surface p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Entity"
            id="audit-entity-filter"
            options={ENTITY_OPTIONS}
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
          />

          <FormField label="Action" id="audit-action-filter">
            <input
              id="audit-action-filter"
              type="text"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              placeholder="e.g. create, update"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <FormField label="Start Date" id="audit-start-date">
            <input
              id="audit-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <FormField label="End Date" id="audit-end-date">
            <input
              id="audit-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Button size="sm" onClick={handleApplyFilters}>
            Apply Filters
          </Button>
          <Button variant="ghost" size="sm" onClick={handleClearFilters}>
            Clear
          </Button>
        </div>
      </div>

      {/* Data table */}
      <DataTable
        columns={AUDIT_COLUMNS}
        data={data}
        loading={loading}
        error={error}
        onRetry={fetchData}
        searchable
        searchPlaceholder="Search audit logs…"
        pagination
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        emptyMessage="No audit logs found"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Reports Tab                                                        */
/* ------------------------------------------------------------------ */

const REPORT_COLUMNS = [
  { key: 'reportId', label: 'Report ID' },
  {
    key: 'type',
    label: 'Type',
    render: (val) => formatReportType(val ?? ''),
  },
  {
    key: 'generatedAt',
    label: 'Generated At',
    sortable: true,
    render: (val) => (
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
        {formatDateTime(val)}
      </span>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    render: (val) => <StatusBadge status={val ?? 'pending'} />,
  },
];

function ReportsTab() {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* Generate report modal */
  const [generateOpen, setGenerateOpen] = useState(false);
  const [reportType, setReportType] = useState('compliance_summary');
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState('');

  /* View report modal */
  const [viewOpen, setViewOpen] = useState(false);
  const [viewReport, setViewReport] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listReports({ page, pageSize });
      const body = res.data;
      setData(body?.items ?? []);
      setTotal(body?.total ?? 0);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load reports');
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* Generate report */
  const handleGenerate = useCallback(async () => {
    setGenerating(true);
    setGenerateError('');
    try {
      await generateReport({ type: reportType });
      setGenerateOpen(false);
      setReportType('compliance_summary');
      setPage(1);
      fetchData();
    } catch (err) {
      setGenerateError(
        err?.response?.data?.error || 'Failed to generate report',
      );
    } finally {
      setGenerating(false);
    }
  }, [reportType, fetchData]);

  /* View report details */
  const handleView = useCallback(async (row) => {
    setViewOpen(true);
    setViewLoading(true);
    setViewError(null);
    setViewReport(null);
    try {
      const res = await getReport(row.id);
      setViewReport(res.data);
    } catch (err) {
      setViewError(
        err?.response?.data?.error || 'Failed to load report details',
      );
    } finally {
      setViewLoading(false);
    }
  }, []);

  const handleCloseView = useCallback(() => {
    setViewOpen(false);
    setViewReport(null);
    setViewError(null);
  }, []);

  const handleCloseGenerate = useCallback(() => {
    setGenerateOpen(false);
    setGenerateError('');
    setReportType('compliance_summary');
  }, []);

  const rowActions = useCallback(
    (row) => (
      <Button
        variant="ghost"
        size="sm"
        onClick={(e) => {
          e.stopPropagation();
          handleView(row);
        }}
        aria-label={`View report ${row.reportId ?? row.id}`}
      >
        <Eye size={16} strokeWidth={1.5} aria-hidden="true" />
        <span className="hidden sm:inline">View</span>
      </Button>
    ),
    [handleView],
  );

  return (
    <div className="space-y-6">
      {/* Header with generate button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-foreground-muted">
          Manage and generate compliance reports.
        </p>
        <Button size="sm" onClick={() => setGenerateOpen(true)}>
          <FileText size={16} strokeWidth={1.5} aria-hidden="true" />
          Generate Report
        </Button>
      </div>

      {/* Data table */}
      <DataTable
        columns={REPORT_COLUMNS}
        data={data}
        loading={loading}
        error={error}
        onRetry={fetchData}
        searchable
        searchPlaceholder="Search reports…"
        pagination
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        rowActions={rowActions}
        emptyMessage="No reports generated yet"
      />

      {/* Generate Report Modal */}
      <Modal
        isOpen={generateOpen}
        onClose={handleCloseGenerate}
        title="Generate Report"
      >
        <div className="space-y-4">
          <Select
            label="Report Type"
            id="generate-report-type"
            options={REPORT_TYPE_OPTIONS}
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            required
          />

          {generateError && (
            <p role="alert" className="text-xs text-error-600 dark:text-error-400">
              {generateError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCloseGenerate}
              disabled={generating}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleGenerate}
              loading={generating}
              disabled={generating}
            >
              Generate
            </Button>
          </div>
        </div>
      </Modal>

      {/* View Report Modal */}
      <Modal
        isOpen={viewOpen}
        onClose={handleCloseView}
        title="Report Details"
      >
        {viewLoading && (
          <div className="space-y-3">
            <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700" />
          </div>
        )}

        {viewError && (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-error-600 dark:text-error-400">
              {viewError}
            </p>
            <Button variant="secondary" size="sm" onClick={handleCloseView}>
              Close
            </Button>
          </div>
        )}

        {!viewLoading && !viewError && viewReport && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div>
                <dt className="font-medium text-foreground-muted">Report ID</dt>
                <dd className="mt-0.5 text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {viewReport.reportId}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground-muted">Type</dt>
                <dd className="mt-0.5 text-foreground">
                  {formatReportType(viewReport.type ?? '')}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground-muted">Status</dt>
                <dd className="mt-0.5">
                  <StatusBadge status={viewReport.status ?? 'pending'} />
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground-muted">Generated At</dt>
                <dd className="mt-0.5 text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatDateTime(viewReport.generatedAt)}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground-muted">File Path</dt>
                <dd className="mt-0.5 text-foreground break-all">
                  {viewReport.filePath || '—'}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-foreground-muted">Created At</dt>
                <dd className="mt-0.5 text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatDateTime(viewReport.createdAt)}
                </dd>
              </div>
            </dl>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={handleCloseView}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Compliance Page                                                    */
/* ------------------------------------------------------------------ */

export default function Compliance() {
  const [activeTab, setActiveTab] = useState('audit');

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <div className="flex items-center gap-3">
          <ShieldCheck
            size={24}
            strokeWidth={1.5}
            className="text-primary-600 dark:text-primary-400"
            aria-hidden="true"
          />
          <h1 className="text-2xl font-semibold text-foreground">
            Compliance
          </h1>
        </div>
        <p className="mt-1 text-sm text-foreground-muted">
          Audit logs and compliance reports for the C-SNP Lifecycle platform.
        </p>
      </div>

      {/* Tabs */}
      <Tabs tabs={TAB_ITEMS} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab panels */}
      <div role="tabpanel" aria-label={activeTab === 'audit' ? 'Audit Logs' : 'Reports'}>
        {activeTab === 'audit' && <AuditLogsTab />}
        {activeTab === 'reports' && <ReportsTab />}
      </div>
    </div>
  );
}

Compliance.propTypes = {};

import { useState, useEffect, useCallback } from 'react';
import { listCarePlans, triggerCare, submitHRA, listCareTasks, updateCareTask } from '../services/api';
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

const CARE_PLAN_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'pending', label: 'Pending' },
];

const CARE_TASK_STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PROGRAM_OPTIONS = [
  { value: 'cardiac_care', label: 'Cardiac Care' },
  { value: 'diabetes_management', label: 'Diabetes Management' },
  { value: 'chronic_lung_care', label: 'Chronic Lung Care' },
];

const RISK_LEVEL_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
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

/* ------------------------------------------------------------------ */
/*  Care Management Page                                               */
/* ------------------------------------------------------------------ */

export default function Care() {
  /* ---- Care Plans state ---- */
  const [plans, setPlans] = useState([]);
  const [plansTotal, setPlansTotal] = useState(0);
  const [plansLoading, setPlansLoading] = useState(false);
  const [plansError, setPlansError] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [statusFilter, setStatusFilter] = useState('');
  const [sortKey, setSortKey] = useState('');
  const [sortOrder, setSortOrder] = useState('none');

  /* ---- Care Tasks state ---- */
  const [tasks, setTasks] = useState([]);
  const [tasksTotal, setTasksTotal] = useState(0);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState(null);
  const [taskPage, setTaskPage] = useState(1);
  const [taskPageSize, setTaskPageSize] = useState(20);

  /* ---- Modal state ---- */
  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [showHRAModal, setShowHRAModal] = useState(false);

  /* ---- Trigger Care form ---- */
  const [triggerForm, setTriggerForm] = useState({ memberId: '', program: '' });
  const [triggerErrors, setTriggerErrors] = useState({});
  const [triggerSubmitting, setTriggerSubmitting] = useState(false);
  const [triggerSuccess, setTriggerSuccess] = useState('');

  /* ---- HRA form ---- */
  const [hraForm, setHraForm] = useState({
    memberId: '',
    assessmentScore: '',
    riskLevel: 'low',
    notes: '',
  });
  const [hraErrors, setHraErrors] = useState({});
  const [hraSubmitting, setHraSubmitting] = useState(false);
  const [hraSuccess, setHraSuccess] = useState('');

  /* ---- Task status update ---- */
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  /* ================================================================ */
  /*  Data fetching                                                    */
  /* ================================================================ */

  const fetchPlans = useCallback(async () => {
    setPlansLoading(true);
    setPlansError(null);
    try {
      const params = { page, pageSize };
      if (statusFilter) params.status = statusFilter;
      const res = await listCarePlans(params);
      const body = res.data;
      setPlans(body?.items ?? []);
      setPlansTotal(body?.total ?? 0);
    } catch (err) {
      setPlansError(err.response?.data?.error || 'Failed to load care plans');
      setPlans([]);
    } finally {
      setPlansLoading(false);
    }
  }, [page, pageSize, statusFilter]);

  const fetchTasks = useCallback(async () => {
    setTasksLoading(true);
    setTasksError(null);
    try {
      const params = { page: taskPage, pageSize: taskPageSize };
      const res = await listCareTasks(params);
      const body = res.data;
      setTasks(body?.items ?? []);
      setTasksTotal(body?.total ?? 0);
    } catch (err) {
      setTasksError(err.response?.data?.error || 'Failed to load care tasks');
      setTasks([]);
    } finally {
      setTasksLoading(false);
    }
  }, [taskPage, taskPageSize]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  /* ================================================================ */
  /*  Trigger Care                                                     */
  /* ================================================================ */

  function validateTriggerForm() {
    const errs = {};
    if (!triggerForm.memberId.trim()) errs.memberId = 'Member ID is required';
    if (!triggerForm.program) errs.program = 'Program is required';
    return errs;
  }

  async function handleTriggerSubmit(e) {
    e.preventDefault();
    const errs = validateTriggerForm();
    setTriggerErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setTriggerSubmitting(true);
    setTriggerSuccess('');
    try {
      await triggerCare({
        memberId: triggerForm.memberId.trim(),
        program: triggerForm.program,
      });
      setTriggerSuccess('Care plan triggered successfully');
      setTriggerForm({ memberId: '', program: '' });
      setTriggerErrors({});
      fetchPlans();
    } catch (err) {
      setTriggerErrors({
        submit: err.response?.data?.error || 'Failed to trigger care plan',
      });
    } finally {
      setTriggerSubmitting(false);
    }
  }

  function closeTriggerModal() {
    setShowTriggerModal(false);
    setTriggerForm({ memberId: '', program: '' });
    setTriggerErrors({});
    setTriggerSuccess('');
  }

  /* ================================================================ */
  /*  Submit HRA                                                       */
  /* ================================================================ */

  function validateHRAForm() {
    const errs = {};
    if (!hraForm.memberId.trim()) errs.memberId = 'Member ID is required';
    if (!hraForm.assessmentScore.trim()) {
      errs.assessmentScore = 'Assessment score is required';
    } else if (Number.isNaN(Number(hraForm.assessmentScore))) {
      errs.assessmentScore = 'Assessment score must be a number';
    }
    if (!hraForm.riskLevel) errs.riskLevel = 'Risk level is required';
    return errs;
  }

  async function handleHRASubmit(e) {
    e.preventDefault();
    const errs = validateHRAForm();
    setHraErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setHraSubmitting(true);
    setHraSuccess('');
    try {
      await submitHRA({
        memberId: hraForm.memberId.trim(),
        hraData: {
          assessmentScore: Number(hraForm.assessmentScore),
          riskLevel: hraForm.riskLevel,
          notes: hraForm.notes.trim(),
        },
      });
      setHraSuccess('HRA submitted successfully');
      setHraForm({ memberId: '', assessmentScore: '', riskLevel: 'low', notes: '' });
      setHraErrors({});
      fetchPlans();
    } catch (err) {
      setHraErrors({
        submit: err.response?.data?.error || 'Failed to submit HRA',
      });
    } finally {
      setHraSubmitting(false);
    }
  }

  function closeHRAModal() {
    setShowHRAModal(false);
    setHraForm({ memberId: '', assessmentScore: '', riskLevel: 'low', notes: '' });
    setHraErrors({});
    setHraSuccess('');
  }

  /* ================================================================ */
  /*  Task status update                                               */
  /* ================================================================ */

  async function handleTaskStatusChange(taskId, newStatus) {
    setUpdatingTaskId(taskId);
    try {
      await updateCareTask(taskId, { status: newStatus });
      fetchTasks();
    } catch {
      /* Silently degrade — the table will show the old status */
    } finally {
      setUpdatingTaskId(null);
    }
  }

  /* ================================================================ */
  /*  Sort handler                                                     */
  /* ================================================================ */

  function handleSort(key, order) {
    setSortKey(key);
    setSortOrder(order);
  }

  /* ================================================================ */
  /*  Column definitions                                               */
  /* ================================================================ */

  const planColumns = [
    { key: 'memberId', label: 'Member ID', sortable: true },
    { key: 'program', label: 'Program', sortable: true },
    {
      key: 'status',
      label: 'Status',
      sortable: false,
      render: (val) => <StatusBadge status={val ?? 'pending'} />,
    },
    { key: 'careManagerId', label: 'Care Manager', sortable: true },
    {
      key: 'createdAt',
      label: 'Created',
      sortable: true,
      render: (val) => formatDate(val),
    },
  ];

  const taskColumns = [
    { key: 'type', label: 'Title', sortable: true },
    { key: 'memberId', label: 'Member ID', sortable: true },
    {
      key: 'status',
      label: 'Status',
      sortable: false,
      render: (val) => <StatusBadge status={val ?? 'open'} />,
    },
    { key: 'careManagerId', label: 'Assigned To', sortable: true },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      render: (val) => formatDate(val),
    },
  ];

  /* ================================================================ */
  /*  Render                                                           */
  /* ================================================================ */

  return (
    <div className="space-y-12">
      {/* ---- Header ---- */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Care Management
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Manage care plans, tasks, and health risk assessments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => setShowHRAModal(true)}>
            Submit HRA
          </Button>
          <Button size="sm" onClick={() => setShowTriggerModal(true)}>
            Trigger Care
          </Button>
        </div>
      </div>

      {/* ---- Care Plans section ---- */}
      <section>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-foreground">Care Plans</h2>
          <div className="w-full max-w-xs">
            <Select
              id="care-plan-status-filter"
              options={CARE_PLAN_STATUS_OPTIONS}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by status"
            />
          </div>
        </div>

        <DataTable
          columns={planColumns}
          data={plans}
          loading={plansLoading}
          error={plansError}
          onRetry={fetchPlans}
          pagination
          page={page}
          pageSize={pageSize}
          total={plansTotal}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          onSort={handleSort}
          sortKey={sortKey}
          sortOrder={sortOrder}
          emptyMessage="No care plans found"
        />
      </section>

      {/* ---- Care Tasks section ---- */}
      <section>
        <h2 className="mb-4 text-lg font-semibold text-foreground">Care Tasks</h2>

        <DataTable
          columns={taskColumns}
          data={tasks}
          loading={tasksLoading}
          error={tasksError}
          onRetry={fetchTasks}
          pagination
          page={taskPage}
          pageSize={taskPageSize}
          total={tasksTotal}
          onPageChange={setTaskPage}
          onPageSizeChange={setTaskPageSize}
          emptyMessage="No care tasks found"
          rowActions={(row) => (
            <Select
              id={`task-status-${row.id}`}
              options={CARE_TASK_STATUS_OPTIONS}
              value={row.status}
              onChange={(e) => handleTaskStatusChange(row.id, e.target.value)}
              disabled={updatingTaskId === row.id}
            />
          )}
        />
      </section>

      {/* ---- Trigger Care Modal ---- */}
      <Modal
        isOpen={showTriggerModal}
        onClose={closeTriggerModal}
        title="Trigger Care Plan"
      >
        <form onSubmit={handleTriggerSubmit} className="space-y-4" noValidate>
          {triggerErrors.submit && (
            <Alert variant="error">{triggerErrors.submit}</Alert>
          )}
          {triggerSuccess && (
            <Alert variant="success">{triggerSuccess}</Alert>
          )}

          <FormField
            label="Member ID"
            id="trigger-memberId"
            required
            error={triggerErrors.memberId}
          >
            <input
              id="trigger-memberId"
              type="text"
              value={triggerForm.memberId}
              onChange={(e) =>
                setTriggerForm((prev) => ({ ...prev, memberId: e.target.value }))
              }
              aria-required="true"
              aria-invalid={triggerErrors.memberId ? true : undefined}
              aria-describedby={triggerErrors.memberId ? 'trigger-memberId-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="e.g. M123456"
            />
          </FormField>

          <Select
            label="Program"
            id="trigger-program"
            required
            options={PROGRAM_OPTIONS}
            value={triggerForm.program}
            onChange={(e) =>
              setTriggerForm((prev) => ({ ...prev, program: e.target.value }))
            }
            error={triggerErrors.program}
            placeholder="Select a program"
          />

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={closeTriggerModal}>
              Cancel
            </Button>
            <Button type="submit" loading={triggerSubmitting} disabled={triggerSubmitting}>
              Trigger Care
            </Button>
          </div>
        </form>
      </Modal>

      {/* ---- Submit HRA Modal ---- */}
      <Modal
        isOpen={showHRAModal}
        onClose={closeHRAModal}
        title="Submit Health Risk Assessment"
      >
        <form onSubmit={handleHRASubmit} className="space-y-4" noValidate>
          {hraErrors.submit && (
            <Alert variant="error">{hraErrors.submit}</Alert>
          )}
          {hraSuccess && (
            <Alert variant="success">{hraSuccess}</Alert>
          )}

          <FormField
            label="Member ID"
            id="hra-memberId"
            required
            error={hraErrors.memberId}
          >
            <input
              id="hra-memberId"
              type="text"
              value={hraForm.memberId}
              onChange={(e) =>
                setHraForm((prev) => ({ ...prev, memberId: e.target.value }))
              }
              aria-required="true"
              aria-invalid={hraErrors.memberId ? true : undefined}
              aria-describedby={hraErrors.memberId ? 'hra-memberId-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="e.g. M123456"
            />
          </FormField>

          <FormField
            label="Assessment Score"
            id="hra-assessmentScore"
            required
            error={hraErrors.assessmentScore}
          >
            <input
              id="hra-assessmentScore"
              type="number"
              value={hraForm.assessmentScore}
              onChange={(e) =>
                setHraForm((prev) => ({ ...prev, assessmentScore: e.target.value }))
              }
              aria-required="true"
              aria-invalid={hraErrors.assessmentScore ? true : undefined}
              aria-describedby={hraErrors.assessmentScore ? 'hra-assessmentScore-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="e.g. 75"
            />
          </FormField>

          <Select
            label="Risk Level"
            id="hra-riskLevel"
            required
            options={RISK_LEVEL_OPTIONS}
            value={hraForm.riskLevel}
            onChange={(e) =>
              setHraForm((prev) => ({ ...prev, riskLevel: e.target.value }))
            }
            error={hraErrors.riskLevel}
          />

          <FormField label="Notes" id="hra-notes">
            <textarea
              id="hra-notes"
              value={hraForm.notes}
              onChange={(e) =>
                setHraForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              rows={3}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              placeholder="Additional notes…"
            />
          </FormField>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={closeHRAModal}>
              Cancel
            </Button>
            <Button type="submit" loading={hraSubmitting} disabled={hraSubmitting}>
              Submit HRA
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { Check, Pencil, Search } from 'lucide-react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import Button from '../components/Button';
import FormField from '../components/FormField';
import Checkbox from '../components/Checkbox';
import Alert from '../components/Alert';
import {
  listBenefits,
  createBenefit,
  updateBenefit,
  lookupBenefitCoverage,
} from '../services/api';

/* ------------------------------------------------------------------ */
/*  Initial form state                                                 */
/* ------------------------------------------------------------------ */
const EMPTY_FORM = {
  conditionCode: '',
  partA: false,
  partB: false,
  partD: false,
  copays: { officeVisit: '', specialist: '' },
  deductibles: { medical: '', drug: '' },
  additionalBenefits: '',
};

/* ------------------------------------------------------------------ */
/*  Column definitions                                                 */
/* ------------------------------------------------------------------ */
function CheckIcon({ value }) {
  if (!value) return <span className="text-foreground-muted">—</span>;
  return (
    <Check
      size={16}
      strokeWidth={1.5}
      className="text-success-600 dark:text-success-400"
      aria-label="Yes"
    />
  );
}

CheckIcon.propTypes = {
  value: PropTypes.bool,
};

function formatCurrency(val) {
  if (val == null) return '—';
  return `$${Number(val).toFixed(2)}`;
}

/* ------------------------------------------------------------------ */
/*  Benefits page                                                      */
/* ------------------------------------------------------------------ */
export default function Benefits() {
  /* --- list state --- */
  const [benefits, setBenefits] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('');
  const [sortOrder, setSortOrder] = useState('ascending');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* --- modal state --- */
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBenefit, setEditingBenefit] = useState(null);
  const [showLookupModal, setShowLookupModal] = useState(false);

  /* --- form state --- */
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  /* --- lookup state --- */
  const [lookupCondition, setLookupCondition] = useState('');
  const [lookupService, setLookupService] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState(null);

  /* ---------------------------------------------------------------- */
  /*  Fetch benefits                                                   */
  /* ---------------------------------------------------------------- */
  const fetchBenefits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, pageSize };
      if (search.trim()) params.search = search.trim();
      const res = await listBenefits(params);
      const data = res.data;
      setBenefits(data?.items ?? []);
      setTotal(data?.total ?? 0);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load benefits');
      setBenefits([]);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]);

  useEffect(() => {
    fetchBenefits();
  }, [fetchBenefits]);

  /* ---------------------------------------------------------------- */
  /*  Sort handler (client-side for current page)                      */
  /* ---------------------------------------------------------------- */
  const handleSort = useCallback((key, order) => {
    setSortKey(key);
    setSortOrder(order);
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Sorted data                                                      */
  /* ---------------------------------------------------------------- */
  const sortedBenefits = [...benefits].sort((a, b) => {
    if (!sortKey) return 0;
    let aVal = a[sortKey];
    let bVal = b[sortKey];
    /* Handle nested keys */
    if (sortKey === 'copays.officeVisit') { aVal = a.copays?.officeVisit; bVal = b.copays?.officeVisit; }
    if (sortKey === 'copays.specialist') { aVal = a.copays?.specialist; bVal = b.copays?.specialist; }
    if (sortKey === 'deductibles.medical') { aVal = a.deductibles?.medical; bVal = b.deductibles?.medical; }
    if (sortKey === 'deductibles.drug') { aVal = a.deductibles?.drug; bVal = b.deductibles?.drug; }
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    const cmp = typeof aVal === 'number' ? aVal - bVal : String(aVal).localeCompare(String(bVal));
    return sortOrder === 'descending' ? -cmp : cmp;
  });

  /* ---------------------------------------------------------------- */
  /*  Columns                                                          */
  /* ---------------------------------------------------------------- */
  const columns = [
    { key: 'packageId', label: 'Package ID', sortable: true },
    { key: 'conditionCode', label: 'Condition', sortable: true },
    {
      key: 'partA',
      label: 'Part A',
      render: (val) => <CheckIcon value={val} />,
    },
    {
      key: 'partB',
      label: 'Part B',
      render: (val) => <CheckIcon value={val} />,
    },
    {
      key: 'partD',
      label: 'Part D',
      render: (val) => <CheckIcon value={val} />,
    },
    {
      key: 'copays.officeVisit',
      label: 'Office Copay',
      sortable: true,
      render: (_val, row) => formatCurrency(row.copays?.officeVisit),
    },
    {
      key: 'copays.specialist',
      label: 'Specialist Copay',
      sortable: true,
      render: (_val, row) => formatCurrency(row.copays?.specialist),
    },
    {
      key: 'deductibles.medical',
      label: 'Medical Ded.',
      sortable: true,
      render: (_val, row) => formatCurrency(row.deductibles?.medical),
    },
    {
      key: 'deductibles.drug',
      label: 'Drug Ded.',
      sortable: true,
      render: (_val, row) => formatCurrency(row.deductibles?.drug),
    },
  ];

  /* ---------------------------------------------------------------- */
  /*  Open create / edit modals                                        */
  /* ---------------------------------------------------------------- */
  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setSubmitError(null);
    setEditingBenefit(null);
    setShowCreateModal(true);
  };

  const openEdit = (benefit) => {
    setForm({
      conditionCode: benefit.conditionCode ?? '',
      partA: benefit.partA ?? false,
      partB: benefit.partB ?? false,
      partD: benefit.partD ?? false,
      copays: {
        officeVisit: benefit.copays?.officeVisit ?? '',
        specialist: benefit.copays?.specialist ?? '',
      },
      deductibles: {
        medical: benefit.deductibles?.medical ?? '',
        drug: benefit.deductibles?.drug ?? '',
      },
      additionalBenefits: (benefit.additionalBenefits ?? []).join(', '),
    });
    setFormErrors({});
    setSubmitError(null);
    setEditingBenefit(benefit);
    setShowCreateModal(true);
  };

  const closeFormModal = () => {
    setShowCreateModal(false);
    setEditingBenefit(null);
  };

  /* ---------------------------------------------------------------- */
  /*  Form validation                                                  */
  /* ---------------------------------------------------------------- */
  const validateForm = () => {
    const errs = {};
    if (!form.conditionCode.trim()) errs.conditionCode = 'Condition code is required';
    if (form.copays.officeVisit === '' || Number(form.copays.officeVisit) < 0) {
      errs['copays.officeVisit'] = 'Must be a non-negative number';
    }
    if (form.copays.specialist === '' || Number(form.copays.specialist) < 0) {
      errs['copays.specialist'] = 'Must be a non-negative number';
    }
    if (form.deductibles.medical === '' || Number(form.deductibles.medical) < 0) {
      errs['deductibles.medical'] = 'Must be a non-negative number';
    }
    if (form.deductibles.drug === '' || Number(form.deductibles.drug) < 0) {
      errs['deductibles.drug'] = 'Must be a non-negative number';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* ---------------------------------------------------------------- */
  /*  Submit create / update                                           */
  /* ---------------------------------------------------------------- */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload = {
        conditionCode: form.conditionCode.trim(),
        partA: form.partA,
        partB: form.partB,
        partD: form.partD,
        copays: {
          officeVisit: Number(form.copays.officeVisit),
          specialist: Number(form.copays.specialist),
        },
        deductibles: {
          medical: Number(form.deductibles.medical),
          drug: Number(form.deductibles.drug),
        },
        additionalBenefits: form.additionalBenefits
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (editingBenefit) {
        await updateBenefit(editingBenefit.id, payload);
      } else {
        await createBenefit(payload);
      }
      closeFormModal();
      fetchBenefits();
    } catch (err) {
      setSubmitError(err?.response?.data?.error || 'Failed to save benefit');
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Coverage lookup                                                  */
  /* ---------------------------------------------------------------- */
  const openLookup = () => {
    setLookupCondition('');
    setLookupService('');
    setLookupResult(null);
    setLookupError(null);
    setShowLookupModal(true);
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupCondition.trim() || !lookupService.trim()) return;
    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      const res = await lookupBenefitCoverage({
        conditionCode: lookupCondition.trim(),
        serviceType: lookupService.trim(),
      });
      setLookupResult(res.data?.benefit ?? null);
    } catch (err) {
      if (err?.response?.status === 404) {
        setLookupError('No benefit found for the given condition and service type');
      } else {
        setLookupError(err?.response?.data?.error || 'Lookup failed');
      }
    } finally {
      setLookupLoading(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Search handler with debounce reset                               */
  /* ---------------------------------------------------------------- */
  const handleSearchChange = useCallback((val) => {
    setSearch(val);
    setPage(1);
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Benefits</h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Manage benefit packages and coverage lookups
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={openLookup}>
            <Search size={16} strokeWidth={1.5} aria-hidden="true" />
            Coverage Lookup
          </Button>
          <Button size="sm" onClick={openCreate}>
            Add Benefit
          </Button>
        </div>
      </div>

      {/* Search bar */}
      <div className="max-w-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search benefits…"
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        />
      </div>

      {/* Data table */}
      <DataTable
        columns={columns}
        data={sortedBenefits}
        loading={loading}
        error={error}
        onRetry={fetchBenefits}
        pagination
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onSort={handleSort}
        sortKey={sortKey}
        sortOrder={sortOrder}
        emptyMessage="No benefit packages found"
        rowActions={(row) => (
          <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
            <Pencil size={14} strokeWidth={1.5} aria-hidden="true" />
            Edit
          </Button>
        )}
      />

      {/* ---- Create / Edit Modal ---- */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeFormModal}
        title={editingBenefit ? 'Edit Benefit' : 'Add Benefit'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError && (
            <Alert variant="error" onDismiss={() => setSubmitError(null)}>
              {submitError}
            </Alert>
          )}

          <FormField
            label="Condition Code"
            id="benefit-conditionCode"
            required
            error={formErrors.conditionCode}
          >
            <input
              id="benefit-conditionCode"
              type="text"
              value={form.conditionCode}
              onChange={(e) => setForm((f) => ({ ...f, conditionCode: e.target.value }))}
              aria-required="true"
              aria-invalid={formErrors.conditionCode ? true : undefined}
              aria-describedby={formErrors.conditionCode ? 'benefit-conditionCode-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          {/* Part checkboxes */}
          <div className="flex flex-wrap gap-6">
            <Checkbox
              label="Part A"
              id="benefit-partA"
              checked={form.partA}
              onChange={(e) => setForm((f) => ({ ...f, partA: e.target.checked }))}
            />
            <Checkbox
              label="Part B"
              id="benefit-partB"
              checked={form.partB}
              onChange={(e) => setForm((f) => ({ ...f, partB: e.target.checked }))}
            />
            <Checkbox
              label="Part D"
              id="benefit-partD"
              checked={form.partD}
              onChange={(e) => setForm((f) => ({ ...f, partD: e.target.checked }))}
            />
          </div>

          {/* Copays */}
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-foreground">Copays</legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Office Visit ($)"
                id="benefit-copay-office"
                required
                error={formErrors['copays.officeVisit']}
              >
                <input
                  id="benefit-copay-office"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.copays.officeVisit}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      copays: { ...f.copays, officeVisit: e.target.value },
                    }))
                  }
                  aria-required="true"
                  aria-invalid={formErrors['copays.officeVisit'] ? true : undefined}
                  aria-describedby={formErrors['copays.officeVisit'] ? 'benefit-copay-office-error' : undefined}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                />
              </FormField>
              <FormField
                label="Specialist ($)"
                id="benefit-copay-specialist"
                required
                error={formErrors['copays.specialist']}
              >
                <input
                  id="benefit-copay-specialist"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.copays.specialist}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      copays: { ...f.copays, specialist: e.target.value },
                    }))
                  }
                  aria-required="true"
                  aria-invalid={formErrors['copays.specialist'] ? true : undefined}
                  aria-describedby={formErrors['copays.specialist'] ? 'benefit-copay-specialist-error' : undefined}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                />
              </FormField>
            </div>
          </fieldset>

          {/* Deductibles */}
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-foreground">Deductibles</legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Medical ($)"
                id="benefit-ded-medical"
                required
                error={formErrors['deductibles.medical']}
              >
                <input
                  id="benefit-ded-medical"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.deductibles.medical}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      deductibles: { ...f.deductibles, medical: e.target.value },
                    }))
                  }
                  aria-required="true"
                  aria-invalid={formErrors['deductibles.medical'] ? true : undefined}
                  aria-describedby={formErrors['deductibles.medical'] ? 'benefit-ded-medical-error' : undefined}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                />
              </FormField>
              <FormField
                label="Drug ($)"
                id="benefit-ded-drug"
                required
                error={formErrors['deductibles.drug']}
              >
                <input
                  id="benefit-ded-drug"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.deductibles.drug}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      deductibles: { ...f.deductibles, drug: e.target.value },
                    }))
                  }
                  aria-required="true"
                  aria-invalid={formErrors['deductibles.drug'] ? true : undefined}
                  aria-describedby={formErrors['deductibles.drug'] ? 'benefit-ded-drug-error' : undefined}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                />
              </FormField>
            </div>
          </fieldset>

          {/* Additional benefits */}
          <FormField
            label="Additional Benefits"
            id="benefit-additional"
          >
            <input
              id="benefit-additional"
              type="text"
              value={form.additionalBenefits}
              onChange={(e) => setForm((f) => ({ ...f, additionalBenefits: e.target.value }))}
              placeholder="transportation, meals, dental"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
            <p className="text-xs text-foreground-muted">Comma-separated list</p>
          </FormField>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={closeFormModal} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting} disabled={submitting}>
              {editingBenefit ? 'Save Changes' : 'Create Benefit'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ---- Coverage Lookup Modal ---- */}
      <Modal
        isOpen={showLookupModal}
        onClose={() => setShowLookupModal(false)}
        title="Coverage Lookup"
      >
        <form onSubmit={handleLookup} className="space-y-4">
          <FormField label="Condition Code" id="lookup-condition" required>
            <input
              id="lookup-condition"
              type="text"
              value={lookupCondition}
              onChange={(e) => setLookupCondition(e.target.value)}
              aria-required="true"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <FormField label="Service Type" id="lookup-service" required>
            <input
              id="lookup-service"
              type="text"
              value={lookupService}
              onChange={(e) => setLookupService(e.target.value)}
              placeholder="e.g. hospital, office, pharmacy"
              aria-required="true"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <Button type="submit" loading={lookupLoading} disabled={lookupLoading}>
            <Search size={16} strokeWidth={1.5} aria-hidden="true" />
            Look Up
          </Button>

          {lookupError && (
            <Alert variant="error">
              {lookupError}
            </Alert>
          )}

          {lookupResult && (
            <div className="mt-4 space-y-3 rounded-md border border-border bg-surface-raised p-4">
              <h3 className="text-sm font-semibold text-foreground">
                {lookupResult.packageId} — {lookupResult.conditionCode}
              </h3>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
                <div>
                  <span className="text-foreground-muted">Part A:</span>{' '}
                  <span className="font-medium text-foreground">{lookupResult.partA ? 'Yes' : 'No'}</span>
                </div>
                <div>
                  <span className="text-foreground-muted">Part B:</span>{' '}
                  <span className="font-medium text-foreground">{lookupResult.partB ? 'Yes' : 'No'}</span>
                </div>
                <div>
                  <span className="text-foreground-muted">Part D:</span>{' '}
                  <span className="font-medium text-foreground">{lookupResult.partD ? 'Yes' : 'No'}</span>
                </div>
                <div>
                  <span className="text-foreground-muted">Office Copay:</span>{' '}
                  <span className="font-medium text-foreground">{formatCurrency(lookupResult.copays?.officeVisit)}</span>
                </div>
                <div>
                  <span className="text-foreground-muted">Specialist Copay:</span>{' '}
                  <span className="font-medium text-foreground">{formatCurrency(lookupResult.copays?.specialist)}</span>
                </div>
                <div>
                  <span className="text-foreground-muted">Medical Ded.:</span>{' '}
                  <span className="font-medium text-foreground">{formatCurrency(lookupResult.deductibles?.medical)}</span>
                </div>
                <div>
                  <span className="text-foreground-muted">Drug Ded.:</span>{' '}
                  <span className="font-medium text-foreground">{formatCurrency(lookupResult.deductibles?.drug)}</span>
                </div>
              </div>
              {lookupResult.additionalBenefits?.length > 0 && (
                <div className="text-sm">
                  <span className="text-foreground-muted">Additional:</span>{' '}
                  <span className="font-medium text-foreground">
                    {lookupResult.additionalBenefits.join(', ')}
                  </span>
                </div>
              )}
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}

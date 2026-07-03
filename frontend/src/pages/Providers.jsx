import { useState, useEffect, useCallback } from 'react';
import { Pencil, Plus } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import Button from '../components/Button';
import FormField from '../components/FormField';
import Select from '../components/Select';
import Alert from '../components/Alert';
import {
  listProviders,
  createProvider,
  updateProvider,
  createReferral,
} from '../services/api';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */
const NETWORK_TIER_OPTIONS = [
  { value: '', label: 'All Tiers' },
  { value: 'in-network', label: 'In Network' },
  { value: 'out-of-network', label: 'Out of Network' },
];

const NETWORK_TIER_FORM_OPTIONS = [
  { value: 'in-network', label: 'In Network' },
  { value: 'out-of-network', label: 'Out of Network' },
];

const EMPTY_PROVIDER_FORM = {
  npi: '',
  name: '',
  specialty: '',
  networkTier: 'in-network',
  csnpAffiliations: '',
};

const EMPTY_REFERRAL_FORM = {
  memberId: '',
  fromProviderId: '',
  toProviderId: '',
  reason: '',
};

/* ------------------------------------------------------------------ */
/*  Providers page                                                     */
/* ------------------------------------------------------------------ */
export default function Providers() {
  /* --- list state --- */
  const [providers, setProviders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [networkTierFilter, setNetworkTierFilter] = useState('');
  const [sortKey, setSortKey] = useState('');
  const [sortOrder, setSortOrder] = useState('ascending');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* --- provider modal state --- */
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState(null);
  const [providerForm, setProviderForm] = useState(EMPTY_PROVIDER_FORM);
  const [providerFormErrors, setProviderFormErrors] = useState({});
  const [providerSubmitting, setProviderSubmitting] = useState(false);
  const [providerSubmitError, setProviderSubmitError] = useState(null);

  /* --- referral modal state --- */
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [referralForm, setReferralForm] = useState(EMPTY_REFERRAL_FORM);
  const [referralFormErrors, setReferralFormErrors] = useState({});
  const [referralSubmitting, setReferralSubmitting] = useState(false);
  const [referralSubmitError, setReferralSubmitError] = useState(null);
  const [referralSuccess, setReferralSuccess] = useState(null);

  /* ---------------------------------------------------------------- */
  /*  Fetch providers                                                  */
  /* ---------------------------------------------------------------- */
  const fetchProviders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, pageSize };
      if (search.trim()) params.search = search.trim();
      if (networkTierFilter) params.networkTier = networkTierFilter;
      const res = await listProviders(params);
      const data = res.data;
      setProviders(data?.items ?? []);
      setTotal(data?.total ?? 0);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load providers');
      setProviders([]);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, networkTierFilter]);

  useEffect(() => {
    fetchProviders();
  }, [fetchProviders]);

  /* ---------------------------------------------------------------- */
  /*  Sort handler                                                     */
  /* ---------------------------------------------------------------- */
  const handleSort = useCallback((key, order) => {
    setSortKey(key);
    setSortOrder(order);
  }, []);

  const sortedProviders = [...providers].sort((a, b) => {
    if (!sortKey) return 0;
    const aVal = a[sortKey];
    const bVal = b[sortKey];
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    const cmp = typeof aVal === 'number' ? aVal - bVal : String(aVal).localeCompare(String(bVal));
    return sortOrder === 'descending' ? -cmp : cmp;
  });

  /* ---------------------------------------------------------------- */
  /*  Columns                                                          */
  /* ---------------------------------------------------------------- */
  const columns = [
    { key: 'providerId', label: 'Provider ID', sortable: true },
    { key: 'npi', label: 'NPI', sortable: true },
    { key: 'name', label: 'Name', sortable: true },
    { key: 'specialty', label: 'Specialty', sortable: true },
    {
      key: 'networkTier',
      label: 'Network Tier',
      sortable: true,
      render: (val) => <StatusBadge status={val} />,
    },
  ];

  /* ---------------------------------------------------------------- */
  /*  Provider create / edit                                           */
  /* ---------------------------------------------------------------- */
  const openCreateProvider = () => {
    setProviderForm(EMPTY_PROVIDER_FORM);
    setProviderFormErrors({});
    setProviderSubmitError(null);
    setEditingProvider(null);
    setShowCreateModal(true);
  };

  const openEditProvider = (provider) => {
    setProviderForm({
      npi: provider.npi ?? '',
      name: provider.name ?? '',
      specialty: provider.specialty ?? '',
      networkTier: provider.networkTier ?? 'in-network',
      csnpAffiliations: (provider.csnpAffiliations ?? []).join(', '),
    });
    setProviderFormErrors({});
    setProviderSubmitError(null);
    setEditingProvider(provider);
    setShowCreateModal(true);
  };

  const closeProviderModal = () => {
    setShowCreateModal(false);
    setEditingProvider(null);
  };

  const validateProviderForm = () => {
    const errs = {};
    if (!providerForm.npi.trim()) errs.npi = 'NPI is required';
    if (!providerForm.name.trim()) errs.name = 'Name is required';
    if (!providerForm.specialty.trim()) errs.specialty = 'Specialty is required';
    if (!providerForm.networkTier) errs.networkTier = 'Network tier is required';
    setProviderFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleProviderSubmit = async (e) => {
    e.preventDefault();
    if (!validateProviderForm()) return;
    setProviderSubmitting(true);
    setProviderSubmitError(null);
    try {
      const payload = {
        npi: providerForm.npi.trim(),
        name: providerForm.name.trim(),
        specialty: providerForm.specialty.trim(),
        networkTier: providerForm.networkTier,
        csnpAffiliations: providerForm.csnpAffiliations
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (editingProvider) {
        await updateProvider(editingProvider.id, payload);
      } else {
        await createProvider(payload);
      }
      closeProviderModal();
      fetchProviders();
    } catch (err) {
      setProviderSubmitError(err?.response?.data?.error || 'Failed to save provider');
    } finally {
      setProviderSubmitting(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Referral                                                         */
  /* ---------------------------------------------------------------- */
  const openReferralModal = () => {
    setReferralForm(EMPTY_REFERRAL_FORM);
    setReferralFormErrors({});
    setReferralSubmitError(null);
    setReferralSuccess(null);
    setShowReferralModal(true);
  };

  const validateReferralForm = () => {
    const errs = {};
    if (!referralForm.memberId.trim()) errs.memberId = 'Member ID is required';
    if (!referralForm.fromProviderId.trim()) errs.fromProviderId = 'Referring provider is required';
    if (!referralForm.toProviderId.trim()) errs.toProviderId = 'Receiving provider is required';
    if (!referralForm.reason.trim()) errs.reason = 'Reason is required';
    setReferralFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleReferralSubmit = async (e) => {
    e.preventDefault();
    if (!validateReferralForm()) return;
    setReferralSubmitting(true);
    setReferralSubmitError(null);
    setReferralSuccess(null);
    try {
      const payload = {
        memberId: referralForm.memberId.trim(),
        fromProviderId: referralForm.fromProviderId.trim(),
        toProviderId: referralForm.toProviderId.trim(),
        reason: referralForm.reason.trim(),
      };
      const res = await createReferral(payload);
      setReferralSuccess(`Referral ${res.data?.referralId ?? ''} created successfully`);
      setReferralForm(EMPTY_REFERRAL_FORM);
    } catch (err) {
      setReferralSubmitError(err?.response?.data?.error || 'Failed to create referral');
    } finally {
      setReferralSubmitting(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Search handler                                                   */
  /* ---------------------------------------------------------------- */
  const handleSearchChange = useCallback((val) => {
    setSearch(val);
    setPage(1);
  }, []);

  const handleTierFilterChange = useCallback((e) => {
    setNetworkTierFilter(e.target.value);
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
          <h1 className="text-2xl font-semibold text-foreground">Providers</h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Manage provider directory and referrals
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={openReferralModal}>
            <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
            Create Referral
          </Button>
          <Button size="sm" onClick={openCreateProvider}>
            Add Provider
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="max-w-xs flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search providers…"
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
        </div>
        <div className="w-48">
          <Select
            id="provider-tier-filter"
            options={NETWORK_TIER_OPTIONS}
            value={networkTierFilter}
            onChange={handleTierFilterChange}
            placeholder="All Tiers"
          />
        </div>
      </div>

      {/* Data table */}
      <DataTable
        columns={columns}
        data={sortedProviders}
        loading={loading}
        error={error}
        onRetry={fetchProviders}
        pagination
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onSort={handleSort}
        sortKey={sortKey}
        sortOrder={sortOrder}
        emptyMessage="No providers found"
        rowActions={(row) => (
          <Button variant="ghost" size="sm" onClick={() => openEditProvider(row)}>
            <Pencil size={14} strokeWidth={1.5} aria-hidden="true" />
            Edit
          </Button>
        )}
      />

      {/* ---- Create / Edit Provider Modal ---- */}
      <Modal
        isOpen={showCreateModal}
        onClose={closeProviderModal}
        title={editingProvider ? 'Edit Provider' : 'Add Provider'}
      >
        <form onSubmit={handleProviderSubmit} className="space-y-4">
          {providerSubmitError && (
            <Alert variant="error" onDismiss={() => setProviderSubmitError(null)}>
              {providerSubmitError}
            </Alert>
          )}

          <FormField
            label="NPI"
            id="provider-npi"
            required
            error={providerFormErrors.npi}
          >
            <input
              id="provider-npi"
              type="text"
              value={providerForm.npi}
              onChange={(e) => setProviderForm((f) => ({ ...f, npi: e.target.value }))}
              aria-required="true"
              aria-invalid={providerFormErrors.npi ? true : undefined}
              aria-describedby={providerFormErrors.npi ? 'provider-npi-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <FormField
            label="Name"
            id="provider-name"
            required
            error={providerFormErrors.name}
          >
            <input
              id="provider-name"
              type="text"
              value={providerForm.name}
              onChange={(e) => setProviderForm((f) => ({ ...f, name: e.target.value }))}
              aria-required="true"
              aria-invalid={providerFormErrors.name ? true : undefined}
              aria-describedby={providerFormErrors.name ? 'provider-name-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <FormField
            label="Specialty"
            id="provider-specialty"
            required
            error={providerFormErrors.specialty}
          >
            <input
              id="provider-specialty"
              type="text"
              value={providerForm.specialty}
              onChange={(e) => setProviderForm((f) => ({ ...f, specialty: e.target.value }))}
              aria-required="true"
              aria-invalid={providerFormErrors.specialty ? true : undefined}
              aria-describedby={providerFormErrors.specialty ? 'provider-specialty-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <Select
            label="Network Tier"
            id="provider-networkTier"
            required
            options={NETWORK_TIER_FORM_OPTIONS}
            value={providerForm.networkTier}
            onChange={(e) => setProviderForm((f) => ({ ...f, networkTier: e.target.value }))}
            error={providerFormErrors.networkTier}
          />

          <FormField
            label="C-SNP Affiliations"
            id="provider-affiliations"
          >
            <input
              id="provider-affiliations"
              type="text"
              value={providerForm.csnpAffiliations}
              onChange={(e) => setProviderForm((f) => ({ ...f, csnpAffiliations: e.target.value }))}
              placeholder="cardiac, diabetes, esrd"
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
            <p className="text-xs text-foreground-muted">Comma-separated list</p>
          </FormField>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={closeProviderModal} disabled={providerSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={providerSubmitting} disabled={providerSubmitting}>
              {editingProvider ? 'Save Changes' : 'Create Provider'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ---- Referral Modal ---- */}
      <Modal
        isOpen={showReferralModal}
        onClose={() => setShowReferralModal(false)}
        title="Create Referral"
      >
        <form onSubmit={handleReferralSubmit} className="space-y-4">
          {referralSubmitError && (
            <Alert variant="error" onDismiss={() => setReferralSubmitError(null)}>
              {referralSubmitError}
            </Alert>
          )}

          {referralSuccess && (
            <Alert variant="success">
              {referralSuccess}
            </Alert>
          )}

          <FormField
            label="Member ID"
            id="referral-memberId"
            required
            error={referralFormErrors.memberId}
          >
            <input
              id="referral-memberId"
              type="text"
              value={referralForm.memberId}
              onChange={(e) => setReferralForm((f) => ({ ...f, memberId: e.target.value }))}
              aria-required="true"
              aria-invalid={referralFormErrors.memberId ? true : undefined}
              aria-describedby={referralFormErrors.memberId ? 'referral-memberId-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <FormField
            label="From Provider ID"
            id="referral-fromProviderId"
            required
            error={referralFormErrors.fromProviderId}
          >
            <input
              id="referral-fromProviderId"
              type="text"
              value={referralForm.fromProviderId}
              onChange={(e) => setReferralForm((f) => ({ ...f, fromProviderId: e.target.value }))}
              aria-required="true"
              aria-invalid={referralFormErrors.fromProviderId ? true : undefined}
              aria-describedby={referralFormErrors.fromProviderId ? 'referral-fromProviderId-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <FormField
            label="To Provider ID"
            id="referral-toProviderId"
            required
            error={referralFormErrors.toProviderId}
          >
            <input
              id="referral-toProviderId"
              type="text"
              value={referralForm.toProviderId}
              onChange={(e) => setReferralForm((f) => ({ ...f, toProviderId: e.target.value }))}
              aria-required="true"
              aria-invalid={referralFormErrors.toProviderId ? true : undefined}
              aria-describedby={referralFormErrors.toProviderId ? 'referral-toProviderId-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </FormField>

          <FormField
            label="Reason"
            id="referral-reason"
            required
            error={referralFormErrors.reason}
          >
            <textarea
              id="referral-reason"
              rows={3}
              value={referralForm.reason}
              onChange={(e) => setReferralForm((f) => ({ ...f, reason: e.target.value }))}
              aria-required="true"
              aria-invalid={referralFormErrors.reason ? true : undefined}
              aria-describedby={referralFormErrors.reason ? 'referral-reason-error' : undefined}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background resize-none"
            />
          </FormField>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowReferralModal(false)} disabled={referralSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={referralSubmitting} disabled={referralSubmitting}>
              Create Referral
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

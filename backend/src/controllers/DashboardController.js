import Eligibility from '../models/Eligibility.js';
import Enrollment from '../models/Enrollment.js';
import CarePlan from '../models/CarePlan.js';
import CareTask from '../models/CareTask.js';
import Claim from '../models/Claim.js';
import AuditLog from '../models/AuditLog.js';

/**
 * GET /api/v1/dashboard/metrics
 *
 * Aggregates KPI counts from core domain models and returns a single
 * metrics payload consumed by the frontend Dashboard page.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function getMetrics(req, res, next) {
  try {
    const [
      eligibilityCounts,
      enrollmentsByStatus,
      enrollmentTrend,
      openCareTasks,
      claimsByStatus,
      recentActivity,
    ] = await Promise.all([
      aggregateEligibility(),
      aggregateEnrollments(),
      aggregateEnrollmentTrend(),
      countOpenCareTasks(),
      aggregateClaims(),
      fetchRecentActivity(),
    ]);

    return res.status(200).json({
      eligibilityCounts,
      enrollmentsByStatus,
      enrollmentTrend,
      openCareTasks,
      claimsByStatus,
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}

/* ------------------------------------------------------------------ */
/*  Private aggregation helpers                                       */
/* ------------------------------------------------------------------ */

/**
 * Eligibility counts grouped by status.
 * The frontend expects keys: valid, expired, pending.
 * The model stores 'pending_reverification' — we map it to 'pending'.
 */
async function aggregateEligibility() {
  const pipeline = [
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ];

  const results = await Eligibility.aggregate(pipeline);

  const counts = { valid: 0, expired: 0, pending: 0 };

  for (const bucket of results) {
    if (bucket._id === 'valid') {
      counts.valid = bucket.count;
    } else if (bucket._id === 'expired') {
      counts.expired = bucket.count;
    } else if (bucket._id === 'pending_reverification') {
      counts.pending = bucket.count;
    }
  }

  return counts;
}

/**
 * Enrollment counts grouped by status.
 * The frontend expects keys: draft, submitted, approved, rejected.
 */
async function aggregateEnrollments() {
  const pipeline = [
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ];

  const results = await Enrollment.aggregate(pipeline);

  const counts = { draft: 0, submitted: 0, approved: 0, rejected: 0 };

  for (const bucket of results) {
    if (Object.prototype.hasOwnProperty.call(counts, bucket._id)) {
      counts[bucket._id] = bucket.count;
    }
  }

  return counts;
}

/**
 * Enrollment trend — monthly counts for the last 6 months.
 * Returns [{ month: "2026-01", count: 12 }, …] sorted ascending.
 */
async function aggregateEnrollmentTrend() {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const pipeline = [
    { $match: { createdAt: { $gte: sixMonthsAgo } } },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ];

  const results = await Enrollment.aggregate(pipeline);

  return results.map((r) => ({
    month: `${r._id.year}-${String(r._id.month).padStart(2, '0')}`,
    count: r.count,
  }));
}

/**
 * Count of care tasks with status 'open' or 'in_progress'.
 */
async function countOpenCareTasks() {
  return CareTask.countDocuments({
    status: { $in: ['open', 'in_progress'] },
  });
}

/**
 * Claims counts grouped by status.
 * The frontend expects keys: submitted, adjudicated, denied.
 */
async function aggregateClaims() {
  const pipeline = [
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ];

  const results = await Claim.aggregate(pipeline);

  const counts = { submitted: 0, adjudicated: 0, denied: 0 };

  for (const bucket of results) {
    if (Object.prototype.hasOwnProperty.call(counts, bucket._id)) {
      counts[bucket._id] = bucket.count;
    }
  }

  return counts;
}

/**
 * Recent activity — the 10 most recent audit-log entries.
 * Returns [{ action, entity, entityId, timestamp }, …].
 */
async function fetchRecentActivity() {
  const logs = await AuditLog.find()
    .sort({ timestamp: -1 })
    .limit(10)
    .select('action entity entityId timestamp')
    .lean();

  return logs.map((log) => ({
    action: log.action,
    entity: log.entity,
    entityId: log.entityId,
    timestamp: log.timestamp,
  }));
}

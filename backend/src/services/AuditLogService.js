import AuditLog from '../models/AuditLog.js';

/**
 * Persist an audit-log entry.
 *
 * @param {object} params
 * @param {string}       params.userId        ID of the acting user.
 * @param {string}       params.role          Role of the acting user.
 * @param {string}       params.action        Action performed (e.g. "create", "update").
 * @param {string}       params.entity        Entity type (e.g. "Enrollment").
 * @param {string}       params.entityId      ID of the affected entity.
 * @param {object|null} [params.previousValue] Snapshot before the change.
 * @param {object|null} [params.newValue]      Snapshot after the change.
 * @param {string}      [params.ipAddress]     Requester IP address.
 * @returns {Promise<void>}
 */
export async function log({
  userId,
  role,
  action,
  entity,
  entityId,
  previousValue = null,
  newValue = null,
  ipAddress = '',
}) {
  try {
    await AuditLog.create({
      userId,
      role,
      action,
      entity,
      entityId,
      previousValue,
      newValue,
      ipAddress,
    });
  } catch (err) {
    // Audit logging must never crash the calling request — log and continue.
    console.error('[AuditLogService] Failed to write audit log:', err.message);
  }
}

/**
 * Query audit-log entries with optional filters and pagination.
 *
 * @param {object}  filters
 * @param {string} [filters.entity]     Filter by entity type.
 * @param {string} [filters.action]     Filter by action.
 * @param {string} [filters.userId]     Filter by acting user ID.
 * @param {string} [filters.startDate]  ISO-8601 lower bound on timestamp (inclusive).
 * @param {string} [filters.endDate]    ISO-8601 upper bound on timestamp (inclusive).
 * @param {number} [page=1]             1-based page number.
 * @param {number} [pageSize=20]        Items per page (capped at 100).
 * @returns {Promise<{items: object[], total: number, page: number, pageSize: number}>}
 */
export async function query(
  { entity, action, userId, startDate, endDate } = {},
  page = 1,
  pageSize = 20,
) {
  // Clamp page and pageSize to safe bounds.
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePageSize = Math.min(100, Math.max(1, Math.floor(Number(pageSize) || 20)));

  const filter = {};

  if (entity) {
    filter.entity = entity;
  }
  if (action) {
    filter.action = action;
  }
  if (userId) {
    filter.userId = userId;
  }
  if (startDate || endDate) {
    filter.timestamp = {};
    if (startDate) {
      filter.timestamp.$gte = new Date(startDate);
    }
    if (endDate) {
      filter.timestamp.$lte = new Date(endDate);
    }
  }

  const skip = (safePage - 1) * safePageSize;

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(safePageSize)
      .lean()
      .then((docs) =>
        docs.map((doc) => {
          const obj = { ...doc };
          obj.id = obj._id.toString();
          delete obj._id;
          return obj;
        }),
      ),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize: safePageSize,
  };
}

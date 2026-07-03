import CarePlan from '../models/CarePlan.js';
import CareTask from '../models/CareTask.js';
import * as AuditLogService from './AuditLogService.js';
import * as GuidingCareAdapter from '../adapters/GuidingCareAdapter.js';
import { NotFoundError } from '../errors/index.js';

/**
 * List care plans with optional filters and pagination.
 *
 * @param {object}  filters
 * @param {string} [filters.status]        Filter by care plan status.
 * @param {string} [filters.memberId]      Filter by member ID.
 * @param {string} [filters.careManagerId] Filter by care manager ID.
 * @param {number} [page=1]               1-based page number.
 * @param {number} [pageSize=20]          Items per page (capped at 100).
 * @returns {Promise<{items: object[], total: number, page: number, pageSize: number}>}
 */
export async function listCarePlans(filters = {}, page = 1, pageSize = 20) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePageSize = Math.min(100, Math.max(1, Math.floor(Number(pageSize) || 20)));

  const query = {};

  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.memberId) {
    query.memberId = filters.memberId;
  }
  if (filters.careManagerId) {
    query.careManagerId = filters.careManagerId;
  }

  const skip = (safePage - 1) * safePageSize;

  const [items, total] = await Promise.all([
    CarePlan.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safePageSize)
      .lean()
      .then((docs) =>
        docs.map((doc) => {
          const obj = { ...doc };
          obj.id = obj._id.toString();
          delete obj._id;
          delete obj.__v;
          return obj;
        }),
      ),
    CarePlan.countDocuments(query),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize: safePageSize,
  };
}

/**
 * Find care plans by memberId.
 *
 * @param {string} memberId  The member identifier.
 * @returns {Promise<object[]>}  Array of care plan documents.
 * @throws {NotFoundError} If no care plans exist for the member.
 */
export async function getByMemberId(memberId) {
  const plans = await CarePlan.find({ memberId })
    .sort({ createdAt: -1 })
    .lean();

  if (!plans || plans.length === 0) {
    throw new NotFoundError(`No care plans found for member ${memberId}`);
  }

  return plans.map((doc) => {
    const obj = { ...doc };
    obj.id = obj._id.toString();
    delete obj._id;
    delete obj.__v;
    return obj;
  });
}

/**
 * Trigger a new care workflow for a member.
 *
 * @param {string} memberId  The member identifier.
 * @param {string} program   The care program name.
 * @param {{ userId?: string, role?: string, ipAddress?: string }} [auditCtx]
 *   Optional audit context from the request.
 * @returns {Promise<{carePlanId: string, workflowId: string}>}
 */
export async function triggerCare(memberId, program, auditCtx = {}) {
  // Create a new care plan with pending status.
  const carePlan = await CarePlan.create({
    memberId,
    program,
    status: 'pending',
  });

  // Trigger the external GuidingCare workflow.
  const workflow = await GuidingCareAdapter.triggerCareWorkflow(memberId, program);

  // Advance the care plan to active.
  carePlan.status = 'active';
  await carePlan.save();

  // Log the audit event (fire-and-forget — AuditLogService never throws).
  await AuditLogService.log({
    userId: auditCtx.userId || 'system',
    role: auditCtx.role || 'system',
    action: 'create',
    entity: 'CarePlan',
    entityId: carePlan._id.toString(),
    previousValue: null,
    newValue: { memberId, program, status: 'active', workflowId: workflow.workflowId },
    ipAddress: auditCtx.ipAddress || '',
  });

  return {
    carePlanId: carePlan._id.toString(),
    workflowId: workflow.workflowId,
  };
}

/**
 * Submit an HRA (Health Risk Assessment) for a member's active care plan.
 *
 * @param {string} memberId  The member identifier.
 * @param {object} hraData   The HRA assessment data.
 * @param {{ userId?: string, role?: string, ipAddress?: string }} [auditCtx]
 *   Optional audit context from the request.
 * @returns {Promise<object>}  The updated care plan.
 * @throws {NotFoundError} If no active care plan exists for the member.
 */
export async function submitHRA(memberId, hraData, auditCtx = {}) {
  const carePlan = await CarePlan.findOne({ memberId, status: 'active' });

  if (!carePlan) {
    throw new NotFoundError(`No active care plan found for member ${memberId}`);
  }

  const previousValue = carePlan.toJSON();

  carePlan.hraResults = hraData;
  await carePlan.save();

  const updatedPlan = carePlan.toJSON();

  await AuditLogService.log({
    userId: auditCtx.userId || 'system',
    role: auditCtx.role || 'system',
    action: 'update',
    entity: 'CarePlan',
    entityId: updatedPlan.id,
    previousValue,
    newValue: updatedPlan,
    ipAddress: auditCtx.ipAddress || '',
  });

  return updatedPlan;
}

/**
 * List care tasks with optional filters and pagination.
 *
 * @param {object}  filters
 * @param {string} [filters.status]     Filter by task status.
 * @param {string} [filters.memberId]   Filter by member ID.
 * @param {string} [filters.assignedTo] Filter by assigned user ID.
 * @param {number} [page=1]            1-based page number.
 * @param {number} [pageSize=20]       Items per page (capped at 100).
 * @returns {Promise<{items: object[], total: number, page: number, pageSize: number}>}
 */
export async function listTasks(filters = {}, page = 1, pageSize = 20) {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safePageSize = Math.min(100, Math.max(1, Math.floor(Number(pageSize) || 20)));

  const query = {};

  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.memberId) {
    query.memberId = filters.memberId;
  }
  if (filters.assignedTo) {
    query.assignedTo = filters.assignedTo;
  }

  const skip = (safePage - 1) * safePageSize;

  const [items, total] = await Promise.all([
    CareTask.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safePageSize)
      .lean()
      .then((docs) =>
        docs.map((doc) => {
          const obj = { ...doc };
          obj.id = obj._id.toString();
          delete obj._id;
          delete obj.__v;
          return obj;
        }),
      ),
    CareTask.countDocuments(query),
  ]);

  return {
    items,
    total,
    page: safePage,
    pageSize: safePageSize,
  };
}

/**
 * Update a care task by its _id.
 *
 * @param {string} taskId  The MongoDB _id of the task.
 * @param {object} data    Fields to update (status, type, dueDate, etc.).
 * @param {{ userId?: string, role?: string, ipAddress?: string }} [auditCtx]
 *   Optional audit context from the request.
 * @returns {Promise<object>}  The updated care task.
 * @throws {NotFoundError} If the task does not exist.
 */
export async function updateTask(taskId, data, auditCtx = {}) {
  const task = await CareTask.findById(taskId);

  if (!task) {
    throw new NotFoundError(`Care task ${taskId} not found`);
  }

  const previousValue = task.toJSON();

  // Track whether status is changing to 'completed'.
  const isCompleting = data.status === 'completed' && task.status !== 'completed';

  // Apply allowed updates.
  if (data.status !== undefined) {
    task.status = data.status;
  }
  if (data.type !== undefined) {
    task.type = data.type;
  }
  if (data.dueDate !== undefined) {
    task.dueDate = data.dueDate;
  }
  if (data.title !== undefined) {
    task.title = data.title;
  }
  if (data.description !== undefined) {
    task.description = data.description;
  }
  if (data.assignedTo !== undefined) {
    task.assignedTo = data.assignedTo;
  }

  // Auto-set completedDate when transitioning to completed.
  if (isCompleting) {
    task.completedDate = new Date();
  }

  await task.save();

  const updatedTask = task.toJSON();

  await AuditLogService.log({
    userId: auditCtx.userId || 'system',
    role: auditCtx.role || 'system',
    action: 'update',
    entity: 'CareTask',
    entityId: updatedTask.id,
    previousValue,
    newValue: updatedTask,
    ipAddress: auditCtx.ipAddress || '',
  });

  return updatedTask;
}

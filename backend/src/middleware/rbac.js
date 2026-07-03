import { ForbiddenError } from '../errors/index.js';

/**
 * Role-based access control middleware factory.
 *
 * Returns an Express middleware that checks whether the authenticated
 * user's role (set by the auth middleware on req.user) is included in
 * the list of allowed roles.
 *
 * @param  {...string} allowedRoles  One or more role strings that may
 *   access the route (e.g. 'payer_ops', 'claims').
 * @returns {Function} Express middleware.
 *
 * @example
 *   router.post('/enrollments', authenticate, authorize('payer_ops'), createEnrollment);
 */
export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !req.user.role) {
      next(new ForbiddenError('User role not available'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new ForbiddenError(
          `Role '${req.user.role}' is not authorized for this resource`,
        ),
      );
      return;
    }

    next();
  };
}

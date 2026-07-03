/**
 * Custom error hierarchy for the C-SNP backend.
 * Every subclass sets a name and HTTP statusCode so the centralized
 * error handler can map it to the correct response.
 */

export class AppError extends Error {
  /**
   * @param {string} message  Human-readable error description.
   * @param {number} statusCode  HTTP status code (default 500).
   */
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed') {
    super(message, 400);
    this.name = 'ValidationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401);
    this.name = 'AuthorizationError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

export class BusinessRuleError extends AppError {
  constructor(message = 'Business rule violation') {
    super(message, 422);
    this.name = 'BusinessRuleError';
  }
}

export class AdapterError extends AppError {
  constructor(message = 'External service error') {
    super(message, 502);
    this.name = 'AdapterError';
  }
}

export class DatabaseError extends AppError {
  constructor(message = 'Database error') {
    super(message, 500);
    this.name = 'DatabaseError';
  }
}

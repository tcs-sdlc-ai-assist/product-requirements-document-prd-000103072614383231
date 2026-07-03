import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { AuthorizationError } from '../errors/index.js';

/**
 * JWT verification middleware.
 *
 * Extracts the Bearer token from the Authorization header, verifies it
 * against JWT_SECRET, and attaches the decoded payload to req.user.
 *
 * On any failure (missing header, malformed token, expired, invalid
 * signature) it throws an AuthorizationError which the centralized
 * error handler maps to a 401 response.
 */
const authenticate = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthorizationError('Missing or malformed authorization header');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new AuthorizationError('Token not provided');
    }

    const decoded = jwt.verify(token, config.jwtSecret);

    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
    };

    next();
  } catch (err) {
    if (err instanceof AuthorizationError) {
      next(err);
      return;
    }

    // jsonwebtoken throws specific error types for expired / invalid tokens
    if (err.name === 'TokenExpiredError') {
      next(new AuthorizationError('Token has expired'));
      return;
    }

    if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
      next(new AuthorizationError('Invalid token'));
      return;
    }

    next(new AuthorizationError('Authentication failed'));
  }
};

export default authenticate;

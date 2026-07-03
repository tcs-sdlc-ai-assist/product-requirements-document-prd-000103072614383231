import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import config from '../config/index.js';
import { AuthorizationError } from '../errors/index.js';

/**
 * Authenticate a user by email + password and return a signed JWT.
 *
 * @param {string} email  User email (matched case-insensitively).
 * @param {string} password  Plaintext password to verify.
 * @returns {Promise<{token: string, user: {id: string, email: string, name: string, role: string}}>}
 */
export async function login(email, password) {
  if (!email || !password) {
    throw new AuthorizationError('Email and password are required');
  }

  // Mongoose email field is stored lowercase; query lowercase for safety.
  const user = await User.findOne({ email: email.toLowerCase().trim() });

  if (!user) {
    throw new AuthorizationError('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);

  if (!isMatch) {
    throw new AuthorizationError('Invalid email or password');
  }

  const payload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    name: user.name,
  };

  const token = jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

  return {
    token,
    user: {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}

/**
 * Verify an existing JWT and issue a fresh token with the same payload.
 *
 * @param {string} token  The current valid JWT.
 * @returns {{ token: string }}
 */
export function refreshToken(token) {
  if (!token) {
    throw new AuthorizationError('Token is required');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    throw new AuthorizationError('Invalid or expired token');
  }

  const payload = {
    userId: decoded.userId,
    email: decoded.email,
    role: decoded.role,
    name: decoded.name,
  };

  const newToken = jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

  return { token: newToken };
}

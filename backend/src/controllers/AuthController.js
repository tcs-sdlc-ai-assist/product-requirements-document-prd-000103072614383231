import Joi from 'joi';
import * as AuthService from '../services/AuthService.js';
import { ValidationError } from '../errors/index.js';

/**
 * Joi schema for the login request body.
 */
const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(1).required(),
});

/**
 * POST /api/v1/auth/login
 *
 * Authenticate a user by email + password and return a signed JWT + user object.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function login(req, res, next) {
  try {
    const { error, value } = loginSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new ValidationError(
        error.details.map((d) => d.message).join('; '),
      );
    }

    const result = await AuthService.login(value.email, value.password);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/refresh
 *
 * Verify the current JWT from the Authorization header and issue a fresh token.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function refresh(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : authHeader;

    const result = AuthService.refreshToken(token);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

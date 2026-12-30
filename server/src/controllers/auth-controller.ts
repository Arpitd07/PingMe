/**
 * HTTP edge of accounts and sessions. Every handled reply carries `Response.outcome`; the web app
 * branches on that, never on `Message`.
 */
import type { Request, Response } from 'express';
import { z } from 'zod';

import { useCases } from '../composition-root.js';
import type { LogInOutcome } from '../use-cases/log-in.js';
import type { SignUpOutcome } from '../use-cases/sign-up.js';
import { handleErrorResponse, handleSuccessResponse } from '../utils/response-handler.js';
import { sessionOf } from '../utils/signed-in-session.js';
import { validate } from '../utils/validate.js';

// bcrypt ignores everything past this many bytes.
const MAX_PASSWORD_BYTES = 72;
const MIN_PASSWORD_LENGTH = 8;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
const signUpSchema = z.object({
  email: emailSchema,
  fullName: z.string().trim().min(1).max(60),
  bio: z.string().trim().max(280).default(''),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH)
    .refine(value => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, 'Password is too long'),
});
const logInSchema = z.object({ email: emailSchema, password: z.string().min(1) });
const refreshSchema = z.object({ refreshToken: z.string().min(1) });

const SIGN_UP_MESSAGE = {
  'signed-up': 'Account created',
  'email-taken': 'User already exists',
} as const satisfies Record<SignUpOutcome['outcome'], string>;

const LOG_IN_MESSAGE = {
  'logged-in': 'Logged in',
  'bad-credentials': 'Invalid email or password',
} as const satisfies Record<LogInOutcome['outcome'], string>;

/** POST /auth/signup */
const signUp = async (req: Request, res: Response) => {
  try {
    const input = validate(signUpSchema, req.body);
    if (!input.isValid) return handleErrorResponse(res, input.message, input.responseData);
    const result = await useCases.signUp(input.value);
    const signedUp = result.outcome === 'signed-up';
    handleSuccessResponse(res, signedUp, SIGN_UP_MESSAGE[result.outcome], result);
  } catch (error) {
    console.error('Error in signUp:', error);
    handleErrorResponse(res, 'Failed to sign up', {}, 500);
  }
};

/** POST /auth/login */
const logIn = async (req: Request, res: Response) => {
  try {
    const input = validate(logInSchema, req.body);
    if (!input.isValid) return handleErrorResponse(res, input.message, input.responseData);
    const result = await useCases.logIn(input.value);
    const loggedIn = result.outcome === 'logged-in';
    handleSuccessResponse(res, loggedIn, LOG_IN_MESSAGE[result.outcome], result);
  } catch (error) {
    console.error('Error in logIn:', error);
    handleErrorResponse(res, 'Failed to log in', {}, 500);
  }
};

/** POST /auth/refresh */
const refreshSession = async (req: Request, res: Response) => {
  try {
    const input = validate(refreshSchema, req.body);
    if (!input.isValid) return handleErrorResponse(res, input.message, input.responseData);
    const result = await useCases.refreshSession(input.value);
    if (result.outcome === 'session-ended')
      return handleErrorResponse(res, 'Please log in again', result, 401);
    handleSuccessResponse(res, true, 'Session refreshed', result);
  } catch (error) {
    console.error('Error in refreshSession:', error);
    handleErrorResponse(res, 'Failed to refresh the session', {}, 500);
  }
};

/** POST /auth/logout */
const logOut = async (req: Request, res: Response) => {
  try {
    const { account, sessionId } = sessionOf(req);
    const result = await useCases.logOut({ userId: account.id, sessionId });
    handleSuccessResponse(res, true, 'Logged out', result);
  } catch (error) {
    console.error('Error in logOut:', error);
    handleErrorResponse(res, 'Failed to log out', {}, 500);
  }
};

export { logIn, logOut, refreshSession, signUp };

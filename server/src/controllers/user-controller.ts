/** HTTP edge of the signed-in user's own profile and uploads. */
import type { Request, Response } from 'express';
import { z } from 'zod';

import { useCases } from '../composition-root.js';
import { toSessionUser } from '../domain/users.js';
import type { UpdateProfileOutcome } from '../use-cases/update-profile.js';
import { handleErrorResponse, handleSuccessResponse } from '../utils/response-handler.js';
import { sessionOf } from '../utils/signed-in-session.js';
import { validate } from '../utils/validate.js';

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1).max(60).optional(),
  bio: z.string().trim().max(280).optional(),
  avatarUrl: z.url().optional(),
});

const UPDATE_PROFILE_MESSAGE = {
  updated: 'Profile updated',
  'foreign-image': 'Upload the image first',
  'user-not-found': 'User not found',
} as const satisfies Record<UpdateProfileOutcome['outcome'], string>;

/** GET /users/me */
const getMe = (req: Request, res: Response) => {
  handleSuccessResponse(res, true, 'Profile fetched', {
    outcome: 'found',
    user: toSessionUser(sessionOf(req).account),
  });
};

/** PATCH /users/me */
const updateMe = async (req: Request, res: Response) => {
  try {
    const input = validate(updateProfileSchema, req.body);
    if (!input.isValid) return handleErrorResponse(res, input.message, input.responseData);
    const userId = sessionOf(req).account.id;
    const result = await useCases.updateProfile({ userId, changes: input.value });
    const updated = result.outcome === 'updated';
    handleSuccessResponse(res, updated, UPDATE_PROFILE_MESSAGE[result.outcome], result);
  } catch (error) {
    console.error('Error in updateMe:', error);
    handleErrorResponse(res, 'Failed to update the profile', {}, 500);
  }
};

/** POST /uploads/signature */
const signUpload = (req: Request, res: Response) => {
  try {
    const signature = useCases.signUpload({ userId: sessionOf(req).account.id });
    handleSuccessResponse(res, true, 'Upload signed', { outcome: 'signed', ...signature });
  } catch (error) {
    console.error('Error in signUpload:', error);
    handleErrorResponse(res, 'Failed to sign the upload', {}, 500);
  }
};

export { getMe, signUpload, updateMe };

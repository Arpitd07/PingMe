import { v2 as cloudinary } from 'cloudinary';

import type { UserId } from '../domain/ids.js';
import type { ImageStore } from '../domain/ports.js';

const ALLOWED_FORMATS = 'jpg,jpeg,png,webp,gif';

const folderFor = (userId: UserId) => `pingme/${userId}`;

const nextCursorOf = (result: unknown) =>
  typeof result === 'object' &&
  result !== null &&
  'next_cursor' in result &&
  typeof result.next_cursor === 'string'
    ? result.next_cursor
    : undefined;

// The browser uploads straight to Cloudinary, so image bytes never pass through the API.
export const createImageStore = ({
  cloudName,
  apiKey,
  apiSecret,
}: {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}): ImageStore => ({
  signUpload: ({ userId }) => {
    const signed = {
      allowed_formats: ALLOWED_FORMATS,
      folder: folderFor(userId),
      timestamp: String(Math.floor(Date.now() / 1000)),
    };
    return {
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      fields: {
        ...signed,
        api_key: apiKey,
        signature: cloudinary.utils.api_sign_request(signed, apiSecret),
      },
    };
  },

  isOwnUpload: ({ url, userId }) => {
    const parsed = URL.parse(url);
    if (!parsed || parsed.origin !== 'https://res.cloudinary.com') return false;
    return (
      parsed.pathname.startsWith(`/${cloudName}/image/upload/`) &&
      parsed.pathname.includes(`/${folderFor(userId)}/`)
    );
  },

  deleteUploads: async ({ userId }) => {
    const credentials = { cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret };
    let cursor: string | undefined;
    // Cloudinary removes a limited batch per call and hands back a cursor while more remain.
    do {
      const result: unknown = await cloudinary.api.delete_resources_by_prefix(
        `${folderFor(userId)}/`,
        { ...credentials, invalidate: true, ...(cursor && { next_cursor: cursor }) },
      );
      cursor = nextCursorOf(result);
    } while (cursor);
  },
});

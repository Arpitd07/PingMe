import type { Response } from 'express';

const handleSuccessResponse = (
  res: Response,
  status: boolean,
  message: string,
  responseData: object = {},
  httpStatus = 200,
) => {
  res.status(httpStatus).json({ Status: status, Message: message, Response: responseData });
};

/** A handled refusal is HTTP 200 with Status false; other codes are for auth and server faults. */
const handleErrorResponse = (
  res: Response,
  message: string,
  responseData: object = {},
  httpStatus = 200,
) => handleSuccessResponse(res, false, message, responseData, httpStatus);

export { handleErrorResponse, handleSuccessResponse };

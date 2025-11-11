import { NextFunction, Request, Response } from "express";
import { CustomErrors } from "../utils/error";
import { getErrorMessage } from ".";

export const errorMiddleware = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof CustomErrors) {
    return res.status(error.statusCode).json({ message: error.message });
  }
  return res.status(500).json({ message: getErrorMessage(error) });
};

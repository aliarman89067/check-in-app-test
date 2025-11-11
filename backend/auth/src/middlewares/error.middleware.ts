import { Request, Response, NextFunction } from "express";
import { getErrorMessage } from ".";
import { CustomErrors } from "../utils/errors";

export const errorMiddleware = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof CustomErrors) {
    return res.status(err.statusCode).json({ message: err.message });
  }
  return res.status(500).json({ message: getErrorMessage(err) });
};

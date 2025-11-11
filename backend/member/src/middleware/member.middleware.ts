import { Request, Response, NextFunction } from "express";
import { CustomErrors } from "../utils/error";
import jwt from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request {
      id: string;
      email: string;
      role: "admin" | "member";
    }
  }
}

export const isMember = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.cookies["check-in-access-token"];
    if (!token) {
      next(new CustomErrors({ statusCode: 401, message: "Token not found!" }));
      return;
    }
    const data = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!) as {
      id: string;
      email: string;
      role: "admin" | "member";
    };
    if (!data.id || !data.email || data.role !== "member") {
      next(
        new CustomErrors({ statusCode: 403, message: "Unauthorized user!" })
      );
      return;
    }
    req.id = data.id;
    req.email = data.email;
    req.role = data.role;
    next();
  } catch (error) {
    next(error);
  }
};

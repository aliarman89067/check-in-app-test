import jwt from "jsonwebtoken";
import { Response } from "express";

export const generateAndSetCookie = ({
  data,
  cookieName,
  secret,
  expiry,
  res,
}: {
  data: any;
  cookieName: string;
  secret: string;
  expiry: any;
  res: Response;
}) => {
  const cookie = jwt.sign(data, secret, { expiresIn: expiry });
  res.cookie(cookieName, cookie, {
    sameSite: "none",
    httpOnly: true,
    secure: true,
  });
};

export const getCookieData = ({
  token,
  secret,
}: {
  token: string;
  secret: string;
}) => {
  const data = jwt.verify(token, secret) as {
    id: string;
    email: string;
    role: "admin" | "member";
  };
  return data;
};

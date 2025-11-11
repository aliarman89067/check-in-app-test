import { NextFunction } from "express";
import { redis } from "./redis";
import { CustomErrors } from "./error";

export const checkSignupPermissions = async (
  email: string,
  next: NextFunction
) => {
  try {
    const count = Number(await redis.get(`member-signup:${email}`)) || 0;
    if (count >= 5) {
      return next(
        new CustomErrors({
          statusCode: 401,
          message: "Too many signup request. Please wait for 30 minutes.",
        })
      );
    }
    await redis.set(`signup:${email}`, count + 1, "EX", 60 * 30);
  } catch (error) {
    console.log(error);
  }
};

// export const checkSignInPermissions = async (
//   email: string,
//   next: NextFunction
// ) => {
//   try {
//     const count = Number(await redis.get(`member-signin:${email}`)) || 0;
//     if (count >= 10) {
//       return next(
//         new CustomErrors({
//           statusCode: 401,
//           message: "Too many signin request. Please wait for 30 minutes.",
//         })
//       );
//     }
//     await redis.set(`signin:${email}`, count + 1, "EX", 60 * 30);
//   } catch (error) {
//     console.log(error);
//   }
// };

export const checkOTP = async (email: string, next: NextFunction) => {
  const notCoolDown = await redis.get(`member-cooldown:${email}`);
  const count = Number(await redis.get(`member-otp:${email}`)) || 0;

  if (notCoolDown) {
    return next(
      new CustomErrors({
        statusCode: 401,
        message: "Please wait for 1 minute before sending OTP again.",
      })
    );
  }
  if (count >= 5) {
    return next(
      new CustomErrors({
        statusCode: 401,
        message:
          "Too many OTP sended. Please wait for 10 minutes before sending OTP again.",
      })
    );
  }
  await redis.set(`cooldown:${email}`, "true", "EX", 60);
  await redis.set(`otp:${email}`, count + 1, "EX", 60 * 10);
};

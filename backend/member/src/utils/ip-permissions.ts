import { NextFunction, Request } from "express";
import { CustomErrors } from "./error";
import { RulesEnum } from "../generated/prisma";
import { prisma } from "./prisma";

interface CheckIpPermissionProps {
  req: Request;
  next: NextFunction;
  organizationId: string;
  rule: RulesEnum;
}

export const checkIPPermission = async ({
  req,
  organizationId,
  rule,
}: CheckIpPermissionProps) => {
  const ip =
    req.headers["cf-connecting-ip"] ||
    req.headers["x-real-ip"] ||
    req.headers["x-forwarded-for"] ||
    req.socket.remoteAddress ||
    "";

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      ipRule: true,
      ips: true,
      rules: true,
    },
  });

  if (organization?.ipRule === "ANYWHERE") return true;

  const isRuleExist = organization?.rules.includes(rule);
  if (!isRuleExist) return true;

  const isValidIP = organization?.ips.includes(ip as string);
  if (!isValidIP) {
    throw new CustomErrors({
      statusCode: 400,
      message: "Your IP address is not authorized to perform this action.",
    });
  }

  return true;
};

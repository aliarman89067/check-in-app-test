import { NextFunction, Request } from "express";
import { CustomErrors } from "./error";
import { RulesEnum } from "../generated/prisma";
import { prisma } from "./prisma";

interface CheckIPPermissionSocketProps {
  organizationId: string;
  rule: RulesEnum;
  ip: string;
}

export const checkIPPermissionSocket = async ({
  ip,
  organizationId,
  rule,
}: CheckIPPermissionSocketProps) => {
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
  if (!isValidIP) return false;

  return true;
};

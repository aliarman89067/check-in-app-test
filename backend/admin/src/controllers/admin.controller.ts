import { Request, Response, NextFunction } from "express";
import { prisma } from "../utils/prisma";
import { Prisma, RulesEnum } from "../generated/prisma";
import { CustomErrors } from "../utils/error";
import { producer } from "../utils/kafka";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { RULES } from "../utils/schema";

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY!,
    secretAccessKey: process.env.AWS_SECRET_KEY!,
  },
});

export const getOrganizations = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const organizations = await prisma.organization.findMany({
      where: {
        adminId,
      },
    });
    res.status(200).json({ organizations });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface GetOrganizationProps extends Request {
  params: {
    organizationId: string;
  };
}

export const getOrganization = async (
  req: GetOrganizationProps,
  res: Response,
  next: NextFunction
) => {
  try {
    const { organizationId } = req.params;
    const { isMember } = req.query;

    let include: Prisma.OrganizationInclude = {};

    if (isMember) {
      include = {
        members: {
          include: {
            member: {
              select: {
                id: true,
                name: true,
                image: true,
                email: true,
              },
            },
          },
        },
      };
    }

    const organization = await prisma.organization.findUnique({
      where: {
        id: organizationId,
      },
      include,
    });
    if (!organization) {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "Organization not found",
        })
      );
    }
    res.status(200).json({ organization });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface createOrganizationRequest extends Request {
  body: {
    organizationName: string;
    organizationImage: string;
    members: { id: string; email: string; designation: string }[];
  };
}

export const createOrganization = async (
  req: createOrganizationRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const data = req.body;
    const adminId = req.id;
    const existingOrganization = await prisma.organization.findFirst({
      where: {
        name: data.organizationName,
      },
    });
    if (existingOrganization) {
      next(
        new CustomErrors({
          statusCode: 400,
          message: "This name already taken",
        })
      );
      return;
    }
    const memberEmails = data.members.map((item) => item.email);
    for (const email of memberEmails) {
      const existingAdmin = await prisma.admin.findFirst({
        where: {
          email,
        },
      });
      if (existingAdmin) {
        next(
          new CustomErrors({
            statusCode: 400,
            message: `${email} this email is already used as a admin account. Please use another email.`,
          })
        );
        return;
      }
    }
    const organization = await prisma.organization.create({
      data: {
        name: data.organizationName,
        imageUrl: data.organizationImage,
        adminId,
      },
    });

    const kafkaMessage = {
      organizationId: organization.id,
      organizationName: organization.name,
      organizationImage: organization.imageUrl,
      members: data.members,
    };
    if (memberEmails.length > 0) {
      await Promise.all(
        data.members.map(async (member) => {
          await prisma.memberPending.create({
            data: {
              organizationId: organization.id,
              email: member.email,
              designation: member.designation,
              status: "pending",
            },
          });
        })
      );
      await producer.send({
        topic: "organization-created",
        messages: [
          {
            value: JSON.stringify(kafkaMessage),
          },
        ],
      });
    }

    res.status(201).json({
      message: "Organization created successfully",
      organizationId: organization.id,
    });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface UpdateOrganizationRequest extends Request {
  body: {
    organizationId: string;
    name: string;
    imageUrl: string;
  };
}

export const updateOrganization = async (
  req: UpdateOrganizationRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { imageUrl, name, organizationId } = req.body;
    const organization = await prisma.organization.update({
      where: {
        id: organizationId,
        adminId,
      },
      data: {
        imageUrl,
        name,
      },
    });
    res.status(200).json(organization);
  } catch (error) {
    next(error);
  }
};

export const deleteOrganization = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {};

export const getPresignedUrl = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { fileName } = req.params;
    const command = new PutObjectCommand({
      Bucket: process.env.AWS_BUKCET_NAME!,
      Key: fileName,
    });
    const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
    res.status(201).json({ message: "Presigned URL generated", url });
  } catch (error) {
    next(error);
  }
};

interface GetOrganizationStatesProps extends Request {
  params: {
    organizationId: string;
  };
}
export const getOrganizationStates = async (
  req: GetOrganizationStatesProps,
  res: Response,
  next: NextFunction
) => {
  try {
    const { organizationId } = req.params;
    const adminId = req.id;

    const organization = await prisma.organization.findUnique({
      where: {
        id: organizationId,
      },
      select: {
        projects: {
          select: {
            id: true,
            status: true,
          },
        },
        checks: {
          select: {
            id: true,
            isCheckInLate: true,
          },
        },
        memberPending: {
          where: {
            status: "pending",
          },
          select: {
            id: true,
          },
        },
        members: {
          select: {
            id: true,
          },
        },
      },
    });
    const members = organization?.members.length || 0;
    const pendingMembers = organization?.memberPending.length || 0;
    const projects = organization?.projects.length || 0;
    const pendingProjects =
      organization?.projects.filter(
        (project) =>
          project.status === "Pending" || project.status === "Working"
      ).length || 0;
    const checks = organization?.checks.length || 0;
    const checkInLate =
      organization?.checks.filter((check) => check.isCheckInLate).length || 0;
    const checkInOnTime =
      organization?.checks.filter((check) => !check.isCheckInLate).length || 0;
    const chats = 0;
    const unreadChats = 0;

    res.status(200).json({
      members,
      pendingMembers,
      projects,
      pendingProjects,
      checks,
      checkInLate,
      checkInOnTime,
      chats,
      unreadChats,
    });
  } catch (error) {
    next(error);
  }
};

interface UpdateSocketRequest extends Request {
  body: {
    socketId: string;
  };
}

export const updateSocket = async (
  req: UpdateSocketRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { socketId } = req.body;
    const adminId = req.id;
    await prisma.admin.update({
      where: {
        id: adminId,
      },
      data: {
        socketId,
      },
    });
    res.status(200).json({ success: true, message: "Socket Id updated" });
  } catch (error) {
    next(error);
  }
};

interface GetChatMembersRequest extends Request {
  params: {
    organizationId: string;
  };
}

export const getChatMembers = async (
  req: GetChatMembersRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { organizationId } = req.params;

    const organization = await prisma.organization.findUnique({
      where: {
        id: organizationId,
        adminId,
      },
      include: {
        members: {
          include: {
            member: {
              omit: {
                password: true,
              },
              include: {
                info: {
                  where: {
                    organizationId,
                  },
                  select: {
                    designation: true,
                  },
                },
              },
            },
          },
        },
        admin: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            socketId: true,
          },
        },
      },
    });
    const members = organization?.members.map((member) => ({
      id: member.member.id,
      name: member.member.name,
      email: member.member.email,
      image: member.member.image,
      designation: member.member.info[0].designation,
      socketId: member.member.socketId,
    }));

    res.status(200).json({ members, admin: organization?.admin });
  } catch (error) {
    next(error);
  }
};

interface UpdateAdminRequest extends Request {
  body: {
    name: string;
    image: string;
  };
}

export const updateAdmin = async (
  req: UpdateAdminRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { image, name } = req.body;

    const admin = await prisma.admin.update({
      where: {
        id: adminId,
      },
      data: {
        image,
        name,
      },
    });
    const data = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      image: admin.image,
      role: "admin",
      createdAt: admin.createdAt,
    };
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
};

interface AllowAnyWhereRequest extends Request {
  body: {
    organizationId: string;
  };
}
export const allowAnyWhere = async (
  req: AllowAnyWhereRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { organizationId } = req.body;

    await prisma.organization.update({
      where: {
        id: organizationId,
        adminId,
      },
      data: {
        ipRule: "ANYWHERE",
      },
    });

    res.json({ success: true, message: "IP settings updated successfully" });
  } catch (error) {
    next(error);
  }
};
interface UpdateIPRulesRequest extends Request {
  body: {
    ips: string[];
    rules: { rule: string; label: string }[];
    organizationId: string;
  };
}
export const updateIPRules = async (
  req: UpdateIPRulesRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { ips, rules, organizationId } = req.body;

    rules.forEach((rule) => {
      const isValidRule = RULES.find(
        (item) => item.rule === rule.rule && item.label === rule.label
      );
      if (!isValidRule) {
        return next(
          new CustomErrors({
            statusCode: 400,
            message: "Provided rule is not valid. Please try again!",
          })
        );
      }
    });

    await prisma.organization.update({
      where: {
        id: organizationId,
        adminId,
      },
      data: {
        ipRule: "LIMITED",
        ips,
        rules: rules.map((item) => item.rule) as RulesEnum[],
      },
    });
    res
      .status(200)
      .json({ sucess: true, message: "IP settings updated successfully" });
  } catch (error) {
    next(error);
  }
};
interface IPSettingsRequest extends Request {
  params: {
    organizationId: string;
  };
}
export const IPSettings = async (
  req: IPSettingsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { organizationId } = req.params;

    const ipSettings = await prisma.organization.findUnique({
      where: {
        id: organizationId,
        adminId,
      },
      select: {
        ipRule: true,
        ips: true,
        rules: true,
      },
    });
    res.status(200).json(ipSettings);
  } catch (error) {
    next(error);
  }
};

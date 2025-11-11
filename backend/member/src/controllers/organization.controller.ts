import { NextFunction, Request, Response } from "express";
import { prisma } from "../utils/prisma";
import { CustomErrors } from "../utils/error";

// Get Member organizations
export const getOrganizations = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.id;
    const member = await prisma.member.findUnique({
      where: {
        id,
      },
      include: {
        organizations: {
          include: {
            organization: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });
    if (!member || !member.organizations || member.organizations.length === 0) {
      next(new CustomErrors({ statusCode: 404, message: "Member not valid!" }));
      return;
    }
    const organizations = member.organizations.map((item) => item.organization);
    res.status(200).json({ organizations: organizations });
  } catch (error) {
    next(error);
  }
};

interface GetAnalyticsCountRequest extends Request {
  params: {
    organizationId: string;
  };
}

export const getAnalyticsCount = async (
  req: GetAnalyticsCountRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { organizationId } = req.params;
    const memberId = req.id;

    const member = await prisma.member.findUnique({
      where: {
        id: memberId,
        organizations: {
          some: {
            organizationId,
          },
        },
      },
      include: {
        leaves: {
          select: {
            id: true,
          },
        },
        checks: {
          select: {
            isCheckInLate: true,
          },
        },
        projects: {
          select: {
            project: {
              select: {
                status: true,
              },
            },
          },
        },
      },
    });

    if (!member) {
      return next(
        new CustomErrors({ statusCode: 404, message: "Member not found!" })
      );
    }

    const projects = member.projects.length;
    const pendingProjects = member.projects.filter(
      (project) => project.project.status === "Pending"
    ).length;

    const checkIn = member.checks.length;
    const lateCheckIn = member.checks.filter(
      (check) => check.isCheckInLate
    ).length;

    const totalAttendance = member.checks.length + member.leaves.length;
    const attendance = member.checks.length;

    // TODO update this to proper chat logic after completed chat feature
    const chats = 0;
    const unreadChats = 0;

    res.status(200).json({
      projects,
      pendingProjects,
      checkIn,
      lateCheckIn,
      totalAttendance,
      attendance,
      chats,
      unreadChats,
    });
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
    const memberId = req.id;

    const member = await prisma.member.findUnique({
      where: {
        id: memberId,
      },
    });
    if (!member) {
      return next(
        new CustomErrors({ statusCode: 400, message: "Member not found!" })
      );
    }

    const organization = await prisma.organization.findUnique({
      where: {
        id: organizationId,
      },
    });
    if (!organization) {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "Organization not found!",
        })
      );
    }
    res.status(200).json({ organization });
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
    const memberId = req.id;
    const { organizationId } = req.params;

    const organization = await prisma.organization.findUnique({
      where: {
        id: organizationId,
      },
      include: {
        members: {
          include: {
            member: {
              omit: { password: true },
              include: {
                info: {
                  where: { organizationId },
                  select: { designation: true },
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
    const members = organization?.members
      .filter((member) => member.member.id !== memberId)
      .map((member) => ({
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
    const memberId = req.id;

    await prisma.member.update({
      where: {
        id: memberId,
      },
      data: {
        socketId,
      },
    });
    res
      .status(200)
      .json({ message: "Socket id updated successfully", success: true });
  } catch (error) {
    next(error);
  }
};

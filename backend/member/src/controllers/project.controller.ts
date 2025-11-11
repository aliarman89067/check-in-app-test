import { subDays, subMonths, subYears } from "date-fns";
import { Request, Response, NextFunction } from "express";
import { prisma } from "../utils/prisma";
import { CustomErrors } from "../utils/error";
import { Status } from "../generated/prisma";
import { checkIPPermission } from "../utils/ip-permissions";

interface GetProjectAnalyticsRequest extends Request {
  params: {
    organizationId: string;
  };
  query: {
    duration: "week" | "month" | "year";
  };
}

export const getProjectAnalytics = async (
  req: GetProjectAnalyticsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const memberId = req.id;
    const { organizationId } = req.params;
    const { duration } = req.query;

    const now = new Date();
    let durationAgo = now;
    if (duration === "week") {
      durationAgo = subDays(now, 7);
    } else if (duration === "month") {
      durationAgo = subMonths(now, 1);
    } else if (duration === "year") {
      durationAgo = subYears(now, 1);
    }

    const projects = await prisma.project.findMany({
      where: {
        organizationId,
        members: {
          every: {
            memberId,
          },
        },
        AND: [
          {
            createdAt: {
              gte: durationAgo,
            },
          },
          {
            createdAt: {
              lte: now,
            },
          },
        ],
      },
      select: { id: true, status: true },
    });

    const totalNumber = projects.length;
    const obtainNumber = projects.filter(
      (project) => project.status === "Completed"
    ).length;
    res.status(200).json({ totalNumber, obtainNumber });
  } catch (error) {
    next(error);
  }
};

interface GetProjectsRequest extends Request {
  query: {
    limit: string;
  };
  params: {
    organizationId: string;
  };
}

export const getProjects = async (
  req: GetProjectsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { limit } = req.query;
    const { organizationId } = req.params;
    const memberId = req.id;

    const projects = await prisma.project.findMany({
      where: {
        organizationId,
        members: {
          some: {
            memberId,
          },
        },
      },
      include: {
        members: {
          include: {
            member: {
              select: { id: true, name: true, email: true, image: true },
            },
          },
        },
      },
      take: limit ? Number(limit) : 20,
      orderBy: {
        createdAt: "desc",
      },
    });

    const filteredData = projects.map((project) => {
      return {
        id: project.id,
        organizationId: project.organizationId,
        title: project.title,
        description: project.description,
        tags: project.tags,
        percentage: project.percentage,
        status: project.status,
        startDate: project.startDate,
        deadLine: project.deadline,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        members: project.members.map((item) => {
          return {
            id: item.member.id,
            name: item.member.name,
            email: item.member.email,
            image: item.member.image,
          };
        }),
      };
    });

    const pendingProjects = filteredData
      .filter(
        (project) =>
          project.status === "Pending" || project.status === "Working"
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    const completedProjects = filteredData
      .filter((project) => project.status === "Completed")
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    res.status(200).json({ pendingProjects, completedProjects });
  } catch (error) {
    next(error);
  }
};

interface UpdateProjectRequest extends Request {
  body: {
    projectId: string;
    organizationId: string;
    percentage: number;
    status: Status;
  };
}
export const updateProject = async (
  req: UpdateProjectRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { organizationId, percentage, projectId, status } = req.body;
    await checkIPPermission({
      req,
      next,
      organizationId,
      rule: "PROJECTUPDATE",
    });
    const memberId = req.id;
    const project = await prisma.project.findUnique({
      where: {
        id: projectId,
        organizationId,
        members: {
          some: {
            memberId,
          },
        },
      },
    });
    if (!project) {
      return next(
        new CustomErrors({ statusCode: 404, message: "Project not found!" })
      );
    }
    await prisma.project.update({
      where: {
        id: projectId,
        organizationId,
        members: {
          some: {
            memberId,
          },
        },
      },
      data: {
        percentage,
        status,
      },
    });
    res
      .status(200)
      .json({ message: "Project updated successfully", success: true });
  } catch (error) {
    next(error);
  }
};

interface CompleteProjectRequest extends Request {
  body: {
    projectId: string;
    organizationId: string;
  };
}

export const completeProject = async (
  req: CompleteProjectRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const memberId = req.id;
    const { organizationId, projectId } = req.body;
    await checkIPPermission({
      req,
      next,
      organizationId,
      rule: "PROJECTUPDATE",
    });
    const project = await prisma.project.findUnique({
      where: {
        id: projectId,
        organizationId,
        members: {
          some: {
            memberId,
          },
        },
      },
    });
    if (!project) {
      return next(
        new CustomErrors({ statusCode: 404, message: "Project not found!" })
      );
    }
    await prisma.project.update({
      where: {
        id: projectId,
        organizationId,
        members: {
          some: {
            memberId,
          },
        },
      },
      data: {
        status: "Completed",
      },
    });
    res
      .status(200)
      .json({ success: true, message: "Project completed successfully" });
  } catch (error) {
    next(error);
  }
};

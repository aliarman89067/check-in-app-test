import { Request, Response, NextFunction } from "express";
import { prisma } from "../utils/prisma";
import { CustomErrors } from "../utils/error";
import { $Enums, Prisma } from "../generated/prisma";
import {
  differenceInDays,
  differenceInMonths,
  endOfMonth,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
  subWeeks,
  subYears,
} from "date-fns";

interface CreateProjectRequest extends Request {
  body: {
    members: string[];
    tags?: string[];
    organizationId: string;
    title: string;
    description: string;
    deadline: Date;
  };
}
export const createProject = async (
  req: CreateProjectRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { members, organizationId, title, description, deadline, tags } =
      req.body;

    await Promise.all(
      members.map(async (memberId) => {
        try {
          return await prisma.member.findUnique({
            where: {
              id: memberId,
            },
          });
        } catch (error) {
          console.log(error);
          return next(
            new CustomErrors({
              statusCode: 400,
              message: "Please add valid members and try again!",
            })
          );
        }
      })
    );
    const isOrganization = await prisma.organization.findUnique({
      where: {
        id: organizationId,
      },
    });
    if (!isOrganization) {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "Organization not found!",
        })
      );
    }
    const project = await prisma.project.create({
      data: {
        organizationId,
        title,
        description,
        tags,
        percentage: 0,
        deadline: new Date(deadline),
        status: "Pending",
      },
    });
    await Promise.all(
      members.map(async (memberId) => {
        return await prisma.memberProject.create({
          data: {
            projectId: project.id,
            memberId,
          },
        });
      })
    );
    res
      .status(201)
      .json({ success: true, message: "Project assigned successfully" });
  } catch (error) {
    console.log(error);
    next(
      new CustomErrors({ statusCode: 500, message: "Something went wrong!" })
    );
  }
};

interface UpdateProjectRequest extends Request {
  body: {
    projectId: string;
    members: string[];
    organizationId: string;
    tags?: string[];
    title: string;
    status: Prisma.EnumStatusFieldUpdateOperationsInput;
    description: string;
    deadline: Date;
    percentage: number;
  };
}
export const updateProject = async (
  req: UpdateProjectRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      projectId,
      members,
      organizationId,
      title,
      description,
      deadline,
      tags,
      status,
      percentage,
    } = req.body;

    await Promise.all(
      members.map(async (memberId) => {
        try {
          return await prisma.member.findUnique({
            where: {
              id: memberId,
              organizations: {
                some: {
                  id: organizationId,
                },
              },
            },
          });
        } catch (error) {
          console.log(error);
          return next(
            new CustomErrors({
              statusCode: 400,
              message: "Please add valid members and try again!",
            })
          );
        }
      })
    );
    await prisma.project.update({
      where: {
        id: projectId,
      },
      data: {
        title,
        description,
        deadline: new Date(deadline),
        tags,
        status,
        percentage,
      },
    });
    res
      .status(200)
      .json({ success: true, message: "Project updated successfully" });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface GetProjectProps extends Request {
  params: {
    projectId: string;
  };
}

export const getProject = async (
  req: GetProjectProps,
  res: Response,
  next: NextFunction
) => {
  try {
    const { projectId } = req.params;
    const project = await prisma.project.findUnique({
      where: {
        id: projectId,
      },
      include: {
        members: {
          include: {
            member: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
              },
            },
          },
        },
      },
    });
    if (!project) {
      return next(
        new CustomErrors({ statusCode: 404, message: "No project found!" })
      );
    }
    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

interface GetProjectsProps extends Request {
  params: {
    organizationId: string;
  };
}

export const getProjects = async (
  req: GetProjectsProps,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { recent } = req.query;
    const { organizationId: id } = req.params;
    let organization = null;
    if (recent) {
      organization = await prisma.organization.findFirst({
        where: {
          id,
          adminId,
        },
        include: {
          projects: {
            where: {
              status: {
                in: ["Working", "Pending"],
              },
            },
            include: {
              members: {
                include: {
                  member: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                      image: true,
                    },
                  },
                },
              },
            },
            take: 3,
          },
        },
      });
    } else {
      organization = await prisma.organization.findFirst({
        where: {
          id,
          adminId,
        },
        include: {
          projects: {
            include: {
              members: {
                include: {
                  member: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                      image: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
    }
    if (!organization) {
      return next(
        new CustomErrors({
          statusCode: 404,
          message: "Organizaton not found. Please try again later!",
        })
      );
    }
    const filteredData = organization.projects.map((item) => {
      return {
        id: item.id,
        title: item.title,
        description: item.description,
        tags: item.tags,
        percentage: item.percentage,
        status: item.status,
        startDate: item.startDate,
        deadLine: item.deadline,
        members: item.members.map((i) => i.member),
        createdAt: item.createdAt,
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
    console.log(error);
    next(error);
  }
};

interface DeleteProjectsProps extends Request {
  body: {
    projectIds: string[];
  };
}

export const deleteProjects = async (
  req: DeleteProjectsProps,
  res: Response,
  next: NextFunction
) => {
  try {
    const { projectIds } = req.body;
    console.log(projectIds);
    await prisma.project.deleteMany({
      where: {
        id: { in: projectIds },
      },
    });
    res
      .status(200)
      .json({ success: true, message: "Project(s) Deleted successfully" });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface CompleteProjectRequest extends Request {
  body: {
    id: string;
  };
}

export const completeProject = async (
  req: CompleteProjectRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.body.id;
    await prisma.project.update({
      where: {
        id,
      },
      data: {
        status: "Completed",
      },
    });
    res
      .status(200)
      .json({ success: true, message: "Project status change to complete" });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface ReAssignProjectsRequest extends Request {
  body: {
    projectIds: string[];
  };
}

export const reAssignProjects = async (
  req: ReAssignProjectsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { projectIds } = req.body;
    if (!projectIds || projectIds.length < 1) {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "Project Id(s) is required!",
        })
      );
    }
    await prisma.project.updateMany({
      where: {
        id: {
          in: projectIds,
        },
      },
      data: {
        status: "Pending",
        percentage: 0,
      },
    });
    res
      .status(201)
      .json({ success: true, message: "Project Re assigned successfully" });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

type duration = "week" | "1 month" | "3 month" | "7 month" | "year";
interface GetProjectsAnalyticsRequest extends Request {
  query: {
    duration: duration;
  };
  params: {
    organizationId: string;
  };
}

export const getProjectsAnalytics = async (
  req: GetProjectsAnalyticsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { duration } = req.query;
    const { organizationId } = req.params;
    let durationAgo: Date = new Date();
    const now = new Date();
    if (duration === "week") {
      durationAgo = subWeeks(now, 1);
    } else if (duration === "1 month") {
      durationAgo = startOfMonth(subMonths(now, 1));
    } else if (duration === "3 month") {
      durationAgo = startOfMonth(subMonths(now, 3));
    } else if (duration === "7 month") {
      durationAgo = startOfMonth(subMonths(now, 7));
    } else if (duration === "year") {
      durationAgo = subYears(now, 1);
    }

    const projects = await prisma.project.findMany({
      where: {
        organizationId,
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
      select: {
        id: true,
        createdAt: true,
        status: true,
      },
    });

    const map = new Map<
      string,
      { ids: string[]; assigned: number; completed: number; date: string }
    >();
    const totalDiff = differenceInDays(now, durationAgo);

    for (let i = totalDiff; i >= 0; i--) {
      const d = subDays(now, i);
      const date = d.toLocaleDateString("sv-SE");

      const filteredProjects = projects.filter((item) => {
        const projectDate = new Date(item.createdAt).toLocaleDateString(
          "sv-SE"
        );
        return projectDate === date;
      });

      if (!map.has(date)) {
        map.set(date, {
          ids: filteredProjects.map((project) => project.id),
          assigned: filteredProjects.length,
          completed: filteredProjects.filter(
            (project) => project.status === "Completed"
          ).length,
          date: date,
        });
      }
    }

    const result = [...map.values()];

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

interface GetProjectsMonthlyAnalyticsRequest extends Request {
  query: {
    duration: "3 months" | "7 months" | "year";
  };
  params: {
    organizationId: string;
  };
}

export const getProjectsMonthlyAnalytics = async (
  req: GetProjectsMonthlyAnalyticsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { duration } = req.query;
    const { organizationId } = req.params;
    const adminId = req.id;
    const admin = await prisma.admin.findUnique({
      where: {
        id: adminId,
      },
    });
    if (!admin) {
      return next(
        new CustomErrors({ statusCode: 401, message: "Unauthorized user!" })
      );
    }
    const now = new Date();
    const endDate = endOfMonth(now);
    let durationAgo = now;
    if (duration === "3 months") {
      durationAgo = subMonths(now, 3);
    } else if (duration === "7 months") {
      durationAgo = startOfMonth(subMonths(now, 7));
    } else {
      durationAgo = startOfMonth(subMonths(now, 12));
    }
    const projects = await prisma.project.findMany({
      where: {
        organizationId,
        createdAt: {
          gte: durationAgo,
          lte: endDate,
        },
      },
    });

    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const map = new Map<
      string,
      { month: string; assigned: number; completed: number }
    >();
    const diffInDays = differenceInMonths(endDate, durationAgo);
    for (let i = 1; i <= diffInDays; i++) {
      const monthData = subMonths(endDate, diffInDays - i);
      const month = monthNames[monthData.getMonth()];
      const filteredProjects = projects.filter((project) => {
        const projectDate = new Date(project.createdAt);
        return (
          projectDate.getMonth() === monthData.getMonth() &&
          projectDate.getFullYear() === monthData.getFullYear()
        );
      });
      if (!map.has(month)) {
        map.set(month, {
          month,
          assigned: filteredProjects.length,
          completed: filteredProjects.filter(
            (project) => project.status === "Completed"
          ).length,
        });
      }
    }

    res.send(Array.from(map.values()));
  } catch (error) {
    next(error);
  }
};

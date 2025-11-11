import { NextFunction, Request, Response } from "express";
import { prisma } from "../utils/prisma";
import { CustomErrors } from "../utils/error";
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
import { Prisma } from "../generated/prisma";

interface SetCheckInCheckOutRequest extends Request {
  body: {
    checkIn: {
      checkInHour: number;
      checkInMinute: number;
      time: "AM" | "PM";
    };
    checkOut: {
      checkOutHour: number;
      checkOutMinute: number;
      time: "AM" | "PM";
    };
    organizationId: string;
    gracePeriod?: number;
  };
}

export const setCheckInCheckOut = async (
  req: SetCheckInCheckOutRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { checkIn, checkOut, organizationId, gracePeriod } = req.body;
    let isGracePeriod = false;
    if (gracePeriod && !isNaN(gracePeriod) && gracePeriod > 0) {
      isGracePeriod = true;
    }
    const adminId = req.id;

    const organization = await prisma.organization.findUnique({
      where: {
        id: organizationId,
        adminId,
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
    const organizationSettings = await prisma.organizationSettings.findFirst({
      where: {
        organizationId,
      },
    });
    if (!organizationSettings) {
      await prisma.organizationSettings.create({
        data: {
          organizationId,
          gracePeriod: isGracePeriod ? gracePeriod : null,
          checkInTime: {
            ...checkIn,
          },
          checkOutTime: {
            ...checkOut,
          },
        },
      });
    } else {
      await prisma.organizationSettings.update({
        where: {
          organizationId,
        },
        data: {
          gracePeriod: isGracePeriod ? gracePeriod : null,
          checkInTime: {
            ...checkIn,
          },
          checkOutTime: {
            ...checkOut,
          },
        },
      });
    }
    res
      .status(201)
      .json({ success: true, message: "Check in/out updated successfully" });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface GetChecksSettingsRequest extends Request {
  params: {
    organizationId: string;
  };
}

export const getChecksSettings = async (
  req: GetChecksSettingsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { organizationId } = req.params;
    const adminId = req.id;

    const organization = await prisma.organization.findUnique({
      where: {
        id: organizationId,
        adminId,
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
    const checksSettings = await prisma.organizationSettings.findFirst({
      where: {
        organizationId,
      },
      select: {
        checkInTime: true,
        checkOutTime: true,
        gracePeriod: true,
      },
    });
    res.status(200).json(checksSettings);
  } catch (error) {
    console.log(error);
    next(error);
  }
};

type duration = "week" | "1 month" | "3 month" | "7 month" | "year";
interface GetChecksAnalyticsRequest extends Request {
  query: {
    duration: duration;
  };
  params: {
    organizationId: string;
  };
}

export const getChecksAnalytics = async (
  req: GetChecksAnalyticsRequest,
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

    const checks = await prisma.check.findMany({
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
        type: true,
        isCheckInLate: true,
      },
    });

    const map = new Map<
      string,
      { ids: string[]; onTime: number; late: number; date: string }
    >();
    const totalDiff = differenceInDays(now, durationAgo);

    for (let i = totalDiff; i >= 0; i--) {
      const d = subDays(now, i);
      const date = d.toLocaleDateString("sv-SE");

      const filteredChecks = checks.filter((item) => {
        const checkDate = new Date(item.createdAt).toLocaleDateString("sv-SE");
        return checkDate === date;
      });

      if (!map.has(date)) {
        map.set(date, {
          ids: filteredChecks.map((check) => check.id),
          onTime: filteredChecks.filter((item) => !item.isCheckInLate).length,
          late: filteredChecks.filter((item) => item.isCheckInLate).length,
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

interface GetChecksMonthlyAnalyticsRequest extends Request {
  query: {
    duration: "3 months" | "7 months" | "year";
  };
  params: {
    organizationId: string;
  };
}
export const getChecksMonthlyAnalytics = async (
  req: GetChecksMonthlyAnalyticsRequest,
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
    const checks = await prisma.check.findMany({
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
      { month: string; late: number; onTime: number }
    >();
    const diffInDays = differenceInMonths(endDate, durationAgo);
    for (let i = 1; i <= diffInDays; i++) {
      const monthData = subMonths(endDate, diffInDays - i);
      const month = monthNames[monthData.getMonth()];
      const filteredChecks = checks.filter((check) => {
        const checkDate = new Date(check.createdAt);
        return (
          checkDate.getMonth() === monthData.getMonth() &&
          checkDate.getFullYear() === monthData.getFullYear()
        );
      });
      if (!map.has(month)) {
        map.set(month, {
          month,
          late: filteredChecks.filter((check) => check.isCheckInLate).length,
          onTime: filteredChecks.filter((check) => !check.isCheckInLate).length,
        });
      }
    }

    res.send(Array.from(map.values()));
  } catch (error) {
    next(error);
  }
};

interface GetCheckAttendanceRequest extends Request {
  query: {
    duration: "this week" | "this month" | "this year";
    selectedMember: string;
  };
  params: {
    organizationId: string;
  };
}

export const getCheckAttendance = async (
  req: GetCheckAttendanceRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { duration, selectedMember } = req.query;
    const { organizationId } = req.params;
    const adminId = req.id;

    const now = new Date();
    let durationAgo = new Date();
    if (duration === "this week") {
      durationAgo = startOfWeek(now, { weekStartsOn: 1 });
    } else if (duration === "this month") {
      durationAgo = startOfMonth(now);
    } else if (duration === "this year") {
      durationAgo = startOfYear(now);
    }

    let checks = null;
    if (selectedMember === "all") {
      checks = await prisma.check.findMany({
        where: {
          organizationId,
          createdAt: {
            gte: durationAgo,
            lte: now,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          type: true,
          createdAt: true,
          checkInTime: true,
          checkOutTime: true,
          isCheckInLate: true,
          isCheckOutEarly: true,
          checkInDifference: true,
          checkOutDifference: true,
          checkInMessage: true,
          checkOutMessage: true,
          isGrace: true,
        },
      });
    } else {
      checks = await prisma.check.findMany({
        where: {
          organizationId,
          member: {
            email: selectedMember,
          },
          createdAt: {
            gte: durationAgo,
            lte: now,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          type: true,
          createdAt: true,
          checkInTime: true,
          checkOutTime: true,
          isCheckInLate: true,
          isCheckOutEarly: true,
          checkInDifference: true,
          checkOutDifference: true,
          checkInMessage: true,
          checkOutMessage: true,
          isGrace: true,
        },
      });
    }

    let leaves = null;
    if (selectedMember === "all") {
      leaves = await prisma.leave.findMany({
        where: {
          organizationId,
          createdAt: {
            gte: durationAgo,
            lte: now,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    } else {
      leaves = await prisma.leave.findMany({
        where: {
          organizationId,
          member: {
            email: selectedMember,
          },
          createdAt: {
            gte: durationAgo,
            lte: now,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    }

    const map = new Map<string, any>();
    const diffInDays = differenceInDays(now, durationAgo);
    for (let i = diffInDays; i >= 0; i--) {
      const d = subDays(now, i);
      const date = d.toLocaleDateString("sv-SE");

      const checksForDate = checks.filter(
        (check) =>
          new Date(check.createdAt).toLocaleDateString("sv-SE") === date
      );

      const leavesForDate = leaves.filter(
        (leave) =>
          new Date(leave.createdAt).toLocaleDateString("sv-SE") === date
      );

      const data = [
        ...checksForDate,
        ...leavesForDate.map((l) => ({ ...l, type: "Leave" })),
      ];
      map.set(date, data.length > 0 ? data : null);
    }

    const result = Array.from(map.values()).flatMap((item) => item);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

import { NextFunction, Request, Response } from "express";
import { prisma } from "../utils/prisma";
import { CustomErrors } from "../utils/error";
import dayjs from "dayjs";
import {
  differenceInDays,
  differenceInMonths,
  endOfMonth,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
  subYears,
} from "date-fns";
import { checkIPPermission } from "../utils/ip-permissions";

interface CheckInOutRequest extends Request {
  body: {
    organizationId: string;
    message: string;
    checkInDate: Date;
  };
}
// Member Check In / Out
export const checkInOut = async (
  req: CheckInOutRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const memberId = req.id;
    const { organizationId, message, checkInDate } = req.body;

    await checkIPPermission({ req, next, organizationId, rule: "CHECKINOUT" });
    const checkSettings = await prisma.organizationSettings.findFirst({
      where: {
        organizationId,
      },
    });

    if (!checkSettings) {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "You're organization dont have any check in/out settings.",
        })
      );
    }

    const lastCheck = await prisma.check.findFirst({
      where: {
        memberId,
        organizationId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 1,
    });

    let type = "checkIn";
    const now = dayjs(checkInDate);
    let hour = 0;
    let minute = 0;
    let expectedTime = dayjs();
    let diffInMinutes = 0;
    let isLate = false;
    let isEarly = false;

    if (!lastCheck || lastCheck.type === "CheckOut") {
      hour = (checkSettings?.checkInTime as { checkInHour: number })
        .checkInHour;
      minute = (checkSettings?.checkInTime as { checkInMinute: number })
        .checkInMinute;
      expectedTime = dayjs().hour(hour).minute(minute).second(0);

      isLate = false;
      let isGrace = false;

      if (now.isBefore(expectedTime)) {
        isLate = false;
        console.log("ON TIME");
      } else {
        diffInMinutes = now.diff(expectedTime, "minute");
        if (checkSettings.gracePeriod) {
          isGrace = true;
          console.log("GRACE PERIOD");
          if (checkSettings.gracePeriod < diffInMinutes) {
            console.log("LATE");
            isLate = true;
          }
        } else {
          isLate = true;
          console.log("LATE WITHOUT GRACE PERIOD");
        }
      }
      await prisma.check.create({
        data: {
          type: "CheckIn",
          isCheckInLate: isLate,
          checkInDifference: diffInMinutes,
          isCheckOutEarly: false,
          isGrace,
          checkInMessage: message,
          checkInTime: checkInDate,
          memberId,
          organizationId,
        },
      });
    } else if (lastCheck.type === "CheckIn") {
      hour = (checkSettings?.checkOutTime as { checkOutHour: number })
        .checkOutHour;
      minute = (checkSettings?.checkOutTime as { checkOutMinute: number })
        .checkOutMinute;
      expectedTime = dayjs().hour(hour).minute(minute).second(0);
      type = "checkOut";
      isEarly = false;

      if (now.isAfter(expectedTime) || now.isSame(expectedTime)) {
        isEarly = false;
        console.log("ON TIME");
      } else {
        diffInMinutes = now.diff(expectedTime, "minute");
        isEarly = true;
      }
      await prisma.check.update({
        where: {
          id: lastCheck.id,
        },
        data: {
          type: "CheckOut",
          isCheckOutEarly: isEarly,
          checkOutDifference: diffInMinutes,
          checkOutMessage: message,
          checkOutTime: now.toDate(),
        },
      });
    }

    let text = "";
    if (type === "checkIn") {
      text = isLate
        ? `Check in ${Math.abs(diffInMinutes)} minutes late.`
        : "Check in on time.";
    } else if (type === "checkOut") {
      text = isEarly
        ? `Check out ${Math.abs(diffInMinutes)} minutes early.`
        : "Check out on time.";
    }

    res.status(201).json({
      success: true,
      message: text,
      type,
      checkInTime: now.toDate(),
    });
  } catch (error) {
    next(error);
  }
};

interface GetCheckRequest extends Request {
  params: {
    organizationId: string;
  };
}

export const getCheck = async (
  req: GetCheckRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const memberId = req.id;
    const { organizationId } = req.params;

    const organization = await prisma.memberOrganization.findFirst({
      where: {
        memberId,
        organizationId,
      },
    });
    if (!organization) {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "Member or Organization not found",
        })
      );
    }
    const checks = await prisma.check.findFirst({
      where: {
        memberId,
        organizationId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    res.status(200).json(checks);
  } catch (error) {
    next(error);
  }
};

interface GetChecksAndAttendanceRequest extends Request {
  params: {
    organizationId: string;
  };
  query: {
    duration: "this week" | "this month" | "this year";
  };
}

export const getChecksAndAttendance = async (
  req: GetChecksAndAttendanceRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const memberId = req.id;
    const { organizationId } = req.params;
    const { duration } = req.query;

    const now = new Date();
    let durationAgo = new Date();
    if (duration === "this week") {
      durationAgo = startOfWeek(now, { weekStartsOn: 1 });
    } else if (duration === "this month") {
      durationAgo = startOfMonth(now);
    } else if (duration === "this year") {
      durationAgo = startOfYear(now);
    }

    const checks = await prisma.check.findMany({
      where: {
        organizationId,
        memberId,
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
    const leaves = await prisma.leave.findMany({
      where: {
        organizationId,
        memberId,
        createdAt: {
          gte: durationAgo,
          lte: now,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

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
    console.log(error);
    next(error);
  }
};

interface GetAttendanceRequest extends Request {
  params: {
    organizationId: string;
  };
  query: {
    duration: "week" | "month" | "year";
  };
}
export const getAttendance = async (
  req: GetAttendanceRequest,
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

    const checkIn = await prisma.check.findMany({
      where: {
        organizationId,
        memberId,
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
      select: { id: true },
    });

    const leaves = await prisma.leave.findMany({
      where: {
        organizationId,
        memberId,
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
      select: { id: true },
    });

    const totalNumber = checkIn.length + leaves.length;
    const obtainNumber = checkIn.length;
    res.status(200).json({ totalNumber, obtainNumber });
  } catch (error) {
    next(error);
  }
};

interface GetChecksRequest extends Request {
  params: {
    organizationId: string;
  };
  // query:{
  //   duration: "week" | "month" | "year"
  // }
}

export const getChecks = async (
  req: GetChecksRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const memberId = req.id;
    const { organizationId } = req.params;

    const now = new Date();
    const startOfCurrentYear = startOfYear(now);
    const endOfCurrentMonth = endOfMonth(now);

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

    // Fetch only checks from start of year to now
    const checks = await prisma.check.findMany({
      where: {
        memberId,
        organizationId,
        createdAt: {
          gte: startOfCurrentYear,
          lte: endOfCurrentMonth,
        },
      },
      select: {
        createdAt: true,
        isCheckInLate: true,
      },
    });

    // Build monthly summary
    const map = new Map<
      string,
      { OnTime: number; Late: number; month: string }
    >();
    const diffInMonths = differenceInMonths(
      endOfCurrentMonth,
      startOfCurrentYear
    );

    for (let i = 0; i <= diffInMonths; i++) {
      const monthDate = subMonths(endOfCurrentMonth, diffInMonths - i);
      const month = monthNames[monthDate.getMonth()];

      const filteredChecks = checks.filter((item) => {
        const checkDate = new Date(item.createdAt);
        return (
          checkDate.getMonth() === monthDate.getMonth() &&
          checkDate.getFullYear() === monthDate.getFullYear()
        );
      });

      map.set(month, {
        month,
        OnTime: filteredChecks.filter((item) => !item.isCheckInLate).length,
        Late: filteredChecks.filter((item) => item.isCheckInLate).length,
      });
    }

    res.status(200).json(Array.from(map.values()));
  } catch (error) {
    next(error);
  }
};

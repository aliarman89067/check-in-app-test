import { Request, Response, NextFunction } from "express";
import { prisma } from "../utils/prisma";
import { CustomErrors } from "../utils/error";
import { producer } from "../utils/kafka";

interface GetMembersRequest extends Request {
  params: {
    organizationId: string;
  };
}

export const getMembers = async (
  req: GetMembersRequest,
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
        new CustomErrors({ statusCode: 400, message: "Organization not found" })
      );
    }
    const unfilteredMembers = await prisma.memberOrganization.findMany({
      where: {
        organizationId,
      },
      include: {
        member: {
          include: {
            checks: true,
            projects: true,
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
    });
    const members = unfilteredMembers.map((item) => ({
      id: item.member.id,
      name: item.member.name,
      image: item.member.image,
      email: item.member.email,
      checks: item.member.checks.length,
      projects: item.member.projects.length,
      designation: item.member.info[0].designation,
    }));
    res.send(members);
  } catch (error) {
    next(error);
  }
};

interface AddLeaveProps extends Request {
  body: {
    reason?: string;
    organizationId: string;
    memberId: string;
  };
}

export const addLeave = async (
  req: AddLeaveProps,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { organizationId, memberId, reason } = req.body;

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
    await prisma.leave.create({
      data: {
        memberId,
        organizationId,
        reason: reason?.trim().length ? reason : "",
      },
    });
    res
      .status(200)
      .json({ success: true, message: "Leave added successfully" });
  } catch (error) {
    next(error);
  }
};

interface GetLeaveProps extends Request {
  params: {
    memberId: string;
  };
}

export const getLeave = async (
  req: GetLeaveProps,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = await req.id;
    const { memberId } = req.params;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const leave = await prisma.leave.findFirst({
      where: {
        memberId,
        createdAt: {
          gte: today,
          lte: tomorrow,
        },
      },
    });
    res.json(leave);
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface UpdateLeaveProps extends Request {
  body: {
    reason?: string;
    organizationId: string;
    memberId: string;
    leaveId: string;
  };
}

export const updateLeave = async (
  req: UpdateLeaveProps,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { organizationId, memberId, reason, leaveId } = req.body;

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
    const leave = await prisma.leave.findUnique({
      where: {
        id: leaveId,
        memberId,
      },
    });
    if (!leave) {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "Leave not found",
        })
      );
    }
    await prisma.leave.update({
      where: {
        id: leaveId,
        memberId,
      },
      data: {
        reason: reason?.trim().length ? reason : "",
      },
    });
    res
      .status(200)
      .json({ success: true, message: "Leave updated successfully" });
  } catch (error) {
    next(error);
  }
};

interface RemoveLeaveRequest extends Request {
  body: {
    memberId: string;
    leaveId: string;
  };
}

export const removeLeave = async (
  req: RemoveLeaveRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { leaveId, memberId } = req.body;
    await prisma.leave.delete({
      where: {
        id: leaveId,
        memberId,
      },
    });
    res
      .status(200)
      .json({ success: true, message: "Leave removed successfully!" });
  } catch (error) {
    next(error);
  }
};

interface RemovePendingMemberRequest extends Request {
  params: {
    memberId: string;
    organizationId: string;
  };
}

export const removePendingMember = async (
  req: RemovePendingMemberRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { memberId, organizationId } = req.params;

    const organization = await prisma.organization.findUnique({
      where: {
        id: organizationId,
        adminId,
      },
    });

    if (!organization) {
      return next(
        new CustomErrors({
          statusCode: 404,
          message: "Member / Organization not found!",
        })
      );
    }
    const memberOrganization = await prisma.memberOrganization.findFirst({
      where: {
        memberId: memberId,
        organizationId,
      },
    });
    if (!memberOrganization) {
      return next(
        new CustomErrors({
          statusCode: 404,
          message: "Member / Organization not found!",
        })
      );
    }

    await prisma.memberOrganization.delete({
      where: {
        id: memberOrganization.id,
      },
    });
    res.status(200).json({
      success: true,
      message: `Member deleted successfully ${memberId}`,
    });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface AddMembersRequest extends Request {
  body: {
    organizationId: string;
    members: {
      id: string;
      designation: string;
      email: string;
    }[];
  };
}

export const addMembers = async (
  req: AddMembersRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { members, organizationId } = req.body;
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
    for (const member of members) {
      await prisma.memberPending.deleteMany({
        where: {
          email: member.email,
        },
      });
      const existingMember = await prisma.member.findFirst({
        where: {
          email: member.email,
          organizations: {
            some: {
              organizationId,
            },
          },
        },
      });
      if (existingMember) {
        next(
          new CustomErrors({
            statusCode: 400,
            message: `${member.email} this email is already used in this organization. Please use another email.`,
          })
        );
        return;
      }
      const existingAdmin = await prisma.admin.findFirst({
        where: {
          email: member.email,
        },
      });
      if (existingAdmin) {
        next(
          new CustomErrors({
            statusCode: 400,
            message: `${member.email} this email is already used as a admin account. Please use another email.`,
          })
        );
        return;
      }
    }
    const kafkaMessage = {
      organizationId: organization.id,
      organizationName: organization.name,
      organizationImage: organization.imageUrl,
      members: members,
    };

    if (members.length > 0) {
      await Promise.all(
        members.map(async (member) => {
          await prisma.memberPending.create({
            data: {
              organizationId: organization.id,
              designation: member.designation,
              email: member.email,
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
      message: "Member added successfully",
      success: true,
    });
  } catch (error) {
    next(error);
  }
};

interface GetPendingMembersRequest extends Request {
  params: {
    organizationId: string;
  };
}

export const getPendingMembers = async (
  req: GetPendingMembersRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { organizationId } = req.params;
    const admin = prisma.admin.findUnique({
      where: {
        id: adminId,
        organizations: {
          some: {
            id: organizationId,
          },
        },
      },
    });
    if (!admin) {
      return next(
        new CustomErrors({
          statusCode: 404,
          message: "Admin / organization not found",
        })
      );
    }
    const pendingMembers = await prisma.memberPending.findMany({
      where: {
        organizationId,
        status: "pending",
      },
    });
    res.status(200).json(pendingMembers);
  } catch (error) {
    next(error);
  }
};

interface DeletePendingMemberRequest extends Request {
  params: {
    email: string;
    organizationId: string;
  };
}

export const deletePendingMember = async (
  req: DeletePendingMemberRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, organizationId } = req.params;

    await prisma.memberPending.deleteMany({
      where: {
        email,
        organizationId,
      },
    });
    await prisma.memberInvitation.deleteMany({
      where: {
        memberEmail: email,
        organizationId,
      },
    });

    res
      .status(200)
      .json({ success: true, message: "Pending member remove successfully" });
  } catch (error) {
    next(error);
  }
};

interface ResendInvitationRequest extends Request {
  body: {
    organizationId: string;
    email: string;
  };
}

export const resendInvitation = async (
  req: ResendInvitationRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, organizationId } = req.body;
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
    const memberPending = await prisma.memberPending.findFirst({
      where: {
        email,
        organizationId,
      },
    });
    if (!memberPending) {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "Member not valid!",
        })
      );
    }
    await prisma.memberInvitation.deleteMany({
      where: {
        memberEmail: email,
        organizationId,
      },
    });
    const kafkaMessage = {
      organizationId: organization.id,
      organizationName: organization.name,
      organizationImage: organization.imageUrl,
      members: [
        { email: memberPending.email, designation: memberPending.designation },
      ],
    };

    await producer.send({
      topic: "organization-created",
      messages: [
        {
          value: JSON.stringify(kafkaMessage),
        },
      ],
    });

    res.status(201).json({
      message: "Invitation send successfully",
      success: true,
    });
  } catch (error) {
    next(error);
  }
};

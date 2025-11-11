import { Request, Response, NextFunction } from "express";
import { prisma } from "../utils/prisma";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { CustomErrors } from "../utils/error";

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY!,
    secretAccessKey: process.env.AWS_SECRET_KEY!,
  },
});

export const getChats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    console.log("Admin Id ", adminId);
    const { memberId, organizationId } = req.params;
    console.log("Member id ", memberId);
    const chats = await prisma.chat.findMany({
      where: {
        AND: [
          // Must involve this admin
          {
            OR: [
              {
                adminSend: {
                  some: {
                    adminId: adminId,
                    deleteForMe: false,
                  },
                },
                deleteForEveryone: false,
              },
              {
                adminReceive: {
                  some: {
                    adminId: adminId,
                  },
                },
              },
            ],
          },
          // Must involve this member
          {
            OR: [
              {
                memberSend: {
                  some: {
                    MemberId: memberId,
                  },
                },
              },
              {
                memberReceive: {
                  some: {
                    MemberId: memberId,
                  },
                },
              },
            ],
          },
        ],
        organizationId,
      },
      include: {
        memberSend: {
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
        memberReceive: {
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
        adminSend: {
          include: {
            admin: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
              },
            },
          },
        },
        adminReceive: {
          include: {
            admin: {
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

    const formatted = chats.map((chat) => {
      const sendId =
        chat.memberSend.length > 0
          ? chat.memberSend[0].MemberId
          : chat.adminSend[0].adminId;
      const name =
        chat.memberSend.length > 0
          ? chat.memberSend[0].member.name
          : chat.adminSend[0].admin.name;
      const email =
        chat.memberSend.length > 0
          ? chat.memberSend[0].member.email
          : chat.adminSend[0].admin.email;
      const image =
        chat.memberSend.length > 0
          ? chat.memberSend[0].member.image
          : chat.adminSend[0].admin.image;

      return {
        id: sendId,
        chatId: chat.chatId,
        message: chat.text,
        status: chat.status,
        image,
        email,
        name,
        images: chat.images,
        files: chat.files,
        createdAt: chat.createdAt,
      };
    });
    res.status(200).json(formatted);
  } catch (error) {
    next(error);
  }
};

interface GetPresignedUrlRequest extends Request {
  body: {
    fileNames: string[];
  };
}

export const getPresignedUrl = async (
  req: GetPresignedUrlRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { fileNames } = req.body;
    const urls = await Promise.all(
      fileNames.map(async (fileName) => {
        const command = new PutObjectCommand({
          Bucket: process.env.AWS_BUKCET_NAME!,
          Key: fileName,
        });
        const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
        return { url, fileName };
      })
    );
    res.status(201).json(urls);
  } catch (error) {
    next(error);
  }
};

export const deleteForMe = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const adminId = req.id;
    const { chatId } = req.body;
    console.log("chatId ", chatId);
    await prisma.adminSend.update({
      where: {
        chatId,
        adminId,
      },
      data: {
        deleteForMe: true,
      },
    });
    res
      .status(200)
      .json({ success: true, message: "Chat deleted for you", chatId });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

interface DeleteAllChatsRequest extends Request {
  params: {
    memberId: string;
    organizationId: string;
  };
}

export const deleteAllChats = async (
  req: DeleteAllChatsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { memberId, organizationId } = req.params;
    const adminId = req.id;

    const result = await prisma.chat.deleteMany({
      where: {
        AND: [
          {
            OR: [
              {
                adminSend: {
                  some: {
                    adminId,
                  },
                },
              },
              {
                adminReceive: {
                  some: {
                    adminId,
                  },
                },
              },
            ],
          },
          {
            OR: [
              {
                memberSend: {
                  some: {
                    MemberId: memberId,
                  },
                },
              },
              {
                memberReceive: {
                  some: {
                    MemberId: memberId,
                  },
                },
              },
            ],
          },
          {
            organizationId,
          },
        ],
      },
    });

    if (result.count === 0) {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "Not chats found to delete!",
        })
      );
    }

    res.status(200).json({ success: true, message: "All chats deleted" });
  } catch (error) {
    next(error);
  }
};

interface GetRecentChatsRequest extends Request {
  params: {
    organizationId: string;
  };
}

export const getRecentChats = async (
  req: GetRecentChatsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { organizationId } = req.params;
    const adminId = req.id;
    const members = await prisma.memberOrganization.findMany({
      where: { organizationId },
      include: {
        member: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            chatsReceive: {
              where: {
                chat: {
                  organizationId,
                  adminSend: { some: {} },
                },
              },
              orderBy: {
                chat: {
                  createdAt: "desc",
                },
              },
              take: 1,
              include: {
                chat: {
                  select: {
                    id: true,
                    text: true,
                    status: true,
                    createdAt: true,
                  },
                },
              },
            },
            chatsSend: {
              where: {
                chat: {
                  organizationId,
                  adminReceive: { some: {} },
                },
              },
              orderBy: {
                chat: {
                  createdAt: "desc",
                },
              },
              take: 1,
              include: {
                chat: {
                  select: {
                    id: true,
                    text: true,
                    status: true,
                    createdAt: true,
                  },
                },
              },
            },
          },
        },
      },
      take: 20,
    });
    console.log(members);
    const formatted = members
      .map((m) => {
        const lastChatOfMember = m.member.chatsSend[0]?.chat;
        const lastChatOfAdmin = m.member.chatsReceive[0]?.chat;
        if (lastChatOfMember && !lastChatOfAdmin) {
          return {
            id: m.member.id,
            name: m.member.name,
            email: m.member.email,
            image: m.member.image,
            chatId: lastChatOfMember?.id,
            message: lastChatOfMember?.text,
            status: lastChatOfMember?.status,
            createdAt: lastChatOfMember?.createdAt,
          };
        } else if (lastChatOfAdmin && !lastChatOfMember) {
          return {
            id: m.member.id,
            name: m.member.name,
            email: m.member.email,
            image: m.member.image,
            chatId: lastChatOfAdmin?.id,
            message: lastChatOfAdmin?.text,
            status: lastChatOfAdmin?.status,
            createdAt: lastChatOfAdmin?.createdAt,
          };
        } else if (lastChatOfAdmin && lastChatOfMember) {
          let lastChat = null;
          const isMemberChat =
            new Date(lastChatOfMember.createdAt).getTime() >
            new Date(lastChatOfAdmin.createdAt).getTime();
          if (isMemberChat) {
            lastChat = lastChatOfMember;
          } else {
            lastChat = lastChatOfAdmin;
          }
          return {
            id: m.member.id,
            name: m.member.name,
            email: m.member.email,
            image: m.member.image,
            chatId: lastChat?.id,
            message: lastChat?.text,
            status: lastChat?.status,
            createdAt: lastChat?.createdAt,
          };
        } else {
          return;
        }
      })
      .filter((item) => item);

    res.status(200).json(formatted);
  } catch (error) {
    console.log(error);
  }
};

import e, { Request, Response, NextFunction } from "express";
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
    const memberId = req.id;
    const { memberId: id, isAdmin, organizationId } = req.params;
    let chats = null;

    if (isAdmin === "true") {
      chats = await prisma.chat.findMany({
        where: {
          AND: [
            // Must involve this admin
            {
              OR: [
                {
                  memberSend: {
                    some: {
                      MemberId: memberId,
                      deleteForMe: false,
                    },
                  },
                  deleteForEveryone: false,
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
            // Must involve this member
            {
              OR: [
                {
                  adminSend: {
                    some: {
                      adminId: id,
                    },
                  },
                },
                {
                  adminReceive: {
                    some: {
                      adminId: id,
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
    } else {
      chats = await prisma.chat.findMany({
        where: {
          AND: [
            // Must involve this admin
            {
              OR: [
                {
                  memberSend: {
                    some: {
                      MemberId: memberId,
                      deleteForMe: false,
                    },
                  },
                  deleteForEveryone: false,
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
            // Must involve this member
            {
              OR: [
                {
                  memberSend: {
                    some: {
                      MemberId: id,
                    },
                  },
                },
                {
                  memberReceive: {
                    some: {
                      MemberId: id,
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
    }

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
        files: chat.files,
        images: chat.images,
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
    const memberId = req.id;
    const { chatId } = req.body;
    console.log("chatId ", chatId);
    await prisma.memberSend.update({
      where: {
        chatId,
        MemberId: memberId,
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
    isAdmin: "true" | "false";
  };
}

export const deleteAllChats = async (
  req: DeleteAllChatsRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { memberId, isAdmin, organizationId } = req.params;
    const id = req.id;
    if (isAdmin === "false") {
      const result = await prisma.chat.deleteMany({
        where: {
          AND: [
            {
              OR: [
                {
                  memberSend: {
                    some: {
                      MemberId: id,
                    },
                  },
                },
                {
                  memberReceive: {
                    some: {
                      MemberId: id,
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
            message: "No chats found to delete!",
          })
        );
      }
    } else if (isAdmin === "true") {
      const result = await prisma.chat.deleteMany({
        where: {
          AND: [
            {
              OR: [
                {
                  memberSend: {
                    some: {
                      MemberId: id,
                    },
                  },
                },
                {
                  memberReceive: {
                    some: {
                      MemberId: id,
                    },
                  },
                },
              ],
            },
            {
              OR: [
                {
                  adminSend: {
                    some: {
                      adminId: memberId,
                    },
                  },
                },
                {
                  adminReceive: {
                    some: {
                      adminId: memberId,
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
            message: "No chats found to delete!",
          })
        );
      }
    } else {
      return next(
        new CustomErrors({
          statusCode: 400,
          message: "User role is not valid!",
        })
      );
    }

    res.status(200).json({ success: true, message: "All chats deleted" });
  } catch (error) {
    next(error);
  }
};

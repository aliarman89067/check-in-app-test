import { Request, Response, NextFunction } from "express";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { prisma } from "../utils/prisma";
import { checkIPPermission } from "../utils/ip-permissions";

const s3Client = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY!,
    secretAccessKey: process.env.AWS_SECRET_KEY!,
  },
});

interface GetPresignedUrlRequest extends Request {
  params: {
    fileName: string;
  };
}

export const getPresignedUrl = async (
  req: GetPresignedUrlRequest,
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

    res.status(201).json({ url });
  } catch (error) {
    next(error);
  }
};

interface UpdateMemberRequest extends Request {
  body: {
    organizationId: string;
    name: string;
    image: string;
  };
}

export const updateMember = async (
  req: UpdateMemberRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { image, name, organizationId } = req.body;
    await checkIPPermission({
      req,
      next,
      organizationId,
      rule: "UPDATEMEMBERPROFILE",
    });
    const memberId = req.id;
    const member = await prisma.member.update({
      where: {
        id: memberId,
      },
      data: {
        name,
        image,
      },
    });
    const data = {
      id: member.id,
      name: member.name,
      email: member.email,
      image: member.image,
      role: "member",
      createdAt: member.createdAt,
    };
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
};

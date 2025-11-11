import jwt from "jsonwebtoken";
import { prisma } from "../utils/prisma";

interface SyncSocketProps {
  socketId: string;
  token: string | undefined;
  role: "member";
}

export const syncSocket = async ({
  socketId,
  token,
  role,
}: SyncSocketProps) => {
  try {
    if (role === "member" && token) {
      const data = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!) as {
        id: string;
        email: string;
        role: "member";
      };
      if (data.id && data.email) {
        await prisma.member.update({
          where: {
            id: data.id,
          },
          data: {
            socketId,
          },
        });
      }
    }
  } catch (error) {
    console.log(error);
  }
};

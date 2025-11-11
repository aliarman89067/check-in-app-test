import jwt from "jsonwebtoken";
import { prisma } from "../utils/prisma";

interface SyncSocketProps {
  socketId: string;
  token: string | undefined;
  role: "admin";
}

export const syncSocket = async ({
  socketId,
  token,
  role,
}: SyncSocketProps) => {
  try {
    if (role === "admin" && token) {
      const data = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET!) as {
        id: string;
        email: string;
        role: "admin";
      };
      if (data.id && data.email) {
        console.log("Updating admin socket id");
        await prisma.admin.update({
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

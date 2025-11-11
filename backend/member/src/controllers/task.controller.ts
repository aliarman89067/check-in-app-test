import { Request, Response, NextFunction } from "express";
import { prisma } from "../utils/prisma";
import { CustomErrors } from "../utils/error";

interface GetTasksRequest extends Request {
  params: {
    organizationId: string;
  };
}

export const getTasks = async (
  req: GetTasksRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const memberId = req.id;
    const { organizationId } = req.params;

    const tasks = await prisma.task.findMany({
      where: {
        memberId,
        organizationId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
};

interface CreateTasksRequest extends Request {
  body: {
    text: string;
    organizationId: string;
  };
}
export const createTask = async (
  req: CreateTasksRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { text, organizationId } = req.body;
    const memberId = req.id;
    const task = await prisma.task.create({
      data: {
        text,
        memberId,
        organizationId,
        isCompleted: false,
      },
    });
    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
};

interface UpdateTaskRequest extends Request {
  body: {
    taskId: string;
  };
}
export const updateTask = async (
  req: UpdateTaskRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const memberId = req.id;
    const { taskId } = req.body;
    const task = await prisma.task.findUnique({
      where: {
        id: taskId,
      },
    });

    if (!task) {
      return next(
        new CustomErrors({
          statusCode: 404,
          message: "Task not found!",
        })
      );
    }

    const updatedTask = await prisma.task.update({
      where: {
        id: taskId,
      },
      data: {
        isCompleted: !task.isCompleted,
      },
    });
    res.status(200).json(updatedTask);
  } catch (error) {
    next(error);
  }
};

interface DeleteTaskRequest extends Request {
  params: {
    taskId: string;
  };
}

export const deleteTask = async (
  req: DeleteTaskRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const memberId = req.id;
    const { taskId } = req.params;
    await prisma.task.delete({
      where: {
        id: taskId,
      },
    });
    res
      .status(200)
      .json({ success: true, message: "Task deleted successfully" });
  } catch (error) {
    next(error);
  }
};

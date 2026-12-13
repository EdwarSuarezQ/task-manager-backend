import { Router } from "express";
import { authRequired } from "../middlewares/validateToken.js";
import {
  getTasks,
  createTask,
  getTask,
  updateTask,
  deleteTask,
  getUserNotifications,
  getAdminNotifications,
  markNotificationAsRead,
} from "../controllers/tasks.controller.js";
import { validateSchema } from "../middlewares/validator.middleware.js";
import { createTaskSchema, updateTaskSchema } from "../schemas/task.schema.js";

const router = Router();

router.get("/tasks", authRequired, getTasks);

router.get("/tasks/:id", authRequired, getTask);

router.post(
  "/tasks",
  authRequired,
  validateSchema(createTaskSchema),
  createTask
);

router.delete("/tasks/:id", authRequired, deleteTask);

router.put(
  "/tasks/:id",
  authRequired,
  validateSchema(updateTaskSchema),
  updateTask
);

router.get("/notifications", authRequired, getUserNotifications);

router.get("/admin/notifications", authRequired, getAdminNotifications);

router.post("/notifications/read", authRequired, markNotificationAsRead);

export default router;

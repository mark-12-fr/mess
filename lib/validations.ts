import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(24, "Username must be 24 characters or fewer")
  .regex(
    /^[a-zA-Z0-9._]+$/,
    "Use letters, numbers, periods and underscores only",
  );

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be 60 characters or fewer"),
  username: usernameSchema,
  email: z.email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(72, "Password must be 72 characters or fewer"),
});

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be 60 characters or fewer"),
  username: usernameSchema,
  bio: z
    .string()
    .trim()
    .max(160, "Bio must be 160 characters or fewer")
    .optional()
    .transform((value) => value ?? ""),
});

export const messageSchema = z.object({
  conversationId: z.string().min(1),
  body: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(4000, "Message must be 4000 characters or fewer"),
});

export const friendRequestSchema = z.object({
  userId: z.string().min(1),
});

export const friendActionSchema = z.object({
  action: z.enum(["accept", "reject", "cancel"]),
});

export const callCreateSchema = z.object({
  receiverId: z.string().min(1),
  type: z.enum(["voice", "video"]),
});

export const callUpdateSchema = z.object({
  status: z.enum([
    "ringing",
    "answered",
    "missed",
    "declined",
    "ended",
    "cancelled",
  ]),
});

export const conversationCreateSchema = z.object({
  userId: z.string().min(1),
});

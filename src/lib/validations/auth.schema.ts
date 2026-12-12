import { z } from "zod";

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Username minimal 2 karakter")
    .max(40, "Username maksimal 40 karakter"),
  password: z
    .string()
    .min(3, "Kata sandi minimal 3 karakter")
    .max(100, "Kata sandi terlalu panjang"),
});

export type LoginInput = z.infer<typeof loginSchema>;

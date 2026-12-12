import { z } from "zod";

export const createRtUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter (contoh: RT.05)")
    .max(30, "Username maksimal 30 karakter")
    .regex(/^[A-Za-z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, underscore, atau strip"),
  wilayah: z
    .string()
    .trim()
    .min(3, "Keterangan wilayah wajib diisi")
    .max(100, "Keterangan wilayah maksimal 100 karakter"),
  namaKetua: z
    .string()
    .trim()
    .min(3, "Nama ketua pengurus minimal 3 karakter")
    .max(100, "Nama ketua maksimal 100 karakter"),
  noHp: z
    .string()
    .trim()
    .max(25, "Nomor HP maksimal 25 karakter")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(5, "Kata sandi awal minimal 5 karakter")
    .max(100, "Kata sandi maksimal 100 karakter"),
});

export const updateRtUserSchema = z.object({
  namaKetua: z
    .string()
    .trim()
    .min(3, "Nama ketua pengurus minimal 3 karakter")
    .max(100, "Nama ketua maksimal 100 karakter")
    .optional(),
  wilayah: z
    .string()
    .trim()
    .min(3, "Keterangan wilayah minimal 3 karakter")
    .max(100, "Keterangan wilayah maksimal 100 karakter")
    .optional(),
  noHp: z
    .string()
    .trim()
    .max(25, "Nomor HP maksimal 25 karakter")
    .optional()
    .nullable(),
  isActive: z.boolean().optional(),
  newPassword: z
    .string()
    .min(5, "Password baru minimal 5 karakter")
    .max(100, "Password baru maksimal 100 karakter")
    .optional()
    .or(z.literal("")),
});

export type CreateRtUserInput = z.infer<typeof createRtUserSchema>;
export type UpdateRtUserInput = z.infer<typeof updateRtUserSchema>;

import { z } from "zod";
import { PROPOSAL_CATEGORIES } from "@/lib/constants";

export const createProposalSchema = z.object({
  judul: z
    .string()
    .trim()
    .min(5, "Judul usulan minimal 5 karakter")
    .max(180, "Judul usulan maksimal 180 karakter"),
  kategori: z.enum(PROPOSAL_CATEGORIES, {
    errorMap: () => ({ message: "Silakan pilih kategori usulan yang valid" }),
  }),
  lokasi: z
    .string()
    .trim()
    .min(5, "Lokasi & dimensi/volume pekerjaan minimal 5 karakter")
    .max(200, "Lokasi maksimal 200 karakter"),
  estimasiAnggaran: z.coerce
    .number({ invalid_type_error: "Estimasi anggaran harus berupa angka" })
    .finite("Estimasi anggaran tidak valid")
    .min(100_000, "Estimasi anggaran minimal Rp 100.000")
    .max(50_000_000_000, "Estimasi anggaran melebihi batas wajar"),
  deskripsi: z
    .string()
    .trim()
    .min(10, "Deskripsi/urgensi minimal 10 karakter")
    .max(2000, "Deskripsi maksimal 2000 karakter"),
});

export const verifyProposalSchema = z.object({
  status: z.enum(["MENUNGGU_VERIFIKASI", "DITERIMA", "PERLU_REVISI"], {
    errorMap: () => ({ message: "Status verifikasi tidak valid" }),
  }),
  catatanAdmin: z
    .string()
    .trim()
    .max(1000, "Catatan admin maksimal 1000 karakter")
    .optional()
    .nullable(),
});

export type CreateProposalInput = z.infer<typeof createProposalSchema>;
export type VerifyProposalInput = z.infer<typeof verifyProposalSchema>;

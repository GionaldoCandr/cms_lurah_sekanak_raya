import { z } from "zod";
import { PROPOSAL_CATEGORIES } from "@/lib/constants";

export const uploadedPhotoSchema = z.object({
  cloudinaryPublicId: z
    .string()
    .trim()
    .min(3, "Public ID foto Cloudinary tidak valid")
    .max(300),
  secureUrl: z
    .string()
    .trim()
    .url("URL foto lokasi tidak valid")
    .refine(
      (val) =>
        val.startsWith("https://res.cloudinary.com/") ||
        val.startsWith("/images/"),
      "URL foto harus berasal dari Cloudinary resmi"
    ),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z
    .string()
    .trim()
    .refine(
      (m) => m.startsWith("image/"),
      "File yang diunggah harus berupa gambar (JPG/PNG/WebP)"
    ),
  bytes: z.coerce.number().int().min(0).max(10 * 1024 * 1024),
  width: z.coerce.number().int().positive().optional(),
  height: z.coerce.number().int().positive().optional(),
});

export const proposalFieldsSchema = z.object({
  judul: z
    .string()
    .trim()
    .min(5, "Permasalahan / judul usulan minimal 5 karakter")
    .max(180, "Permasalahan / judul usulan maksimal 180 karakter"),
  kategori: z.enum(PROPOSAL_CATEGORIES, {
    message: "Silakan pilih kategori pembangunan yang valid",
  }),
  alamatLokasi: z
    .string()
    .trim()
    .min(5, "Alamat lokasi usulan minimal 5 karakter")
    .max(220, "Alamat lokasi maksimal 220 karakter"),
  volumeSatuan: z
    .string()
    .trim()
    .min(1, "Volume / satuan wajib diisi (contoh: 140 Meter, 8 Titik)")
    .max(80, "Volume / satuan maksimal 80 karakter"),
  dimensi: z
    .string()
    .trim()
    .min(1, "Dimensi pekerjaan wajib diisi (contoh: Panjang 140m x Lebar 2.5m)")
    .max(120, "Dimensi maksimal 120 karakter"),
  deskripsi: z
    .string()
    .trim()
    .min(10, "Keterangan / tingkat urgensi minimal 10 karakter")
    .max(2000, "Deskripsi maksimal 2000 karakter"),
});

export const createProposalSchema = proposalFieldsSchema.extend({
  primaryPhoto: uploadedPhotoSchema,
  extraPhotos: z.array(uploadedPhotoSchema).max(4, "Maksimal 4 foto tambahan").optional(),
});

export const reviseProposalSchema = proposalFieldsSchema.extend({
  replacePrimaryPhoto: uploadedPhotoSchema.optional().nullable(),
  addExtraPhotos: z.array(uploadedPhotoSchema).max(4, "Maksimal 4 foto tambahan").optional(),
  removePhotoIds: z.array(z.string().trim().min(1)).max(10).optional(),
});

export const verifyProposalSchema = z.object({
  status: z.enum(["MENUNGGU_VERIFIKASI", "DITERIMA", "PERLU_REVISI"], {
    message: "Status verifikasi tidak valid",
  }),
  catatanAdmin: z
    .string()
    .trim()
    .max(1000, "Catatan admin maksimal 1000 karakter")
    .optional()
    .nullable(),
});

export const proposalQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
  search: z.string().trim().max(100).optional(),
  status: z.string().trim().max(40).optional(),
  wilayah: z.string().trim().max(40).optional(),
  tahun: z.string().trim().max(10).optional(),
  dateFrom: z.string().trim().max(20).optional(),
  dateTo: z.string().trim().max(20).optional(),
});

export type UploadedPhotoInput = z.infer<typeof uploadedPhotoSchema>;
export type CreateProposalInput = z.infer<typeof createProposalSchema>;
export type ReviseProposalInput = z.infer<typeof reviseProposalSchema>;
export type VerifyProposalInput = z.infer<typeof verifyProposalSchema>;
export type ProposalQueryInput = z.infer<typeof proposalQuerySchema>;

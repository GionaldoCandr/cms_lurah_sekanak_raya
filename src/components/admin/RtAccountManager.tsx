"use client";

import React, { useState } from "react";
import { KeyRound, Phone, Trash2, UserPlus } from "lucide-react";
import {
  createRtUserSchema,
  updateRtUserSchema,
} from "@/lib/validations/user.schema";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export interface RtAccountRow {
  id: string;
  username: string;
  wilayah: string;
  namaKetua: string;
  noHp: string | null;
  isActive: boolean;
  proposalCount: number;
}

interface RtAccountManagerProps {
  initialUsers: RtAccountRow[];
}

export function RtAccountManager({ initialUsers }: RtAccountManagerProps) {
  const { showToast } = useToast();
  const [users, setUsers] = useState<RtAccountRow[]>(initialUsers);

  // Add account modal state
  const [addOpen, setAddOpen] = useState(false);
  const [addUsername, setAddUsername] = useState("");
  const [addWilayah, setAddWilayah] = useState("");
  const [addNamaKetua, setAddNamaKetua] = useState("");
  const [addNoHp, setAddNoHp] = useState("");
  const [addPassword, setAddPassword] = useState("");
  const [addSaving, setAddSaving] = useState(false);
  const [addError, setAddError] = useState("");

  // Edit / Reset password modal state
  const [editingUser, setEditingUser] = useState<RtAccountRow | null>(null);
  const [editNamaKetua, setEditNamaKetua] = useState("");
  const [editWilayah, setEditWilayah] = useState("");
  const [editNoHp, setEditNoHp] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);
  const [editNewPassword, setEditNewPassword] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete confirmation modal state
  const [deletingUser, setDeletingUser] = useState<RtAccountRow | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  function openEditModal(user: RtAccountRow) {
    setEditingUser(user);
    setEditNamaKetua(user.namaKetua);
    setEditWilayah(user.wilayah);
    setEditNoHp(user.noHp || "");
    setEditIsActive(user.isActive);
    setEditNewPassword("");
    setEditError("");
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setAddError("");

    const parsed = createRtUserSchema.safeParse({
      username: addUsername.toUpperCase(),
      wilayah: addWilayah,
      namaKetua: addNamaKetua,
      noHp: addNoHp,
      password: addPassword,
    });

    if (!parsed.success) {
      setAddError(parsed.error.issues[0]?.message || "Data akun tidak valid.");
      return;
    }

    setAddSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || "Gagal membuat akun baru.");
        return;
      }

      setUsers((prev) =>
        [
          ...prev,
          {
            id: data.user.id,
            username: data.user.username,
            wilayah: data.user.wilayah,
            namaKetua: data.user.namaKetua,
            noHp: data.user.noHp,
            isActive: data.user.isActive,
            proposalCount: 0,
          },
        ].sort((a, b) => a.username.localeCompare(b.username))
      );

      setAddOpen(false);
      setAddUsername("");
      setAddWilayah("");
      setAddNamaKetua("");
      setAddNoHp("");
      setAddPassword("");
      showToast(
        `Akun wilayah ${data.user.username} berhasil ditambahkan!`,
        "success"
      );
    } catch {
      setAddError("Terjadi gangguan jaringan.");
    } finally {
      setAddSaving(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setEditError("");

    const parsed = updateRtUserSchema.safeParse({
      namaKetua: editNamaKetua,
      wilayah: editWilayah,
      noHp: editNoHp || null,
      isActive: editIsActive,
      newPassword: editNewPassword,
    });

    if (!parsed.success) {
      setEditError(parsed.error.issues[0]?.message || "Data pembaruan tidak valid.");
      return;
    }

    setEditSaving(true);
    try {
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Gagal memperbarui akun.");
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id
            ? {
                ...u,
                namaKetua: data.user.namaKetua,
                wilayah: data.user.wilayah,
                noHp: data.user.noHp,
                isActive: data.user.isActive,
              }
            : u
        )
      );

      setEditingUser(null);
      showToast(
        editNewPassword.trim()
          ? `Akun ${editingUser.username} & password baru berhasil diperbarui.`
          : `Data pengurus ${editingUser.username} berhasil diperbarui.`,
        "success"
      );
    } catch {
      setEditError("Terjadi gangguan jaringan.");
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDelete() {
    if (!deletingUser) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/users/${deletingUser.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menghapus akun RT/RW.", "error");
        return;
      }

      setUsers((prev) => prev.filter((u) => u.id !== deletingUser.id));
      const deletedUsername = deletingUser.username;
      setDeletingUser(null);
      showToast(
        data.message || `Akun ${deletedUsername} berhasil dihapus.`,
        "success"
      );
    } catch {
      showToast("Terjadi gangguan jaringan saat menghapus akun.", "error");
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gov-800 bg-gov-100 px-3 py-1 rounded-lg">
            <KeyRound className="w-3.5 h-3.5" />
            Manajemen Akses Wilayah
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-2">
            Daftar Akun Pengurus RT & RW
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Apabila terjadi pergantian jabatan Ketua RT/RW, admin dapat
            memperbarui nama ketua dan melakukan reset kata sandi dengan cepat.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={() => {
            setAddError("");
            setAddOpen(true);
          }}
          className="shrink-0 min-h-[42px] w-full sm:w-auto"
        >
          <UserPlus className="w-4 h-4 text-amber-400" />
          <span>Tambah Akun RT/RW Baru</span>
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3.5 px-4">Username Login</th>
                <th className="py-3.5 px-4">Wilayah</th>
                <th className="py-3.5 px-4">Nama Ketua Pengurus</th>
                <th className="py-3.5 px-4">Kontak HP</th>
                <th className="py-3.5 px-4">Status & Berkas</th>
                <th className="py-3.5 px-4 text-right">Pengaturan Jabatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {users.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 px-4 text-center text-sm text-slate-500"
                  >
                    <div className="max-w-md mx-auto space-y-2">
                      <p className="font-semibold text-slate-700">
                        Belum ada akun RT / RW yang terdaftar.
                      </p>
                      <p className="text-xs text-slate-500">
                        Klik tombol{" "}
                        <strong className="text-slate-700">
                          &quot;Tambah Akun RT/RW Baru&quot;
                        </strong>{" "}
                        di kanan atas untuk membuat username &amp; kata sandi
                        pengurus wilayah.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((acc) => (
                  <tr key={acc.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-gov-900">
                      {acc.username}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{acc.wilayah}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {acc.namaKetua}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {acc.noHp ? (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {acc.noHp}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            acc.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {acc.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                        <span className="text-xs text-slate-500">
                          • {acc.proposalCount} Berkas
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(acc)}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Ganti Pengurus / Reset Password</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingUser(acc)}
                          title={`Hapus akun ${acc.username}`}
                          className="inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah Akun RT/RW */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Akun Wilayah RT / RW"
        subtitle="Buat akun login baru untuk Ketua RT atau RW"
        icon={<UserPlus className="w-5 h-5 text-amber-400" />}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {addError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {addError}
            </div>
          )}

          <Input
            id="add-username"
            label="Username Login (Contoh: RT.05) *"
            placeholder="RT.05"
            value={addUsername}
            onChange={(e) => setAddUsername(e.target.value.toUpperCase())}
            className="uppercase font-mono"
            required
          />

          <Input
            id="add-wilayah"
            label="Keterangan Wilayah *"
            placeholder="RT 05 / RW 02"
            value={addWilayah}
            onChange={(e) => setAddWilayah(e.target.value)}
            required
          />

          <Input
            id="add-ketua"
            label="Nama Ketua Pengurus *"
            placeholder="Bpk. Suryadi"
            value={addNamaKetua}
            onChange={(e) => setAddNamaKetua(e.target.value)}
            required
          />

          <Input
            id="add-nohp"
            label="Nomor HP / WhatsApp (Opsional)"
            placeholder="0812xxxxxxxx"
            value={addNoHp}
            onChange={(e) => setAddNoHp(e.target.value)}
          />

          <Input
            id="add-password"
            label="Kata Sandi Awal *"
            placeholder="Minimal 5 karakter..."
            value={addPassword}
            onChange={(e) => setAddPassword(e.target.value)}
            className="font-mono"
            required
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" loading={addSaving}>
              Buat Akun
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Pengurus & Reset Password */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title="Update Pengurus & Reset Password"
        subtitle={
          editingUser
            ? `${editingUser.username} • ${editingUser.wilayah}`
            : undefined
        }
        icon={<KeyRound className="w-5 h-5 text-amber-400" />}
        maxWidthClass="max-w-md"
      >
        {editingUser && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
              Gunakan fitur ini apabila <strong>Ketua RT/RW berganti jabatan</strong>{" "}
              agar akses akun wilayah tetap aman dan kata sandi lama tidak lagi
              berlaku.
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {editError}
              </div>
            )}

            <Input
              id="edit-username"
              label="Username Wilayah"
              value={editingUser.username}
              disabled
              className="font-mono font-bold"
            />

            <Input
              id="edit-wilayah"
              label="Keterangan Wilayah *"
              value={editWilayah}
              onChange={(e) => setEditWilayah(e.target.value)}
              required
            />

            <Input
              id="edit-ketua"
              label="Nama Ketua Pengurus Baru *"
              value={editNamaKetua}
              onChange={(e) => setEditNamaKetua(e.target.value)}
              required
            />

            <Input
              id="edit-nohp"
              label="Nomor HP / WhatsApp"
              placeholder="0812xxxxxxxx"
              value={editNoHp}
              onChange={(e) => setEditNoHp(e.target.value)}
            />

            <Input
              id="edit-password"
              label="Password Baru (Kosongkan jika tidak diganti)"
              placeholder="Isi minimal 5 karakter untuk reset..."
              value={editNewPassword}
              onChange={(e) => setEditNewPassword(e.target.value)}
              className="font-mono"
            />

            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={editIsActive}
                onChange={(e) => setEditIsActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>Akun Wilayah Aktif (Dapat Login ke Portal)</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingUser(null)}
              >
                Batal
              </Button>
              <Button type="submit" variant="emerald" loading={editSaving}>
                Simpan Perubahan
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Konfirmasi Hapus Akun */}
      <Modal
        open={Boolean(deletingUser)}
        onClose={() => !deleteLoading && setDeletingUser(null)}
        title="Hapus Akun RT / RW"
        subtitle={
          deletingUser
            ? `${deletingUser.username} • ${deletingUser.wilayah}`
            : undefined
        }
        icon={<Trash2 className="w-5 h-5 text-rose-400" />}
        maxWidthClass="max-w-md"
      >
        {deletingUser && (
          <div className="space-y-4 text-sm">
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed space-y-2">
              <p>
                Apakah Anda yakin ingin menghapus akun{" "}
                <strong>{deletingUser.username}</strong> ({deletingUser.namaKetua}
                )? Akun ini tidak akan dapat login lagi ke sistem.
              </p>
              {deletingUser.proposalCount > 0 ? (
                <p className="font-bold">
                  Perhatian: Sebanyak {deletingUser.proposalCount} berkas usulan
                  dan foto dokumentasi di Cloudinary milik akun ini akan ikut
                  terhapus permanen. Jika hanya terjadi pergantian pengurus,
                  lebih aman gunakan &quot;Ganti Pengurus / Reset Password&quot;
                  atau nonaktifkan akun.
                </p>
              ) : (
                <p className="text-rose-700">
                  Akun ini belum memiliki berkas usulan, sehingga penghapusan
                  tidak memengaruhi arsip usulan.
                </p>
              )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeletingUser(null)}
                disabled={deleteLoading}
                className="min-h-[42px] w-full sm:w-auto"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="danger"
                loading={deleteLoading}
                onClick={handleDelete}
                className="min-h-[42px] w-full sm:w-auto"
              >
                Ya, Hapus Akun
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

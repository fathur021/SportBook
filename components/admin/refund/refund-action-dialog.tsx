"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type RefundActionDialogProps = {
  open: boolean; // Menentukan dialog sedang terbuka atau tidak
  onOpenChange: (open: boolean) => void; // Dipanggil saat dialog dibuka atau ditutup
  title: string; // Judul konfirmasi
  description: string; // Penjelasan aksi yang akan dijalankan
  confirmText?: string; // Teks tombol konfirmasi
  loading?: boolean; // Menandakan proses sedang berjalan
  initialNote?: string | null; // Catatan lama yang bisa diperbarui
  onConfirm: (adminNote: string) => void; // Kirim catatan bersama keputusan
};

// Dialog konfirmasi sekaligus tempat mengisi catatan admin.
// Dipakai untuk approve, reject, dan tandai refund manual selesai.
export function RefundActionDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Lanjutkan",
  loading = false,
  initialNote = "",
  onConfirm,
}: RefundActionDialogProps) {
  // Catatan dikendalikan lewat state, seperti pola form edit di admin.
  const [adminNote, setAdminNote] = useState(initialNote ?? "");

  // Isi ulang dari catatan terbaru setiap kali dialog dibuka.
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Isi ulang catatan dari data terbaru saat dialog dibuka.
    setAdminNote(initialNote ?? "");
  }, [open, initialNote]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="refund-admin-note">Catatan admin</Label>
          <Textarea
            id="refund-admin-note"
            value={adminNote}
            onChange={(event) => setAdminNote(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Tulis catatan untuk keputusan ini, boleh dikosongkan"
          />
          <p className="text-xs text-muted-foreground">
            Kosongkan jika tidak perlu catatan.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={() => onConfirm(adminNote)} disabled={loading}>
            {loading ? "Memproses..." : confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

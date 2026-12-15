"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ConfirmDialogProps = {
  open: boolean; // Menentukan dialog sedang terbuka atau tidak
  onOpenChange: (open: boolean) => void; // Dipanggil saat dialog dibuka/tutup
  title: string; // Judul konfirmasi
  description: string; // Penjelasan singkat
  confirmText?: string; // Teks tombol konfirmasi
  loading?: boolean; // Menandakan proses sedang berjalan
  confirmVariant?: "default" | "destructive"; // Gaya tombol konfirmasi
  onConfirm: () => void; // Aksi yang dijalankan saat user menekan tombol konfirmasi
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Hapus",
  loading = false,
  confirmVariant = "destructive",
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <DialogFooter>
          {/* Tombol batal: hanya menutup dialog */}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>

          {/* Tombol konfirmasi: menjalankan aksi yang dipilih */}
          <Button variant={confirmVariant} onClick={onConfirm} disabled={loading}>
            {loading ? "Memproses..." : confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

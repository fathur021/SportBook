"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";

type EquipmentItem = {
  id: string;
  name: string;
  category: string | null;
  price: number;
  stock: number;
  isActive: boolean;
};

export function EquipmentRowActions({ item }: { item: EquipmentItem }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [openDelete, setOpenDelete] = useState(false); // Atur buka/tutup popup konfirmasi hapus
  const [active, setActive] = useState(item.isActive);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    const form = event.currentTarget;
    const formData = new FormData(form);

    const data = {
      name: String(formData.get("name") ?? "").trim(),
      category: String(formData.get("category") ?? "").trim() || null,
      price: Number(formData.get("price")),
      stock: Number(formData.get("stock")),
    };
    try {
      const res = await fetch(`/api/admin/equipments/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        toast.error(error.error || "Gagal memperbarui equipment");
        return;
      }
      toast.success("Equipment berhasil diperbarui");
      form.reset();
      setOpen(false);
      router.refresh();
    } catch (error) {
      console.error("Gagal memperbarui equipment: ", error);
      toast.error("Terjadi kesalahan saat memperbarui equipment");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggle() {
    const newStatus = !active;
    setActive(newStatus);

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/equipments/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive: newStatus }),
      });

      if (!res.ok) {
        const error = await res.json();
        toast.error(error.error || "Gagal mengubah status equipment");
        setActive(!newStatus);
        return;
      }
      toast.success(newStatus ? "Equipment diaktifkan" : "Equipment dinonaktifkan");
      router.refresh();
    } catch (err) {
      console.error("Gagal mengubah status equipment:", err);
      toast.error("Terjadi kesalahan saat mengubah status equipment");
      setActive(!newStatus);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/equipments/${item.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json();
        toast.error(error.error || "Gagal menghapus equipment");
        return;
      }
      setOpenDelete(false);
      toast.success("Equipment berhasil dihapus");
      router.refresh();
    } catch (error) {
      console.error("Gagal menghapus equipment : ", error);
      toast.error("Terjadi kesalahan saat menghapus equipment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-1">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger className="group/button inline-flex shrink-0 items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 gap-1.5 hover:bg-secondary/50 px-2.5 py-1.5">
          <Pencil data-icon="inline-start" size={14} />
          Edit
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Equipment</DialogTitle>
            <DialogDescription>
              Perbarui detail peralatan yang tersedia.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="">
            <div className="space-y-1.5">
              <Label htmlFor="edit-equipment-name">Nama peralatan *</Label>
              <Input
                id="edit-equipment-name"
                name="name"
                placeholder="Rental Racket (Wilson Pro)"
                defaultValue={item.name}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-equipment-category">Kategori</Label>
              <Input
                id="edit-equipment-category"
                name="category"
                placeholder="Racket, Ball, Net, dll"
                defaultValue={item.category ?? ""}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-equipment-price">Harga sewa (Rp) *</Label>
                <Input
                  id="edit-equipment-price"
                  name="price"
                  type="number"
                  min={10000}
                  step={1}
                  placeholder="70000"
                  defaultValue={item.price}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-equipment-stock">Stok *</Label>
                <Input
                  id="edit-equipment-stock"
                  name="stock"
                  type="number"
                  min={0}
                  step={1}
                  placeholder="10"
                  defaultValue={item.stock}
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <DialogClose className="group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-input bg-background hover:bg-accent hover:text-accent-foreground text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 gap-1.5 px-4 py-2">
                Batal
              </DialogClose>
              <Button
                type="submit"
                disabled={loading}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {loading ? "Menyimpan..." : "Perbarui Equipment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Switch
        checked={active}
        onCheckedChange={handleToggle}
        size="sm"
        disabled={loading}
      />

      {/* Tombol ini hanya membuka popup konfirmasi */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpenDelete(true)}
        disabled={loading}
        className="text-destructive hover:text-destructive hover:bg-destructive/10"
      >
        <Trash2 data-icon="inline-start" size={14} />
        Hapus
      </Button>

      <ConfirmDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Hapus equipment?"
        description={`Yakin ingin menghapus "${item.name}"? Tindakan ini tidak bisa dibatalkan.`}
        confirmText="Hapus"
        loading={loading}
        onConfirm={handleDelete}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import { VenueFormDialog } from "@/components/admin/venues/venue-form-dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/common/api-error-message";
import {
  useDeleteVenueMutation,
  useToggleVenueMutation,
} from "@/lib/redux/admin-api";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";

type VenueItem = {
  id: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  phone?: string | null;
  email?: string | null;
  coverImage?: string | null;
  description?: string | null;
  facilities?: string[];
  isActive?: boolean;
  isPopular?: boolean;
  popularityRank?: number | null;
};

type VenueRowActionsProps = {
  item: VenueItem;
};

export function VenueRowActions({ item }: VenueRowActionsProps) {
  const [active, setActive] = useState(item.isActive);
  const [openDelete, setOpenDelete] = useState(false); // Atur buka/tutup popup konfirmasi hapus
  const [toggleVenue, { isLoading: isLoadingToggle }] =
    useToggleVenueMutation();
  const [deleteVenue, { isLoading: isLoadingDelete }] =
    useDeleteVenueMutation();

  async function handleToggle() {
    const newStatus = !active;
    setActive(newStatus);

    try {
      await toggleVenue({
        slug: item.slug,
        isActive: newStatus,
      }).unwrap();
      toast.success(newStatus ? "Venue diaktifkan" : "Venue dinonaktifkan");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Gagal mengubah status venue"));
      setActive(!newStatus);
    }
  }

  async function handleDelete() {
    try {
      await deleteVenue(item.slug).unwrap();
      setOpenDelete(false);
      toast.success("Venue berhasil dihapus");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Gagal menghapus venue"));
    }
  }

  return (
    <div className="flex items-center gap-1">
      <VenueFormDialog
        mode="edit"
        venue={item}
        trigger={
          <button
            type="button"
            className="group/button inline-flex shrink-0 items-center justify-center rounded-md px-2.5 py-1.5 text-sm font-medium ring-offset-background transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 gap-1.5"
          >
            <Pencil data-icon="inline-start" size={14} />
            Edit
          </button>
        }
      />

      <Switch
        checked={active}
        onCheckedChange={handleToggle}
        size="sm"
        disabled={isLoadingToggle}
      />

      {/* Tombol ini hanya membuka popup konfirmasi */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpenDelete(true)}
        disabled={isLoadingDelete}
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 data-icon="inline-start" size={14} />
        Hapus
      </Button>

      <ConfirmDialog
        open={openDelete}
        onOpenChange={setOpenDelete}
        title="Hapus venue?"
        description={`Yakin ingin menghapus "${item.name}"? Tindakan ini tidak bisa dibatalkan dan data terkait juga akan ikut terhapus.`}
        confirmText="Hapus"
        loading={isLoadingDelete}
        onConfirm={handleDelete}
      />
    </div>
  );
}

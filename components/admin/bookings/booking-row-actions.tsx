"use client";

import toast from "react-hot-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AdminBooking } from "@/lib/redux/admin-api";
import { useUpdateBookingStatusMutation } from "@/lib/redux/admin-api";
import { getApiErrorMessage } from "@/lib/common/api-error-message";

export function BookingRowActions({ booking }: { booking: AdminBooking }) {
  const [updateStatus] = useUpdateBookingStatusMutation();

  // Fungsi saat user pilih status baru dari dropdown
  async function handleStatusChange(newStatus: string | null) {
    if (!newStatus) return;
    try {
      await updateStatus({
        bookingId: booking.id,
        status: newStatus,
      }).unwrap();
      toast.success("Status booking berhasil diperbarui");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Gagal mengubah status booking"));
    }
  }

  return (
    <Select value={booking.status} onValueChange={handleStatusChange}>
      <SelectTrigger className="w-36 text-xs h-8">
        <SelectValue placeholder="Ubah status" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="PENDING">Menunggu</SelectItem>
        <SelectItem value="CONFIRMED">Dikonfirmasi</SelectItem>
        <SelectItem value="COMPLETED">Selesai</SelectItem>
        <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
      </SelectContent>
    </Select>
  );
}

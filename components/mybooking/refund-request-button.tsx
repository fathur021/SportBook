"use client";

// Menyimpan input alasan dan status pengiriman.
import { useState } from "react";

// Tombol yang dipakai di kartu booking pengguna.
import { Button } from "@/components/ui/button";

// Mengirim permintaan refund untuk satu booking.
export function RefundRequestButton({
  bookingId,
  refundStatus,
}: {
  bookingId: string;
  refundStatus: string | null;
}) {
  // Simpan alasan yang ditulis pengguna.
  const [reason, setReason] = useState("");

  // Simpan pesan respons dari server.
  const [message, setMessage] = useState("");

  // Simpan status proses pengiriman.
  const [loading, setLoading] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(refundStatus);

  // Hanya tampilkan form jika belum ada permintaan aktif atau refund selesai.
  const lockedStatuses = [
    "REQUESTED",
    "PROCESSING",
    "MANUAL_REQUIRED",
    "REFUNDED",
  ];

  // Kirim permintaan ke API.
  async function submitRequest() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/bookings/${bookingId}/refund-requests`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason }),
        },
      );

      const result = await response.json();
      setMessage(result.data?.status ?? result.error ?? "Permintaan dikirim");
      if (response.ok && result.data?.status) {
        setCurrentStatus(result.data.status);
      } else if (result.status) {
        setCurrentStatus(result.status);
      }
    } catch {
      setMessage("Koneksi gagal. Coba lagi beberapa saat.");
    } finally {
      setLoading(false);
    }
  }

  // Jangan tampilkan tombol jika refund tidak relevan atau sudah aktif.
  if (currentStatus && lockedStatuses.includes(currentStatus)) {
    return (
      <p className="text-xs text-slate-600">
        Status refund: {currentStatus}
      </p>
    );
  }

  // Tampilkan input alasan dan tombol permintaan.
  return (
    <div className="w-full space-y-2">
      <textarea
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={500}
        placeholder="Jelaskan alasan pengajuan refund"
        className="w-full rounded-md border p-2 text-sm"
      />

      <Button
        type="button"
        variant="outline"
        disabled={loading || reason.trim().length < 5}
        onClick={() => void submitRequest()}
      >
        {loading ? "Mengirim..." : "Ajukan Refund"}
      </Button>

      {message ? <p role="status" className="text-xs">{message}</p> : null}
    </div>
  );
}

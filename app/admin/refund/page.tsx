"use client";

// Menyimpan data daftar refund dan status aksi.
import { useEffect, useState } from "react";

// Format rupiah sesuai tampilan SportBook.
import { formatRupiah } from "@/lib/common/format-rupiah";

// Bentuk data yang dikembalikan API admin.
type RefundRow = {
  id: string;
  reason: string;
  amount: number;
  status: string;
  adminNote: string | null;
  requestedAt: string;
  booking: {
    orderCode: string;
    playDate: string;
    startTime: string;
    endTime: string;
    court: { name: string; venue: { name: string } };
  };
  payment: { method: string | null; status: string };
  user: { name: string; email: string };
};

// Halaman admin untuk melihat dan menangani permintaan refund.
export default function AdminRefundsPage() {
  // Simpan daftar request refund.
  const [rows, setRows] = useState<RefundRow[]>([]);

  // Simpan pesan error atau sukses.
  const [message, setMessage] = useState("");

  // Muat daftar permintaan saat halaman dibuka.
  async function loadRefunds() {
    const response = await fetch("/api/admin/refund-requests");
    const result = await response.json();

    if (response.ok) {
      setRows(result.data);
    } else {
      setMessage(result.error ?? "Gagal memuat daftar refund");
    }
  }

  // Panggil fungsi pemuatan satu kali setelah halaman tampil.
  useEffect(() => {
    let cancelled = false;

    void fetch("/api/admin/refund-requests")
      .then(async (response) => ({
        ok: response.ok,
        result: await response.json(),
      }))
      .then(({ ok, result }) => {
        if (cancelled) return;
        if (ok) {
          setRows(result.data);
        } else {
          setMessage(result.error ?? "Gagal memuat daftar refund");
        }
      })
      .catch(() => {
        if (!cancelled) setMessage("Gagal memuat daftar refund");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Kirim keputusan admin ke API.
  async function decide(
    id: string,
    action: "approve" | "reject" | "mark-refunded",
  ) {
    if (
      action === "approve" &&
      !window.confirm("Setujui dan kirim permintaan refund penuh ke Midtrans?")
    ) {
      return;
    }

    if (
      action === "mark-refunded" &&
      !window.confirm("Pastikan refund manual sudah benar-benar dikirim ke pengguna.")
    ) {
      return;
    }

    const adminNote = window.prompt("Catatan admin (boleh dikosongkan)") ?? "";

    const response = await fetch(`/api/admin/refund-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, adminNote }),
    });

    const result = await response.json();
    setMessage(result.message ?? result.error ?? "Status diperbarui");
    await loadRefunds();
  }

  // Tampilkan daftar permintaan untuk ditinjau.
  return (
    <main className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-emerald-700">Operasional</p>
        <h1 className="text-2xl font-bold">Permintaan Refund</h1>
        <p className="mt-1 text-sm text-slate-500">
          Refund yang disetujui dikirim ke Midtrans dan menunggu konfirmasi.
        </p>
      </header>

      {message ? (
        <p role="status" className="rounded-md bg-slate-100 p-3 text-sm">
          {message}
        </p>
      ) : null}

      <div className="space-y-4">
        {rows.map((row) => (
          <article key={row.id} className="rounded-xl border bg-white p-4">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-mono text-sm font-semibold">
                  {row.booking.orderCode}
                </p>
                <p className="text-sm">
                  {row.user.name} · {row.user.email}
                </p>
                <p className="text-sm text-slate-600">
                  {row.booking.court.venue.name} — {row.booking.court.name}
                </p>
              </div>

              <div className="text-right">
                <p className="font-semibold">{formatRupiah(row.amount)}</p>
                <p className="text-sm">Status: {row.status}</p>
                <p className="text-xs text-slate-500">
                  Metode: {row.payment.method ?? "-"}
                </p>
              </div>
            </div>

            <p className="mt-3 whitespace-pre-wrap text-sm">{row.reason}</p>

            {row.adminNote ? (
              <p className="mt-2 text-sm text-slate-600">
                Catatan: {row.adminNote}
              </p>
            ) : null}

            {row.status === "REQUESTED" ? (
              <div className="mt-4 flex gap-2">
                <button
                  className="rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white"
                  onClick={() => void decide(row.id, "approve")}
                >
                  Setujui
                </button>
                <button
                  className="rounded-md border px-3 py-2 text-sm font-medium"
                  onClick={() => void decide(row.id, "reject")}
                >
                  Tolak
                </button>
              </div>
            ) : null}

            {row.status === "MANUAL_REQUIRED" ? (
              <div className="mt-4">
                <button
                  className="rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white"
                  onClick={() => void decide(row.id, "mark-refunded")}
                >
                  Tandai Refund Manual Selesai
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </main>
  );
}

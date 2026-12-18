"use client";

// Menyimpan data daftar refund dan status aksi.
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

// Format rupiah sesuai tampilan SportBook.
import { formatRupiah } from "@/lib/common/format-rupiah";
import { RefundActionDialog } from "@/components/admin/refund/refund-action-dialog";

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

type PendingAction = {
  id: string;
  action: "approve" | "reject" | "mark-refunded";
  title: string;
  description: string;
  confirmText: string;
  note: string; // Catatan lama yang ditampilkan di dialog
};

// Halaman admin untuk melihat dan menangani permintaan refund.
export default function AdminRefundsPage() {
  // Simpan daftar request refund.
  const [rows, setRows] = useState<RefundRow[]>([]);

  // Simpan pesan error atau sukses.
  const [message, setMessage] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [loadingAction, setLoadingAction] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Muat daftar permintaan saat halaman dibuka.
  async function loadRefunds() {
    const response = await fetch("/api/admin/refund-requests");
    const result = await response.json();

    if (response.ok) {
      setRows(result.data);
    } else {
      const msg = result.error ?? "Gagal memuat daftar refund";
      setMessage(msg);
      toast.error(msg);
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
          const msg = result.error ?? "Gagal memuat daftar refund";
          setMessage(msg);
          toast.error(msg);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMessage("Gagal memuat daftar refund");
          toast.error("Gagal memuat daftar refund");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Kirim keputusan admin ke API.
  async function decide(
    id: string,
    action: "approve" | "reject" | "mark-refunded",
    adminNote: string,
  ) {
    setLoadingAction(true);
    try {
      const response = await fetch(`/api/admin/refund-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, adminNote }),
      });

      const result = await response.json();
      const msg = result.message ?? result.error ?? "Status diperbarui";
      setMessage(msg);
      if (response.ok) {
        toast.success(msg);
      } else {
        toast.error(msg);
      }
      await loadRefunds();
    } catch {
      toast.error("Gagal memproses permintaan refund");
    } finally {
      setLoadingAction(false);
      setPendingAction(null);
    }
  }

  // Simpan catatan admin tanpa mengubah status refund.
  async function saveNote(id: string) {
    setSavingNote(true);
    try {
      const response = await fetch(`/api/admin/refund-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update-note", adminNote: noteDraft }),
      });

      const result = await response.json();
      if (!response.ok) {
        toast.error(result.error ?? "Gagal menyimpan catatan");
        return;
      }

      toast.success("Catatan admin diperbarui");
      setEditingNoteId(null);
      await loadRefunds();
    } catch {
      toast.error("Gagal menyimpan catatan");
    } finally {
      setSavingNote(false);
    }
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
                  {row.booking.court.venue.name} - {row.booking.court.name}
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

            {editingNoteId === row.id ? (
              <div className="mt-2 space-y-2">
                <textarea
                  value={noteDraft}
                  onChange={(event) => setNoteDraft(event.target.value)}
                  maxLength={500}
                  rows={3}
                  className="w-full rounded-md border p-2 text-sm"
                  placeholder="Tulis catatan admin"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="rounded-md bg-emerald-700 px-3 py-1.5 text-sm text-white disabled:opacity-50"
                    disabled={savingNote}
                    onClick={() => void saveNote(row.id)}
                  >
                    {savingNote ? "Menyimpan..." : "Simpan"}
                  </button>
                  <button
                    type="button"
                    className="rounded-md border px-3 py-1.5 text-sm"
                    onClick={() => setEditingNoteId(null)}
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : row.adminNote ? (
              <div className="mt-2 flex items-start gap-2">
                <p className="flex-1 text-sm text-slate-600">
                  Catatan: {row.adminNote}
                </p>
                <button
                  type="button"
                  className="text-sm font-medium text-emerald-700"
                  onClick={() => {
                    setNoteDraft(row.adminNote ?? "");
                    setEditingNoteId(row.id);
                  }}
                >
                  Edit Catatan
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="mt-2 text-sm font-medium text-emerald-700"
                onClick={() => {
                  setNoteDraft("");
                  setEditingNoteId(row.id);
                }}
              >
                Tambah Catatan
              </button>
            )}

            {row.status === "REQUESTED" ? (
              <div className="mt-4 flex gap-2">
                <button
                  className="rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white"
                  onClick={() =>
                    setPendingAction({
                      id: row.id,
                      action: "approve",
                      title: "Setujui refund?",
                      description:
                        "Permintaan refund penuh akan dikirim ke Midtrans. Lanjutkan?",
                      confirmText: "Setujui",
                      note: row.adminNote ?? "",
                    })
                  }
                >
                  Setujui
                </button>
                <button
                  className="rounded-md border px-3 py-2 text-sm font-medium"
                  onClick={() =>
                    setPendingAction({
                      id: row.id,
                      action: "reject",
                      title: "Tolak refund?",
                      description:
                        "Permintaan refund akan ditolak. Catatan admin boleh diisi jika perlu.",
                      confirmText: "Tolak",
                      note: row.adminNote ?? "",
                    })
                  }
                >
                  Tolak
                </button>
              </div>
            ) : null}

            {row.status === "MANUAL_REQUIRED" ? (
              <div className="mt-4">
                <button
                  className="rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white"
                  onClick={() =>
                    setPendingAction({
                      id: row.id,
                      action: "mark-refunded",
                      title: "Tandai refund manual selesai?",
                      description:
                        "Pastikan refund manual sudah benar-benar dikirim ke pengguna sebelum melanjutkan.",
                      confirmText: "Tandai selesai",
                      note: row.adminNote ?? "",
                    })
                  }
                >
                  Tandai Refund Manual Selesai
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>

      <RefundActionDialog
        open={!!pendingAction}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        title={pendingAction?.title ?? ""}
        description={pendingAction?.description ?? ""}
        confirmText={pendingAction?.confirmText ?? "Lanjutkan"}
        initialNote={pendingAction?.note ?? ""}
        loading={loadingAction}
        onConfirm={(adminNote) => {
          if (!pendingAction) return;
          void decide(pendingAction.id, pendingAction.action, adminNote);
        }}
      />
    </main>
  );
}

//Mengirim permintaan refund penuh ke Midtrans dari server
export async function requestMidtransRefund(input: {
  orderCode: string;
  refundKey: string;
  amount: number;
  reason: string;
}) {
  //Server key hanya boleh baca di server
  const serverKey = process.env.MIDTRANS_SERVER_KEY;

  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY belum diatur");
  }
  // Proyek saat ini membuat transaksi di sandbox Midtrans.
  const baseUrl = "https://api.sandbox.midtrans.com";

  //bentuk kredensial Basic Auth sesuai format Midtrans
  const authorization = Buffer.from(`${serverKey}:`).toString("base64");

  // Ambil status terbaru sebelum meminta refund.
  const statusResponse = await fetch(
    `${baseUrl}/v2/${encodeURIComponent(input.orderCode)}/status`,
    {
      method: "GET",
      headers: { Authorization: `Basic ${authorization}` },
      cache: "no-store",
    },
  );

  //Baca response status transaksi dari Midtrans
  const transaction = (await statusResponse.json()) as {
    transaction_status?: string;
    payment_type?: string;
    status_message?: string;
  };
  // Kembalikan pesan yang bisa ditampilkan admin jika cek status gagal.
  if (!statusResponse.ok) {
    throw new Error(
      transaction.status_message ?? "Gagal memeriksa status transaksi Midtrans",
    );
  }
  // Refund hanya dikirim jika transaksi sudah settlement.
  if (transaction.transaction_status !== "settlement") {
    return {
      eligible: false as const,
      message: `Transaksi Midtrans berstatus ${transaction.transaction_status ?? "tidak diketahui"}`,
    };
  }
  // Daftar metode yang didokumentasikan Midtrans untuk Refund API.
  const supportedMethods = new Set([
    "credit_card",
    "gopay",
    "shopeepay",
    "dana",
    "ovo",
    "qris",
    "kredivo",
    "akulaku",
  ]);
  //Normalisasi jenis pembayaran agar pengecekan tidak sensitif kapital
  const paymentType = transaction.payment_type?.toLocaleLowerCase() ?? "";
  if (!supportedMethods.has(paymentType)) {
    return {
      eligible: false as const,
      message: `Metode ${paymentType || "tidak diketahui"} perlu diproses manual`,
    };
  }

  // Kirim permintaan refund penuh menggunakan order ID pembayaran.
  const refundRespon = await fetch(
    `${baseUrl}/v2/${encodeURIComponent(input.orderCode)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${authorization}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        refund_key: input.refundKey,
        amount: input.amount,
        reason: input.reason,
      }),
      cache: "no-store",
    },
  );
  // Baca hasil permintaan refund.
  const refundResult = (await refundRespon.json()) as {
    status_code?: string;
    status_message?: string;
    transaction_status?: string;
  };
  // Gagal mengirim permintaan berarti admin perlu melihat pesan Midtrans.
  if (!refundRespon.ok) {
    throw new Error(refundResult.status_message ?? "Midtrans menolak refund");
  }
  // "eligible: true" berarti permintaan diterima, belum berarti uang sudah kembali.
  return {
    eligible: true as const,
    message:
      refundResult.status_message ?? "Permintaan refund diterima Midtrans",
  };
}

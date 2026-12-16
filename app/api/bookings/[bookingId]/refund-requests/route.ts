//memvalidasi alasan refund dari pengguna
import { z } from "zod";

//Memeriksa sesi pengguna yang sedang login
import { requireUser } from "@/modules/auth/auth.guard";
import {
  createRefundRequestService,
  RefundBookingAccessDeniedError,
  RefundBookingNotFoundError,
  RefundPaymentNotPaidError,
  RefundBookingAlreadyStartedError
} from "@/modules/refunds/refund.service";

// Menangani pengajuan refund pengguna.
export async function POST(
  request: Request,
  context: { params: Promise<{ bookingId: string }> },
): Promise<Response> {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }
  // Ambil ID booking dari URL.
  const { bookingId } = await context.params;
  // Baca dan validasi JSON request.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body harus berupa JSON" }, { status: 400 });
  }
  // Batasi alasan supaya tidak kosong atau terlalu panjang.
  const parsed = z
    .object({
      reason: z.string().trim().min(5).max(500),
    })
    .safeParse(body);

  // Tolak data alasan yang tidak valid.
  if (!parsed.success) {
    return Response.json(
      { error: "Alasan refund harus 5 sampai 500 karakter" },
      { status: 400 },
    );
  }
  // Serahkan aturan refund dan perubahan database ke service.
  let result: Awaited<ReturnType<typeof createRefundRequestService>>;
  try {
    result = await createRefundRequestService({
      bookingId,
      userId: auth.user.id,
      reason: parsed.data.reason,
    });
  } catch (error) {
    if (error instanceof RefundBookingNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof RefundBookingAccessDeniedError) {
      return Response.json({ error: error.message }, { status: 403 });
    }
    if (error instanceof RefundPaymentNotPaidError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof RefundBookingAlreadyStartedError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  // Beri tahu pengguna jika sudah ada permintaan aktif.
  if (!result.created) {
    return Response.json(
      {
        error: "Sudah ada permintaan refund untuk booking ini",
        status: result.refundRequest.status,
      },
      { status: 409 },
    );
  }

  // Kembalikan data permintaan baru ke halaman pengguna.
  return Response.json({ data: result.refundRequest }, { status: 201 });
}

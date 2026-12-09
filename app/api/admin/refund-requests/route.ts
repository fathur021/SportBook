// Mengakses data database.
import { prisma } from "@/lib/common/prisma";

// Memastikan request hanya berasal dari admin.
import { requireAdmin } from "@/modules/auth/auth.guard";

// Mengambil daftar permintaan refund untuk halaman admin.
export async function GET(request: Request): Promise<Response> {
  // Validasi sesi dan peran admin.
  const auth = await requireAdmin(request);

  // Hentikan request jika pengguna bukan admin.
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  // Ambil data refund terbaru beserta booking dan pemiliknya.
  const refundRequests = await prisma.refundRequest.findMany({
    orderBy: { requestedAt: "desc" },
    include: {
      booking: {
        select: {
          orderCode: true,
          status: true,
          playDate: true,
          startTime: true,
          endTime: true,
          court: {
            select: {
              name: true,
              venue: { select: { name: true } },
            },
          },
        },
      },
      payment: {
        select: { orderCode: true, amount: true, method: true, status: true },
      },
      user: { select: { name: true, email: true } },
    },
  });

  // Kirim daftar refund ke halaman admin.
  return Response.json({ data: refundRequests });
}
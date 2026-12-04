import { requireAdmin, requireUser } from "../auth/auth.guard";

import { createReviewSchema } from "./review.schema";
import {
  // [BARU] Ambil service dan error.
  createReviewService,
  getReviewStatusService,
  listAdminReviewsService,
  listVenueReviewsService,
  ReviewAccessDeniedError,
  ReviewAlreadyExistsError,
  ReviewBookingNotFoundError,
  ReviewNotEligibleError,
  ReviewVenueNotFoundError,
} from "./review.service";

export async function createReviewController(
  request: Request,
  bookingId: string,
): Promise<Response> {
  try {
    const authorization = await requireUser(request);
    if (!authorization.ok) {
      return Response.json(
        { error: authorization.error },
        { status: authorization.status },
      );
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      console.error("Gagal parsing JSON body review", error);
      return Response.json(
        { error: "Body harus berupa JSON yang valid" },
        { status: 400 },
      );
    }
    //validasi input review
    const parseResult = createReviewSchema.safeParse(body);
    if (!parseResult.success) {
      return Response.json(
        {
          error: "Data review tidak valid",
          details: parseResult.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }
    //simpan review
    const review = await createReviewService(
      authorization.user.id,
      bookingId,
      parseResult.data,
    );
    return Response.json({ data: review }, { status: 201 });
  } catch (error) {
    if (error instanceof ReviewBookingNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ReviewAccessDeniedError) {
      return Response.json({ error: error.message }, { status: 403 });
    }
    if (error instanceof ReviewNotEligibleError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ReviewAlreadyExistsError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    console.error("Gagal membuat review:", error);
    return Response.json({ error: "Gagal membuat review" }, { status: 500 });
  }
}
export async function getReviewStatusController(
  request: Request,
  bookingId: string,
): Promise<Response> {
  try {
    const authorization = await requireUser(request);
    if (!authorization.ok) {
      return Response.json(
        { error: authorization.error },
        { status: authorization.status },
      );
    }
    //ambil status review
    const result = await getReviewStatusService(
      authorization.user.id,
      bookingId,
    );
    return Response.json({ data: result });
  } catch (error) {
    if (error instanceof ReviewBookingNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ReviewAccessDeniedError) {
      return Response.json({ error: error.message }, { status: 403 });
    }
    console.error("Gagal mengambil status review:", error);
    return Response.json(
      { error: "Gagal mengambil status review" },
      { status: 500 },
    );
  }
}

// mengubah query limit menjadi angka aman
function parseLimit(value: string | null) {
  //ubah teks ke angka
  const number = Number(value);
  if (!Number.isFinite(number) || number < 1) return 20;
  //maksimal 50
  return Math.min(Math.floor(number), 50);
}
export async function listVenueReviewsController(
  slug: string,
  searchParams: URLSearchParams,
): Promise<Response> {
  try {
    const result = await listVenueReviewsService(
      slug,
      parseLimit(searchParams.get("limit")), //batas jumlah review
    );
    return Response.json({ data: result });
  } catch (error) {
    if (error instanceof ReviewVenueNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    console.error("Gagal mengambil review venue:", error);
    return Response.json(
      { error: "Gagal mengambil review venue" },
      { status: 500 },
    );
  }
}

// Daftar semua review untuk halaman admin.
export async function listAdminReviewsController(
  request: Request,
): Promise<Response> {
  try {
    const authorization = await requireAdmin(request);
    if (!authorization.ok) {
      return Response.json(
        { error: authorization.error },
        { status: authorization.status },
      );
    }

    const result = await listAdminReviewsService();
    return Response.json({ data: result });
  } catch (error) {
    console.error("Gagal mengambil daftar review admin:", error);
    return Response.json(
      { error: "Gagal mengambil daftar review admin" },
      { status: 500 },
    );
  }
}

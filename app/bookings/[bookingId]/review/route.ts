import {
  createReviewController,
  getReviewStatusController,
} from "@/modules/reviews/review.controller";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ bookingId: string }> },
): Promise<Response> {
  const { bookingId } = await params;
  return getReviewStatusController(request, bookingId);
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ bookingId: string }> },
): Promise<Response> {
  const { bookingId } = await params;
  return createReviewController(request, bookingId);
}

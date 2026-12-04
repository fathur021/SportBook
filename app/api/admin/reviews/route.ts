import { listAdminReviewsController } from "@/modules/reviews/review.controller";

export async function GET(request: Request) {
  return listAdminReviewsController(request);
}

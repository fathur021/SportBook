import { listVenueReviewsController } from "@/modules/reviews/review.controller";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  const searchParams = new URL(request.url).searchParams;

  return listVenueReviewsController(slug, searchParams);
}

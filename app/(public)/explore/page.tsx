import { Suspense } from "react";

import { CourtFilter } from "@/components/courts/court-filters";
import { CourtsHeader } from "@/components/courts/courts-header";
import { ExploreSearch } from "@/components/courts/explore-search";
import { Container } from "@/components/layout/container";
import { VenueListings } from "@/components/venues/venue-listings";
import { VenuePagination } from "@/components/venues/venue-pagination";

import { filterVenues, sortVenues } from "@/lib/venue/filter-venues";
import { paginate, parsePage } from "@/lib/common/pagination";
import {
  formatNextAvailableLabel,
  getVenuesAvailability,
} from "@/lib/venue/venue-availability";

import { listPublicVenues } from "@/modules/venues/venue.service";
import { toVenueListing } from "@/lib/venue/venue-listings";

export const dynamic = "force-dynamic";

const PER_PAGE = 6;

const page = async function Page(props: PageProps<"/explore">) {
  const sp = await props.searchParams;

  const venuesFromDb = await listPublicVenues();
  const availability = await getVenuesAvailability(venuesFromDb, sp);

  const listings = venuesFromDb.map((venue) => {
    const listing = toVenueListing(venue);
    const info = availability.get(venue.slug);

    if (info) {
      listing.hasAvailability = info.hasAvailability;
      listing.nextAvailable = formatNextAvailableLabel(info.dateKey, info.nextTime);
    }

    return listing;
  });

  const filtered = filterVenues(listings, sp);
  const sorted = sortVenues(
    filtered,
    typeof sp.sort === "string" ? sp.sort : undefined,
  );

  const { items, total, totalPages, currentPage, hasPrev, hasNext } = paginate(
    sorted,
    parsePage(sp.page),
    PER_PAGE,
  );

  return (
    <div>
      <Suspense>
        <CourtsHeader />
      </Suspense>
      <Container className="py-6">
        <div className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
          <Suspense>
            <CourtFilter resultCount={total} />
          </Suspense>

          <div>
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Suspense>
                <ExploreSearch />
              </Suspense>

              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{total}</span>{" "}
                venues match your filters
              </p>
            </div>

            <VenueListings venues={items} />

            <VenuePagination
              currentPage={currentPage}
              totalPages={totalPages}
              hasPrev={hasPrev}
              hasNext={hasNext}
              searchParams={sp}
            />
          </div>
        </div>
      </Container>
    </div>
  );
};

export default page;

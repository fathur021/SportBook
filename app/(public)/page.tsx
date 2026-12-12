import { Hero } from "@/components/home/hero"
import { OwnerCta } from "@/components/home/owner-cta"
import { SportCategories } from "@/components/home/sport-categories"
import { PopularVenues } from "@/components/venues/popular-venues"
import { TrendingSlots } from "@/components/courts/trending-slots"

import { trendingSlots } from "@/lib/booking/slot"
import { sportCategories } from "@/lib/venue/sports"
import { listPopularVenues } from "@/modules/venues/venue.service"
import { toPopularVenues } from "@/lib/venue/popular-venues"

// Venue berasal dari database, jadi ambil datanya saat request, bukan saat image dibangun.
export const dynamic = "force-dynamic"

const page = async () => {
  const venuesFromDb = await listPopularVenues()
  const popular = venuesFromDb.map(toPopularVenues)
  return (
    <div>
        <Hero/>
        <SportCategories categories={sportCategories}/>
        <PopularVenues venues={popular}/>
        <TrendingSlots courts={trendingSlots}/>
        <OwnerCta/>
    </div>
  )
}

export default page

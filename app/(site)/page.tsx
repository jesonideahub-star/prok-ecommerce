import { RoseHome } from "@/components/home/rose-home";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex-1 bg-[#FFF3F4]">
      <RoseHome />
      <section
        aria-labelledby="about-prokrate-heading"
        className="border-t border-[#f3dfd1] bg-white px-5 py-10 sm:px-8 sm:py-14"
      >
        <div className="mx-auto max-w-[1080px]">
          <h2
            id="about-prokrate-heading"
            className="font-serif text-2xl font-bold text-[#9f1820] sm:text-3xl"
          >
            Prokrate International Trading Corporation
          </h2>
          <p className="mt-3 max-w-[80ch] text-sm leading-7 text-[#51453e] sm:text-base">
            Based in Davao City, Prokrate supplies coffee equipment and beverage
            products for cafés, restaurants, hotels, offices, and home brewers
            across the Philippines. Explore espresso machines, grinders,
            specialty coffee, beverage flavours, barista training, and machine
            service.
          </p>
          <nav
            aria-label="Explore Prokrate"
            className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-[#a8101c]"
          >
            <Link href="/brands" className="hover:underline">
              Coffee equipment brands
            </Link>
            <Link href="/espresso-machines" className="hover:underline">
              Espresso machines
            </Link>
            <Link href="/training" className="hover:underline">
              Barista training
            </Link>
            <Link href="/services" className="hover:underline">
              Machine services
            </Link>
          </nav>
        </div>
      </section>
    </main>
  );
}

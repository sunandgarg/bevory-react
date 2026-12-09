import { ArrowUpRight } from "lucide-react";

const picks = [
  { brand: "boAt", category: "Earbuds", url: "https://www.amazon.in/dp/B0FC2YFSN4" },
  { brand: "Fire-Boltt", category: "Smartwatches", url: "https://www.amazon.in/dp/B0BF563HB4" },
  { brand: "Apple", category: "Audio", url: "https://www.amazon.in/dp/B0DGJLL7V1" },
];

export default function TechDealsBanner() {
  return (
    <aside aria-label="Advertisement: Tech deals on Amazon" className="mx-auto my-3 max-w-[1002px] px-4">
      <div className="overflow-hidden rounded-lg bg-[#fff7f3] sm:grid sm:min-h-[90px] sm:grid-cols-[minmax(0,37fr)_minmax(0,63fr)]">
        <div className="flex flex-wrap items-baseline gap-x-2 bg-[#b4122d] px-3 py-2.5 text-white sm:flex-col sm:justify-center sm:gap-y-1 sm:px-4 lg:px-5">
          <span className="text-base font-bold uppercase leading-tight sm:order-2 sm:text-xl lg:text-[30px]">Big Tech Deals</span>
          <span className="text-[10px] font-bold uppercase text-[#ffe3dc] sm:order-1 sm:text-xs">on Amazon</span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[#e7cfc8] py-1 sm:py-3">
          {picks.map(({ brand, category, url }) => (
            <a
              key={brand}
              href={url}
              target="_blank"
              rel="sponsored noopener noreferrer"
              aria-label={`${brand} ${category} on Amazon (opens in a new tab)`}
              className="group flex min-w-0 flex-col justify-center px-2 py-1 text-[#211a21] hover:bg-[#fae9e3] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#b4122d] sm:px-3 lg:px-5"
            >
              <span className="text-[10px] font-bold leading-tight text-[#a0122b] sm:uppercase lg:text-[11px]">{category}</span>
              <span className="mt-1 flex items-center justify-between gap-1 text-sm font-bold leading-tight group-hover:underline sm:text-base lg:text-2xl">
                {brand}<ArrowUpRight aria-hidden="true" className="hidden h-4 w-4 shrink-0 text-[#b4122d] md:block" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </aside>
  );
}

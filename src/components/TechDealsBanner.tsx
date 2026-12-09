import { ArrowUpRight } from "lucide-react";

export default function TechDealsBanner() {
  return (
    <aside aria-label="Advertisement: earbuds on Amazon" className="mx-auto my-3 max-w-[1002px] px-4">
      <a
        href="https://link.amazon/B06u3vLvH"
        target="_blank"
        rel="sponsored noopener noreferrer"
        aria-label="Explore boAt earbuds on Amazon (opens in a new tab)"
        className="group flex min-h-[90px] flex-col overflow-hidden rounded-lg bg-[#140b0e] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b4122d] sm:flex-row"
      >
        <img
          src="/tech-picks-earbuds.webp"
          alt="Illustration of wireless earbuds with the words Earbuds on Amazon"
          width="2176"
          height="724"
          loading="lazy"
          className="h-auto w-full object-contain sm:w-[420px] sm:shrink-0"
        />
        <span className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-2 text-sm font-semibold group-hover:underline sm:text-lg">
          Explore boAt earbuds on Amazon
          <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[#ff3650]" />
        </span>
      </a>
    </aside>
  );
}

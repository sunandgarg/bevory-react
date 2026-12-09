import { ArrowUpRight } from "lucide-react";

export default function ScapiaCardBanner() {
  return (
    <aside aria-label="Advertisement: Scapia Federal Credit Card" className="max-w-[970px]">
      <a
        href="https://bitli.in/zJA4gA3"
        target="_blank"
        rel="sponsored noopener noreferrer"
        aria-label="Explore the Scapia Federal Credit Card (opens in a new tab)"
        className="group flex flex-col overflow-hidden rounded-lg bg-[#fff3e7] text-[#211a21] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b4122d] sm:flex-row"
      >
        <img
          src="/scapia-federal-card-promo.webp"
          alt="Scapia Federal Credit Card promotional artwork"
          width="2172"
          height="724"
          loading="lazy"
          className="h-auto w-full object-contain sm:w-[420px] sm:shrink-0"
        />
        <span className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-2 text-sm font-semibold group-hover:underline sm:text-lg">
          Explore the Scapia Federal Credit Card
          <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[#c33813]" />
        </span>
      </a>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        Advertisement. Approval and application time vary. Zero forex markup applies to the Visa card. Review the{" "}
        <a href="https://www.federal.bank.in/scapia" target="_blank" rel="noopener noreferrer" className="underline">bank's current terms</a> before applying.
      </p>
    </aside>
  );
}

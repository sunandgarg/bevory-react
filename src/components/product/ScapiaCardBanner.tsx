import TrackedAdLink from "@/components/TrackedAdLink";

export default function ScapiaCardBanner() {
  return (
    <aside aria-label="Advertisement: Scapia Federal Credit Card" className="max-w-[970px]">
      <TrackedAdLink
        banner="scapia"
        href="https://bitli.in/zJA4gA3"
        label="Explore the Scapia Federal Credit Card (opens in a new tab)"
        className="block overflow-hidden rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b4122d]"
      >
        <img
          src="/scapia-federal-card-artwork.webp"
          alt="Scapia Federal Credit Card promotional artwork"
          width="2172"
          height="724"
          loading="lazy"
          className="block h-auto w-full"
        />
      </TrackedAdLink>
    </aside>
  );
}

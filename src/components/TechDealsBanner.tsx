import TrackedAdLink from "@/components/TrackedAdLink";

export default function TechDealsBanner() {
  return (
    <aside aria-label="Advertisement: earbuds on Amazon" className="mx-auto my-3 max-w-[1002px] px-4">
      <TrackedAdLink
        banner="amazon"
        href="https://link.amazon/B05V31c9e"
        label="Explore earbuds on Amazon (opens in a new tab)"
        className="block overflow-hidden rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b4122d]"
      >
        <img
          src="/amazon-deals-99-banner.webp"
          alt="BevOry concept artwork for up to 99% off electronics at Amazon; offer unverified"
          width="2172"
          height="724"
          loading="lazy"
          className="block h-auto w-full"
        />
      </TrackedAdLink>
    </aside>
  );
}

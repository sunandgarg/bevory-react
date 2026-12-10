import { useEffect, useRef, type ReactNode } from "react";

type Banner = "amazon" | "scapia";

const sendEvent = (banner: Banner, event: "impression" | "click") => {
  const body = JSON.stringify({ banner, event });
  const blob = new Blob([body], { type: "application/json" });
  if (navigator.sendBeacon?.("/api/ad-events", blob)) return;
  void fetch("/api/ad-events", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
};

export default function TrackedAdLink({ banner, href, label, className, children }: {
  banner: Banner;
  href: string;
  label: string;
  className: string;
  children: ReactNode;
}) {
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!link.current || !window.IntersectionObserver) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = false;
    let visibleRect: DOMRectReadOnly | null = null;
    const countWhenVisible = () => {
      const image = link.current?.querySelector("img");
      const rect = visibleRect;
      const shown = rect && document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      if (visible && document.visibilityState === "visible" && link.current?.contains(shown) && image?.complete && image.naturalWidth > 0) {
        sendEvent(banner, "impression");
        observer.disconnect();
      } else if (visible) {
        timer = setTimeout(countWhenVisible, 1000);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        visible = true;
        visibleRect = entry.intersectionRect;
        timer ??= setTimeout(countWhenVisible, 1000);
      } else if (timer) {
        visible = false;
        clearTimeout(timer);
        timer = undefined;
      }
    }, { threshold: 0.5 });
    observer.observe(link.current);
    return () => { observer.disconnect(); if (timer) clearTimeout(timer); };
  }, [banner]);

  return <a ref={link} href={href} target="_blank" rel="sponsored noopener noreferrer" aria-label={label} className={className} onClick={() => sendEvent(banner, "click")}>{children}</a>;
}

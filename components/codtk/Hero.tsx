import Image from "next/image";
import { Btn } from "@/components/codtk/primitives";
import { DiveStage } from "@/components/codtk/DiveStage";
import { HeroVideo } from "@/components/codtk/HeroVideo";
import { RubberHeading } from "@/components/codtk/RubberHeading";
import { BOOKING_URL } from "@/lib/contact";

// Home hero (founder, 2026-11-26). Scrolling fades the copy and dives into the heading's blue full
// stop until it fills the screen, then opens on the CodTK logo above a lit horizon. All motion is
// transform and opacity driven by --p from DiveStage. Since 2026-11-27 the hero is dark, over a looping
// network video tinted toward the logo blue (HeroVideo).
export function Hero() {
  return (
    <DiveStage labelledBy="hero-t" tail={1}>
      <HeroVideo />
      <div className="ctk-dive__tint" aria-hidden="true" />
      <div className="ctk-dive__shade" aria-hidden="true" />

      <div className="ctk-wrap ctk-dive__hero" data-theme="dark">
        <RubberHeading id="hero-t" text="Software that pays for itself" />
        <div className="ctk-dive__foot">
          <div>
            <p className="ctk-lead">
              Websites, apps and business systems that win customers and cut costs. Bring us an idea and we&apos;ll
              turn it into a working first version, or improve the systems you already run.
            </p>
            <p className="ctk-avail">Fixed price, weekly demos, and you own everything we build.</p>
          </div>
          <div className="ctk-actions">
            <Btn href={BOOKING_URL} external>
              Book a free 30-min call
            </Btn>
            <Btn href="/contact" variant="secondary">
              Get a fixed quote
            </Btn>
          </div>
        </div>
      </div>

      <div className="ctk-dive__fill" aria-hidden="true" />
      <div className="ctk-dive__scene" data-theme="dark" aria-hidden="true">
        <div className="ctk-dive__logo">
          <Image src="/brand/lockup.png" alt="" aria-hidden="true" width={720} height={486} sizes="(min-width: 768px) 520px, 70vw" />
          <Image className="ctk-dive__mirror" src="/brand/lockup.png" alt="" aria-hidden="true" width={720} height={486} sizes="(min-width: 768px) 520px, 70vw" />
          <i className="ctk-dive__horizon" />
        </div>
      </div>
    </DiveStage>
  );
}

import { useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Mail } from "lucide-react";
import { prefersReducedMotion } from "../utils/motion";

gsap.registerPlugin(ScrollTrigger);

/**
 * EmailDigest — Weekly digest interest section.
 * Honest signaling only: there is no subscription endpoint, so the form is
 * disabled and never claims a subscription. (INV-14)
 */
export default function EmailDigest() {
  const sectionRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    const el = cardRef.current;
    if (prefersReducedMotion() || !el) return undefined;
    gsap.set(el, { opacity: 0, y: 20 });
    const tween = gsap.to(el, {
      opacity: 1, y: 0, duration: 0.6, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none none" },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(el, { clearProps: "opacity,transform" });
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="email-digest"
      className="bg-paper"
      style={{ paddingTop: "4rem", paddingBottom: "6rem" }}
      aria-label="Weekly email digest — coming soon"
    >
      <div className="container-bp">
        <div ref={cardRef} className="email-digest-card">
          <div className="flex flex-col md:flex-row items-start gap-8 md:gap-12">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-signal rounded-xl flex items-center justify-center">
                  <Mail size={18} className="text-white" aria-hidden="true" />
                </div>
                <span className="font-data text-[10px] text-signal uppercase tracking-[0.2em] font-bold">
                  Weekly Digest — Coming Soon
                </span>
              </div>
              <h3 className="font-heading text-2xl md:text-3xl font-bold tracking-tight mb-3">
                A weekly digest is planned.
              </h3>
              <p className="font-drama text-lg text-signal mb-2">
                Not open for signups yet.
              </p>
              <p className="font-data text-xs text-midgray leading-relaxed max-w-md">
                BookPulse does not currently have a subscription endpoint, so this form is
                disabled. Nothing is collected and no address is stored. The digest will
                only ask for an email once delivery exists.
              </p>
            </div>

            <form
              className="w-full md:w-auto flex-shrink-0"
              aria-describedby="email-digest-note"
              onSubmit={(e) => e.preventDefault()}
            >
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="email"
                  placeholder="your@email.com"
                  className="email-digest-input font-data"
                  aria-label="Email address (signups not yet open)"
                  id="email-digest-input"
                  autoComplete="email"
                  inputMode="email"
                  disabled
                />
                <button
                  type="submit"
                  className="email-digest-btn font-heading"
                  id="email-digest-submit"
                  disabled
                  aria-disabled="true"
                >
                  Not yet available
                </button>
              </div>
              <p id="email-digest-note" className="font-data text-xs text-midgray mt-3 max-w-sm leading-relaxed">
                Signups are not open yet. This control is disabled on purpose — BookPulse
                will not claim you subscribed until a real delivery path exists.
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

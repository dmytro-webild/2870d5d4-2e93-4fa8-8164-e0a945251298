import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import HorizontalScrollSection from "@/components/animation/HorizontalScrollSection";
import BlurReveal from "@/components/kit/BlurReveal";
import IndentTitle from "@/components/kit/IndentTitle";
import { useImageReady, useKitMotion } from "@/components/kit/kitMotion";
import { MotionMedia } from "@/components/kit/Media";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type Work = { title: string; meta?: string; imageSrc: string; imageAlt?: string; href?: string };

type GalleryGlassRailProps = {
  tag?: string;
  title?: string;
  description?: string;
  caption?: ReactNode;
  items?: Work[];
  variant?: "rail" | "showcase";
  ariaLabel?: string;
  className?: string;
};

const px = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&w=1000`;

const GlassItem = ({ reduce, className, children }: { reduce: boolean; className: string; children: ReactNode }) => {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const ready = useImageReady(ref, inView);
  return (
    <motion.article ref={ref} initial={reduce ? "show" : "hide"} animate={reduce || (inView && ready) ? "show" : "hide"} className={className}>
      {children}
    </motion.article>
  );
};

const GlassShowcase = ({
  items,
  reduce,
  kit,
}: {
  items: Work[];
  reduce: boolean;
  kit: ReturnType<typeof useKitMotion>;
}) => {
  const showcaseRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 768px)").matches : true,
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const { scrollYProgress } = useScroll({
    target: showcaseRef,
    offset: ["start end", "end start"],
  });
  const sideY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [26, -18]);
  const centerY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-12, -46]);
  const useParallax = !reduce && isDesktop;

  return (
    <div
      ref={showcaseRef}
      className="mt-[clamp(2.5rem,5vw,4.5rem)] flex snap-x snap-mandatory gap-5 overflow-x-auto pt-3 pb-6 md:grid md:grid-cols-3 md:items-start md:gap-[clamp(1.25rem,3vw,2.75rem)] md:overflow-visible md:pb-0 md:pt-8"
    >
      {items.map((item, index) => {
        const isCenter = index === 1;
        return (
          <motion.div
            key={item.imageSrc}
            style={useParallax ? { y: isCenter ? centerY : sideY } : undefined}
            className={cn(
              "w-[76vw] max-w-[20.5rem] shrink-0 snap-center md:w-full md:max-w-none",
              isCenter && "md:z-10",
            )}
          >
            <motion.figure
              initial={reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: isDesktop ? 36 : 0 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: kit.slow, ease: kit.ease, delay: index * 0.1 }}
              className="group relative flex w-full flex-col gap-4"
            >
              <div className="relative mx-auto w-full max-w-[21rem] md:max-w-[22rem]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-3 rounded-[2.2rem] opacity-0 blur-2xl transition-opacity duration-700 ease-[var(--ease-out)] group-hover:opacity-45"
                  style={{
                    background: "radial-gradient(65% 60% at 50% 50%, color-mix(in srgb, var(--glow-mid) 65%, transparent) 0%, transparent 72%)",
                  }}
                />
                <div
                  className={cn(
                    "kit-card relative overflow-hidden rounded-[clamp(1.35rem,2.2vw,1.9rem)] p-[clamp(0.4rem,0.7vw,0.6rem)] transition-transform duration-500 ease-[var(--ease-out)] group-hover:-translate-y-1.5",
                    isCenter && "border-[color-mix(in_srgb,var(--accent)_35%,var(--foreground)_14%)]",
                  )}
                >
                  <div className="relative aspect-[852/1846] w-full overflow-hidden rounded-[clamp(0.95rem,1.6vw,1.35rem)] bg-deep">
                    <MotionMedia
                      src={item.imageSrc}
                      alt={item.imageAlt ?? item.title}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 size-full object-cover object-top transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.02]"
                    />
                  </div>
                </div>
              </div>
              {(item.meta || item.title) && (
                <figcaption className="mx-auto flex w-full max-w-[21rem] items-baseline justify-between gap-4 border-t border-border pt-3.5 md:max-w-[22rem]">
                  <p className="min-w-0 text-[length:var(--text-small)] leading-[1.35] text-foreground [overflow-wrap:anywhere]">
                    {item.title}
                  </p>
                  {item.meta && (
                    <p className="shrink-0 whitespace-nowrap text-[length:var(--text-label)] tabular-nums text-muted-foreground">
                      {item.meta}
                    </p>
                  )}
                </figcaption>
              )}
            </motion.figure>
          </motion.div>
        );
      })}
    </div>
  );
};

const GalleryGlassRail = ({
  tag = "Collection",
  title = "Recent work",
  description = "Pieces from the last two seasons, each cast in a run of fifty or fewer.",
  caption,
  items = [
    { title: "Stoneware vase", meta: "Object, 2026", imageSrc: px(4207892) },
    { title: "Two vessels", meta: "Edition, 2026", imageSrc: px(6767787) },
    { title: "Amber set", meta: "Commission, 2025", imageSrc: px(26348192) },
    { title: "Plinth candle", meta: "Object, 2025", imageSrc: px(12336392) },
  ],
  variant = "rail",
  ariaLabel,
  className,
}: GalleryGlassRailProps) => {
  const kit = useKitMotion();
  const reduce = useReducedMotion();

  const header = (
    <>
      <div className="grid grid-cols-1 gap-y-4 lg:grid-cols-12 lg:gap-x-[var(--gap)]">
        {tag && <p className="text-[length:var(--text-label)] text-muted-foreground lg:col-span-3 lg:pt-[0.55em]">{tag}</p>}
        <IndentTitle text={title} className="text-[length:var(--text-h1)] lg:col-span-5 lg:col-start-4" />
        {description && <p className="max-w-[24rem] text-balance text-[length:var(--text-body)] leading-[1.5] text-muted-foreground lg:col-span-3 lg:col-start-10 lg:self-end">{description}</p>}
      </div>
      <motion.div aria-hidden="true" initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: "0px 0px -6% 0px" }} transition={{ duration: kit.slow, ease: kit.ease }} className="mt-[clamp(1.5rem,3vw,3rem)] h-px origin-left bg-border" />
    </>
  );

  if (variant === "showcase") {
    return (
      <section data-scene aria-label={ariaLabel ?? title} className={cn("relative overflow-x-clip py-[var(--section-space)] text-foreground", className)}>
        <div className="mx-auto w-[var(--container)]">
          {header}
          <GlassShowcase items={items} reduce={!!reduce} kit={kit} />
          {caption && (
            <BlurReveal className="mt-[clamp(3rem,6vw,5rem)] border-t border-border pt-[clamp(1.5rem,3vw,2.25rem)] text-center">
              <p className="mx-auto max-w-[44rem] text-balance font-sans text-[length:var(--text-h3)] font-normal leading-[1.35] text-muted-foreground">
                {caption}
              </p>
            </BlurReveal>
          )}
        </div>
      </section>
    );
  }

  return (
    <section data-scene aria-label={ariaLabel ?? title} className={cn("relative overflow-x-clip pb-[var(--section-space)] text-foreground", className)}>
      <HorizontalScrollSection
        compact
        progress={false}
        header={header}
        headerClassName="w-[var(--container)] max-w-none px-0"
        trackClassName="items-start gap-[var(--gap)] px-[calc((100vw-var(--container))/2)]"
      >
        {items.map((item, index) => (
          <GlassItem
            key={index}
            reduce={!!reduce}
            className="group flex w-[72vw] shrink-0 flex-col gap-4 sm:w-[min(22rem,56vw)] lg:w-[calc((min(100vw-2*var(--gutter),var(--max-w))-3*var(--gap))/3.5)]"
          >
            <motion.div
              variants={{ hide: { clipPath: "inset(100% 0% 0% 0% round var(--radius-image))" }, show: { clipPath: "inset(0% 0% 0% 0% round var(--radius-image))" } }}
              transition={{ duration: kit.slow, ease: kit.ease, delay: (index % 4) * 0.06 }}
              className="relative aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-image)] lg:aspect-auto lg:h-[min(46svh,30rem)]"
            >
              <MotionMedia
                src={item.imageSrc}
                alt={item.imageAlt ?? item.title}
                loading="lazy"
                decoding="async"
                variants={{ hide: { scale: 1.12 }, show: { scale: 1 } }}
                transition={{ duration: kit.slow * 1.3, ease: kit.ease, delay: (index % 4) * 0.06 }}
                className="absolute inset-0 size-full object-cover"
              />
            </motion.div>
            <div className="flex flex-col gap-1.5 border-t border-border pt-4">
              <div className="flex items-baseline justify-between gap-4">
                <p aria-hidden="true" className="text-[length:var(--text-label)] tabular-nums text-muted-foreground">{String(index + 1).padStart(2, "0")}</p>
                {item.meta && <p className="shrink-0 whitespace-nowrap text-[length:var(--text-label)] text-muted-foreground">{item.meta}</p>}
              </div>
              <h3 className="min-w-0 text-balance text-[length:var(--text-h3)] leading-[1.05] [overflow-wrap:anywhere]">
                {item.href ? (
                  <a href={item.href} className="transition-opacity duration-300 hover:opacity-70">
                    {item.title}
                  </a>
                ) : (
                  item.title
                )}
              </h3>
            </div>
          </GlassItem>
        ))}
      </HorizontalScrollSection>
    </section>
  );
};

export default GalleryGlassRail;

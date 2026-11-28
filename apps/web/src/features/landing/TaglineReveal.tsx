import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const TAGLINE_LINES = [
  "Every application, every email, every stage.",
  "Held together in one calm workspace.",
];

export function TaglineReveal() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(0);

  const allWords = TAGLINE_LINES.flatMap((line, lineIdx) =>
    line.split(" ").map((word, wordIdx) => ({
      word,
      key: `${lineIdx}-${wordIdx}`,
      lineBreakAfter: wordIdx === line.split(" ").length - 1 && lineIdx === 0,
    })),
  );

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setVisibleCount(allWords.length);
      return;
    }

    const node = containerRef.current;
    if (!node) return;

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          let current = 0;
          timer = window.setInterval(() => {
            current += 1;
            setVisibleCount(current);
            if (current >= allWords.length && timer !== undefined) {
              window.clearInterval(timer);
            }
          }, 55);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [allWords.length]);

  return (
    <section
      aria-label="Core promise"
      className="mx-auto max-w-5xl px-4 py-20 sm:px-6 md:py-24"
    >
      <div ref={containerRef} className="mx-auto max-w-[680px]">
        <h2 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
          {allWords.map((item, index) => (
            <span key={item.key}>
              <span
                className={cn(
                  "inline-block transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  index < visibleCount ? "opacity-100" : "opacity-25",
                )}
              >
                {item.word}
              </span>{" "}
              {item.lineBreakAfter && <br className="hidden sm:inline" />}
            </span>
          ))}
        </h2>
      </div>
    </section>
  );
}

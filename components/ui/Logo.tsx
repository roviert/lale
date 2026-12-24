import Link from "next/link";

import { cn } from "@/lib/cn";
import { TulipMark } from "@/components/ui/Icons";

interface LogoProps {
  className?: string;
  markClassName?: string;
  wordClassName?: string;
}

export function Logo({ className, markClassName, wordClassName }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="Lale — на главную"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-2",
        className,
      )}
    >
      <TulipMark
        className={cn(
          "h-8 w-auto shrink-0 text-ink transition-transform duration-300 group-hover:-rotate-6",
          markClassName,
        )}
      />
      <span
        className={cn(
          "font-display text-[1.35rem] font-semibold leading-none tracking-[-0.05em] text-ink",
          wordClassName,
        )}
      >
        lale<span className="text-accent">.</span>
      </span>
    </Link>
  );
}

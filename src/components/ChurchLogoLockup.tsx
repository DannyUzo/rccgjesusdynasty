import { cn } from "@/lib/utils";

type LockupProps = {
  variant?: "navbar" | "full" | "projector";
  className?: string;
};

export function ChurchLogoLockup({
  variant = "navbar",
  className,
}: LockupProps) {
  if (variant === "navbar") {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <img
          src="/logos/rccg-logo.png"
          alt="RCCG Logo"
          className="h-9 w-9 object-contain rounded-full bg-white p-0.5 shadow-xs transition-transform duration-300 group-hover:scale-105"
        />
        <img
          src="/logos/yay-logo.png"
          alt="Jesus Dynasty Crest"
          className="h-9 w-9 object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
        />
        <img
          src="/logos/dynasty-logo.png"
          alt="Jesus Dynasty Crest"
          className="h-9 w-9 object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  if (variant === "projector") {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-4 px-5 py-2.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm",
          className
        )}
      >
        <img
          src="/logos/rccg-logo.png"
          alt="RCCG Logo"
          className="h-12 w-12 object-contain rounded-full bg-white p-0.5"
        />
        <img
          src="/logos/dynasty-logo.png"
          alt="Jesus Dynasty Crest"
          className="h-14 w-14 object-contain"
        />
        <img
          src="/logos/yay-logo.png"
          alt="RCCG Young Adults & Youths"
          className="h-12 w-auto object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-3.5 px-4 py-2 rounded-2xl bg-white/95 border border-slate-200/80 shadow-xs",
        className
      )}
    >
      <img
        src="/logos/rccg-logo.png"
        alt="RCCG Logo"
        className="h-9 w-9 object-contain"
      />
      <span className="h-6 w-px bg-slate-200" />
      <img
        src="/logos/dynasty-logo.png"
        alt="Jesus Dynasty Crest"
        className="h-10 w-10 object-contain"
      />
      <span className="h-6 w-px bg-slate-200" />
      <img
        src="/logos/yay-logo.png"
        alt="RCCG Young Adults & Youths"
        className="h-9 w-auto object-contain"
      />
    </div>
  );
}


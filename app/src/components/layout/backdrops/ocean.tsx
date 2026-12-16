import { cn } from "@/lib/utils";
import { DRIFT } from "./shared";

/** Çan, dantelli kollar ve ince dokunaçlardan oluşan denizanası (elle çizilmiş SVG) */
function Jellyfish({ id, tone, className }: { id: string; tone: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 340" fill="none" className={className} style={{ color: tone }}>
      <defs>
        <radialGradient id={`${id}-bell`} cx="50%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="45%" stopColor="currentColor" stopOpacity="0.5" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.12" />
        </radialGradient>
        <linearGradient id={`${id}-arm`} x1="0" y1="100" x2="0" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.75" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${id}-arm)`} strokeLinecap="round">
        <g strokeWidth="1.2">
          <path d="M32 112c-14 50 14 80-4 130s4 60-8 88" />
          <path d="M54 116c-8 60 12 90 0 140s-6 50-2 70" />
          <path d="M146 116c10 56-10 92 2 138s2 48 0 72" />
          <path d="M168 112c16 48-10 84 6 128s-2 62 8 86" />
        </g>
        <g strokeWidth="9" strokeOpacity="0.5">
          <path d="M82 112c-16 34 12 52-4 88s4 44-6 66" />
          <path d="M102 114c12 36-12 58 2 96s-6 50 0 74" />
          <path d="M122 112c16 30-8 56 6 86s-2 44 6 62" />
        </g>
      </g>
      <path
        d="M14 108C10 46 52 10 100 10s90 36 86 98c-10 10-20 2-29 8s-18 6-28 0-19 6-29 6-19-12-29-6-19 6-28 0-19 2-29-8Z"
        fill={`url(#${id}-bell)`}
        stroke="currentColor"
        strokeOpacity="0.55"
      />
      <g stroke="#fff" strokeOpacity="0.22">
        <path d="M100 14v102M74 18C52 46 46 80 44 114M126 18c22 28 28 62 30 96" />
      </g>
      <g fill="#fff" fillOpacity="0.55">
        <circle cx="66" cy="46" r="2.4" />
        <circle cx="88" cy="32" r="2" />
        <circle cx="116" cy="38" r="2.6" />
        <circle cx="140" cy="58" r="2.2" />
        <circle cx="54" cy="76" r="2" />
        <circle cx="84" cy="66" r="2.8" />
        <circle cx="112" cy="78" r="2.2" />
        <circle cx="150" cy="88" r="2" />
      </g>
    </svg>
  );
}

export function Ocean() {
  return (
    <>
      <Jellyfish id="jelly-a" tone="#8fd0ff" className={cn(DRIFT, "top-[6%] right-[5%] w-40 md:w-64")} />
      <Jellyfish id="jelly-b" tone="#f0bccb" className={cn(DRIFT, "bottom-[-4%] left-[6%] w-36 [animation-delay:-4s] md:w-56")} />
      <Jellyfish id="jelly-c" tone="#7fb8f0" className={cn(DRIFT, "right-[24%] bottom-[2%] hidden w-24 opacity-60 [animation-delay:-7s] lg:block")} />
    </>
  );
}

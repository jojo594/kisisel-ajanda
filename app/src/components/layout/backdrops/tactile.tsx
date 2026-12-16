import { cn } from "@/lib/utils";
import { DRIFT } from "./shared";

const RAISED = "rounded-full shadow-[inset_0_2px_3px_rgb(255_255_255/0.35),18px_26px_40px_-8px_rgb(0_0_0/0.75)]";

/** Çapraz ışık hüzmesi, kabarık düğmeler ve parlayan halka */
export function Tactile() {
  return (
    <>
      <div className="absolute -top-1/4 -left-1/4 h-[150%] w-1/2 rotate-[28deg] bg-linear-to-r from-transparent via-white/15 to-transparent blur-3xl" />
      <div className={cn(DRIFT, RAISED, "top-[14%] left-[8%] h-16 w-44 bg-[#e6eaf2]")} />
      <div className={cn(DRIFT, RAISED, "top-[30%] left-[14%] h-14 w-36 bg-linear-to-b from-[#5b86ff] to-[#2c5cf0] [animation-delay:-3s]")} />
      <div className={cn(DRIFT, "top-[12%] right-[10%] [animation-delay:-5s]")}>
        <svg viewBox="0 0 200 200" fill="none" className="w-40 drop-shadow-[0_0_22px_rgb(79_227_236/0.8)] md:w-56">
          <circle cx="100" cy="100" r="84" stroke="#4fe3ec" strokeWidth="9" />
          <circle cx="100" cy="100" r="62" stroke="#4fe3ec" strokeWidth="9" strokeLinecap="round" strokeDasharray="230 400" transform="rotate(-80 100 100)" />
        </svg>
      </div>
      <div className={cn(DRIFT, RAISED, "right-[20%] bottom-[14%] size-24 bg-linear-to-b from-[#8c97a8] to-[#5c6778] [animation-delay:-6s]")} />
      <div className={cn(DRIFT, RAISED, "bottom-[16%] left-[9%] flex h-20 w-40 items-center justify-end bg-linear-to-r from-[#2c5cf0] to-[#4fb8f5] p-2 [animation-delay:-2s]")}>
        <div className="size-16 rounded-full bg-[#eef1f7] shadow-[0_4px_12px_rgb(0_0_0/0.5)]" />
      </div>
    </>
  );
}

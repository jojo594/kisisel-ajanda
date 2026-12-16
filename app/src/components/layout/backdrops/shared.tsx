/** Yavaşça süzülen dekor öğeleri (globals.css → theme-drift) */
export const DRIFT = "absolute animate-[theme-drift_9s_ease-in-out_infinite_alternate]";

/** Ekranı kaplayan 1440×900 sahne; taşan kısım kırpılır */
export function Scene({ children, align = "xMidYMax" }: { children: React.ReactNode; align?: "xMidYMax" | "xMidYMid" }) {
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio={`${align} slice`} fill="none" className="absolute inset-0 size-full">
      {children}
    </svg>
  );
}

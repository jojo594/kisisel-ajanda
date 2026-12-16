import { cn } from "@/lib/utils";
import type { ThemeId } from "@/lib/themes";
import { Fuji, Sakura } from "./backdrops/blossom";
import { Clinic } from "./backdrops/clinic";
import { Coffee } from "./backdrops/coffee";
import { Cosmic } from "./backdrops/cosmic";
import { Crimson, Cyber } from "./backdrops/hud";
import { Moon } from "./backdrops/moon";
import { Nature } from "./backdrops/nature";
import { Ocean } from "./backdrops/ocean";
import { Tactile } from "./backdrops/tactile";

const SCENES: Record<ThemeId, () => React.ReactNode> = {
  ocean: Ocean,
  coffee: Coffee,
  nature: Nature,
  cyber: Cyber,
  crimson: Crimson,
  cosmic: Cosmic,
  clinic: Clinic,
  tactile: Tactile,
  moon: Moon,
  fuji: Fuji,
  sakura: Sakura,
};

/** Sayfanın arkasındaki dekor; tıklamayı engellemez, ekran okuyucu görmez. subtle: iç sayfalar için soluk hali */
export function ThemeBackdrop({ theme, subtle = false }: { theme: ThemeId; subtle?: boolean }) {
  const SceneFor = SCENES[theme];
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", subtle && "opacity-(--backdrop-opacity)")}
    >
      <SceneFor />
    </div>
  );
}

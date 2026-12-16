import {
  Archivo,
  Chakra_Petch,
  Cormorant_Garamond,
  Geist,
  Geist_Mono,
  Montserrat,
  Outfit,
  Poppins,
  Quicksand,
} from "next/font/google";

// Metin yazı tipleri (her temada)
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin", "latin-ext"] });

// Temaya özel başlık yazı tipleri (themes.css → --heading-font).
// preload: false → tarayıcı sadece seçili temanınkini indirir.
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"], preload: false });
const chakra = Chakra_Petch({ variable: "--font-chakra", subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"], preload: false });
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], preload: false });
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin", "latin-ext"], preload: false });
const quicksand = Quicksand({ variable: "--font-quicksand", subsets: ["latin", "latin-ext"], preload: false });
const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin", "latin-ext"], weight: ["600", "700"], preload: false });

export const FONT_VARIABLES = [geistSans, geistMono, montserrat, poppins, chakra, archivo, outfit, quicksand, cormorant]
  .map((f) => f.variable)
  .join(" ");

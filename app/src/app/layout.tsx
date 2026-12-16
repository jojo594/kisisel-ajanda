import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";
import { getTheme } from "@/lib/auth";
import { FONT_VARIABLES } from "@/lib/fonts";
import { themeScheme } from "@/lib/themes";
import { cn } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kişisel Ajanda",
  description: "Kendi listelerini ve alanlarını oluşturabildiğin esnek ajanda",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const theme = await getTheme();
  const scheme = themeScheme(theme);
  return (
    <html
      lang="tr"
      data-theme={theme}
      className={cn(FONT_VARIABLES, scheme === "dark" && "dark", "h-full antialiased")}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster theme={scheme} richColors position="top-right" />
      </body>
    </html>
  );
}

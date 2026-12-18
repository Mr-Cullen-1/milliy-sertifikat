import type { Metadata, Viewport } from "next";
import { Nunito, Onest } from "next/font/google";
import { Suspense } from "react";
import { I18nRoot } from "@/components/i18n/root";
import "./globals.css";

// latin-ext: o'zbek lotin harflari (oʻ, gʻ) uchun; cyrillic: rus tili uchun
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["600", "700", "800", "900"],
});

// Onest o'zgaruvchan shrift (100–900): bosh sahifa maketi oraliq og'irliklarni (545, 680, 725…) ishlatadi; qolgan sahifalar 600 da qoladi.
const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "latin-ext", "cyrillic"],
});

// Sarlavha til-neytral (brend nomi): til cookie'da, metadata statik qoladi.
export const metadata: Metadata = {
  title: "A+ Mock · Milliy sertifikat (Matematika)",
  description: "A+ Mock: Milliy sertifikat (Matematika) mock imtihoni · Mock exam · Мок-экзамен",
};

// iPhone pastki chizig'i (home indicator) ostida pastki panel qolib ketmasligi uchun: env(safe-area-inset-*) ishlaydi.
export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="uz" className={`${nunito.variable} ${onest.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {/* Til cookie'dan o'qiladi (runtime ma'lumot): butun ilova shu chegara ichida oqib keladi */}
        <Suspense fallback={null}>
          <I18nRoot>{children}</I18nRoot>
        </Suspense>
      </body>
    </html>
  );
}

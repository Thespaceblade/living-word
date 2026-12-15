import type { Metadata } from "next";
import { Source_Serif_4 } from "next/font/google";
import "./globals.css";
import JidBar from "@/components/JidBar";

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://livingword.jasonindata.com"),
  title: "Living Word · JasonInData",
  description:
    "A clean KJV Bible reader with verse-tagged public-domain commentary.",
  openGraph: {
    title: "Living Word",
    description: "A clean KJV Bible reader with verse-tagged public-domain commentary.",
    url: "/",
    siteName: "JasonInData",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Living Word" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sourceSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <JidBar project="living-word" name="Living Word" theme="light" sticky />
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Gen-X - Create Together. Not Just Scroll.",
  description: "A revolutionary social platform for creators and communities",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen relative z-0">
          {children}
        </div>
      </body>
    </html>
  );
}

import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "Quillon", description: "Your money, handled." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}

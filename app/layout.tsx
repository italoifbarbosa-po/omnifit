import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "OmniFit — BIM Inteligente para Construção Real",
  description: "Plataforma de BIM arquitetônico com motor de cálculo de custo em tempo real. Do Canteiro ao Habite-se.",
  keywords: ["BIM", "construção", "arquitetura", "custo", "Coração de Maria", "Bahia"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>{children}</body>
    </html>
  );
}

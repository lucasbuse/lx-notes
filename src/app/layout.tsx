import { type Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LX Notes",
  description: "Sistema de notas e produtividade",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

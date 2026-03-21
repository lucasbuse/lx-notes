import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/features/AuthProvider";

export const metadata: Metadata = {
  title: "LX Notes",
  description: "Sistema minimalista de notas e produtividade",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="antialiased min-h-screen bg-black text-white overflow-x-hidden">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}

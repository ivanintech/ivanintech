import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from '@/components/layout/navbar';
import Footer from '@/components/layout/footer';
import MobileTabBar from '@/components/layout/mobile-tab-bar';
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/context/AuthContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Iván In Tech - Ingeniero IA & Desarrollo Web",
    template: "%s | Iván In Tech",
  },
  description: "Sitio personal de Iván In Tech. Explorando el futuro de la IA y la tecnología.",
  metadataBase: new URL("https://ivanintech.com"),
  // Autodescubrimiento del feed: los lectores RSS y los agregadores lo
  // encuentran sin que el visitante tenga que copiar la URL.
  alternates: {
    types: {
      "application/rss+xml": "https://ivanintech.com/feed.xml",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${inter.className} antialiased flex flex-col min-h-screen`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
          <Navbar />
          <main className="flex-grow">{children}</main>
          <Footer />
          {/*
            Navegación móvil: barra inferior fija (< md). El wrapper `md:hidden`
            evita montarla en escritorio. El espaciador transparente reserva su
            altura (h-16 = 64px) para que nunca tape el final del footer.
          */}
          <div className="md:hidden">
            <div className="h-16" aria-hidden="true" />
            <MobileTabBar />
          </div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

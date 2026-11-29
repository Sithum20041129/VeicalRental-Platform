import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/server/auth/requireRole";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ToastProvider } from "@/components/ui/toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: {
    default: "RideFlow | Rent a Vehicle or Hire a Driver in Sri Lanka",
    template: "%s | RideFlow",
  },
  description:
    "Rent verified cars, SUVs, vans, and coaches across Sri Lanka — drive yourself or travel with a professional chauffeur. Instant confirmation & upfront LKR pricing.",
  openGraph: {
    type: "website",
    locale: "en_LK",
    siteName: "RideFlow",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen flex flex-col font-sans">
        <ToastProvider>
          <Navbar
            user={
              user
                ? {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                  }
                : null
            }
          />
          <main className="flex-1">{children}</main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/auth/requireRole";
import { getSiteServices } from "@/server/services/site-services";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ToastProvider } from "@/components/ui/toast";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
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
  const [user, allServices] = await Promise.all([
    getCurrentUser(),
    getSiteServices(prisma),
  ]);
  const activeServices = allServices.filter((s) => s.isActive);
  const pendingPricingCount =
    user?.role === "ADMIN"
      ? await prisma.pricingRequest.count({ where: { status: "PENDING" } })
      : 0;

  return (
    <html lang="en" className={`${dmSans.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen flex flex-col font-sans">
        <ToastProvider>
          <Navbar
            services={activeServices}
            pendingPricingCount={pendingPricingCount}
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

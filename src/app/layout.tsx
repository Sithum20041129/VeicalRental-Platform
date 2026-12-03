import type { Metadata } from "next";
import { DM_Sans, JetBrains_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { subHours } from "date-fns";
import "./globals.css";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/server/auth/requireRole";
import { isClerkEnabled } from "@/server/auth/roles";
import { getSiteServices } from "@/server/services/site-services";
import { getSettings } from "@/server/services/settings";
import {
  formatServiceTypeLabel,
  getVehicleServiceTypes,
} from "@/lib/services-catalog";
import { Navbar, type AdminNotificationItem } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ToastProvider } from "@/components/ui/toast";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
  const [user, allServices, siteSettings] = await Promise.all([
    getCurrentUser(),
    getSiteServices(prisma),
    getSettings(prisma),
  ]);
  const activeServices = allServices.filter((s) => s.isActive);
  let pendingPricingCount = 0;
  const adminNotifications: AdminNotificationItem[] = [];

  if (user?.role === "ADMIN") {
    const now = new Date();
    const [pendingPricing, overdueBookings, activeVehicles, globalPrices] =
      await Promise.all([
        prisma.pricingRequest.count({ where: { status: "PENDING" } }),
        prisma.booking.findMany({
          where: {
            status: { in: ["CONFIRMED", "IN_PROGRESS"] },
            endTime: { lt: subHours(now, 24) },
          },
          select: { bookingNumber: true },
        }),
        prisma.vehicle.findMany({
          where: {
            isListed: true,
            driverProfile: { isRemoved: false, isProfileComplete: true },
          },
          select: { vehicleType: true, offeredService: true, serviceTypes: true },
        }),
        prisma.globalPricing.findMany(),
      ]);

    pendingPricingCount = pendingPricing;

    if (pendingPricing > 0) {
      adminNotifications.push({
        id: "pending-pricing",
        message: `${pendingPricing} driver pricing request(s) waiting for review`,
        href: "/admin/pricing?tab=requests",
        actionLabel: "Review",
        tone: "warning",
      });
    }

    const priceSet = new Set(
      globalPrices.map((p) => `${p.vehicleType}:${p.serviceType}`)
    );
    const missingPriceCombos = new Set<string>();
    for (const v of activeVehicles) {
      for (const st of getVehicleServiceTypes(v)) {
        if (!priceSet.has(`${v.vehicleType}:${st}`)) {
          missingPriceCombos.add(`${v.vehicleType} (${formatServiceTypeLabel(st)})`);
        }
      }
    }
    if (missingPriceCombos.size > 0) {
      adminNotifications.push({
        id: "missing-pricing",
        message: `Missing global prices for: ${Array.from(missingPriceCombos).join(", ")}`,
        href: "/admin/pricing",
        actionLabel: "Set prices",
        tone: "danger",
      });
    }

    if (overdueBookings.length > 0) {
      adminNotifications.push({
        id: "overdue-bookings",
        message: `${overdueBookings.length} booking(s) past end time + 24h: ${overdueBookings.map((b) => b.bookingNumber).join(", ")}`,
        href: "/admin/bookings",
        actionLabel: "Review",
        tone: "warning",
      });
    }
  }

  let driverBadges = { trips: 0, pricing: 0 };
  let profilePhotoUrl: string | null = user?.photoUrl ?? null;
  if (user && (user.role === "DRIVER" || user.role === "ADMIN")) {
    const driverProfile = await prisma.driverProfile.findUnique({
      where: { userId: user.id },
      select: { id: true, photoUrl: true },
    });
    if (driverProfile) {
      profilePhotoUrl = driverProfile.photoUrl ?? profilePhotoUrl;
      const [trips, pricing] = await Promise.all([
        prisma.booking.count({
          where: {
            driverProfileId: driverProfile.id,
            status: { in: ["CONFIRMED", "IN_PROGRESS"] },
          },
        }),
        prisma.pricingRequest.count({
          where: {
            vehicle: { driverProfileId: driverProfile.id },
            status: "PENDING",
          },
        }),
      ]);
      driverBadges = { trips, pricing };
    }
  }

  const clerkEnabled = isClerkEnabled();

  const shell = (
    <html lang="en" className={`${dmSans.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen flex flex-col font-sans">
        <ToastProvider>
          <Navbar
            clerkEnabled={clerkEnabled}
            services={activeServices}
            pendingPricingCount={pendingPricingCount}
            adminNotifications={adminNotifications}
            driverBadges={driverBadges}
            user={
              user
                ? {
                  id: user.id,
                  name: user.name,
                  email: user.email,
                  role: user.role,
                  photoUrl: profilePhotoUrl,
                }
                : null
            }
          />
          <main className={`flex-1 ${user ? "pb-16 lg:pb-0" : ""}`}>{children}</main>
          <Footer
            contactEmail={siteSettings.contactEmail}
            contactPhone={siteSettings.contactPhone}
          />
        </ToastProvider>
      </body>
    </html>
  );

  if (!clerkEnabled) {
    return shell;
  }

  return (
    <ClerkProvider
      signInUrl="/login"
      signUpUrl="/register"
      signInFallbackRedirectUrl="/auth/redirect"
      signUpFallbackRedirectUrl="/auth/redirect"
    >
      {shell}
    </ClerkProvider>
  );
}

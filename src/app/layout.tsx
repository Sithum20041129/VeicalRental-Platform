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
import { getCachedGlobalPricing } from "@/server/services/pricing";
import { getOrSetCache } from "@/lib/ttl-cache";
import {
  formatServiceTypeLabel,
  getVehicleServiceTypes,
} from "@/lib/services-catalog";
import { Navbar, type AdminNotificationItem } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { SupportChatWidget } from "@/components/chat/support-chat-widget";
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
  const [adminSummary, driverBadges] = await Promise.all([
    user?.role === "ADMIN"
      ? getOrSetCache("app:admin-notifications", 30_000, async () => {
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
                select: {
                  vehicleType: true,
                  offeredService: true,
                  serviceTypes: true,
                },
              }),
              getCachedGlobalPricing(prisma),
            ]);

          const notifications: AdminNotificationItem[] = [];

          if (pendingPricing > 0) {
            notifications.push({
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
                missingPriceCombos.add(
                  `${v.vehicleType} (${formatServiceTypeLabel(st)})`
                );
              }
            }
          }
          if (missingPriceCombos.size > 0) {
            notifications.push({
              id: "missing-pricing",
              message: `Missing global prices for: ${Array.from(missingPriceCombos).join(", ")}`,
              href: "/admin/pricing",
              actionLabel: "Set prices",
              tone: "danger",
            });
          }

          if (overdueBookings.length > 0) {
            notifications.push({
              id: "overdue-bookings",
              message: `${overdueBookings.length} booking(s) past end time + 24h: ${overdueBookings.map((b) => b.bookingNumber).join(", ")}`,
              href: "/admin/bookings",
              actionLabel: "Review",
              tone: "warning",
            });
          }

          return { pendingPricingCount: pendingPricing, notifications };
        })
      : Promise.resolve({
          pendingPricingCount: 0,
          notifications: [] as AdminNotificationItem[],
        }),
    user &&
    (user.role === "DRIVER" || user.role === "ADMIN") &&
    user.driverProfile
      ? Promise.all([
          prisma.booking.count({
            where: {
              driverProfileId: user.driverProfile.id,
              status: { in: ["CONFIRMED", "IN_PROGRESS"] },
            },
          }),
          prisma.pricingRequest.count({
            where: {
              vehicle: { driverProfileId: user.driverProfile.id },
              status: "PENDING",
            },
          }),
        ]).then(([trips, pricing]) => ({ trips, pricing }))
      : Promise.resolve({ trips: 0, pricing: 0 }),
  ]);

  const pendingPricingCount = adminSummary.pendingPricingCount;
  const adminNotifications = adminSummary.notifications;
  const profilePhotoUrl: string | null =
    user?.driverProfile?.photoUrl ?? user?.photoUrl ?? null;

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
          <SupportChatWidget
            user={
              user
                ? {
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                  }
                : null
            }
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

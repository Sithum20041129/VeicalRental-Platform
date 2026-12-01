import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import {
  DriverTripsClient,
  type DriverTripRow,
} from "@/components/driver/driver-trips-client";

export const dynamic = "force-dynamic";

export default async function DriverTripsPage() {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver/trips");
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
  });

  if (!profile) {
    return <p className="text-sm text-ink-secondary">No driver profile found.</p>;
  }

  const [bookings, settings] = await Promise.all([
    prisma.booking.findMany({
      where: { driverProfileId: profile.id },
      include: {
        customer: { select: { name: true, phone: true, email: true } },
        startCity: { select: { name: true } },
        endCity: { select: { name: true } },
      },
      orderBy: { startTime: "desc" },
    }),
    getSettings(prisma),
  ]);

  const nowMs = Date.now();
  const rows: DriverTripRow[] = bookings.map((b) => ({
    id: b.id,
    bookingNumber: b.bookingNumber,
    status: b.status,
    serviceType: b.serviceType,
    paymentStatus: b.paymentStatus,
    startCityName: b.startCity.name,
    endCityName: b.endCity.name,
    customerName: b.customer.name,
    customerPhone: b.customer.phone,
    customerEmail: b.customer.email,
    customerNote: b.customerNote,
    startFormatted: formatBusinessDateTime(b.startTime, settings.timezone),
    endFormatted: formatBusinessDateTime(b.endTime, settings.timezone),
    totalFormatted: formatCurrency(b.totalPrice.toString(), b.currency),
    canStartNow:
      b.status === "CONFIRMED" &&
      (user.role === "ADMIN" || nowMs >= b.startTime.getTime() - 3_600_000),
  }));

  return <DriverTripsClient trips={rows} />;
}

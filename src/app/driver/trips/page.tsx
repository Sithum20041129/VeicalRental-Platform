import Link from "next/link";
import { Phone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function DriverTripsPage() {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver/trips");
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
  });

  if (!profile) {
    return <p className="text-slate-600">No driver profile found.</p>;
  }

  const [bookings, settings] = await Promise.all([
    prisma.booking.findMany({
      where: { driverProfileId: profile.id },
      include: {
        customer: { select: { name: true, phone: true } },
        startCity: { select: { name: true } },
        endCity: { select: { name: true } },
      },
      orderBy: { startTime: "desc" },
    }),
    getSettings(prisma),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-extrabold text-ink">My Trips</h1>

      {bookings.length === 0 ? (
        <EmptyState
          title="No trips yet"
          description="Confirmed customer bookings assigned to your vehicle will appear here."
        />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Link
              key={b.id}
              href={`/driver/trips/${b.id}`}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-xs hover:border-primary sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {b.bookingNumber}
                  </span>
                  <BookingStatusBadge status={b.status} />
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium">
                    {b.serviceType === "WITH_DRIVER" ? "With Driver" : "Self-Drive"}
                  </span>
                </div>
                <p className="font-heading text-lg font-bold text-ink">
                  {b.startCity.name} → {b.endCity.name}
                </p>
                <p className="text-sm text-slate-600">
                  Customer: <strong>{b.customer.name}</strong>
                  {b.customer.phone && (
                    <span className="ml-2 inline-flex items-center gap-1 text-primary">
                      <Phone className="h-3.5 w-3.5" /> {b.customer.phone}
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-500">
                  {formatBusinessDateTime(b.startTime, settings.timezone)} →{" "}
                  {formatBusinessDateTime(b.endTime, settings.timezone)}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-heading text-lg font-extrabold text-cta">
                  {formatCurrency(b.totalPrice.toString(), b.currency)}
                </p>
                <p className="text-xs text-slate-500">{b.paymentStatus}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

import { NextRequest, NextResponse } from "next/server";
import { subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireRole, AuthError } from "@/server/auth/requireRole";
import { getAnalytics } from "@/server/services/analytics";

function csvCell(val: unknown): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: NextRequest) {
  try {
    await requireRole("ADMIN");
    const type = request.nextUrl.searchParams.get("type") ?? "bookings";
    const daysParam = Number(request.nextUrl.searchParams.get("days") ?? "30");
    const to = new Date();
    const from = subDays(to, Number.isFinite(daysParam) && daysParam > 0 ? daysParam : 30);

    if (type === "analytics") {
      const summary = await getAnalytics(prisma, { from, to });
      const header = [
        "Driver",
        "Vehicle",
        "Removed",
        "Completed Trips",
        "Upcoming Trips",
        "Cancelled",
        "Revenue",
        "Commission",
        "Driver Earnings",
      ];
      const rows = summary.driverPerformance.map((d) =>
        [
          d.driverName,
          d.vehicleLabel,
          d.isRemoved ? "Yes" : "No",
          d.completed,
          d.upcoming,
          d.cancelled,
          d.revenue.toFixed(2),
          d.commission.toFixed(2),
          d.driverEarnings.toFixed(2),
        ]
          .map(csvCell)
          .join(",")
      );
      const csv = [header.join(","), ...rows].join("\n");
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="rideflow-driver-analytics.csv"`,
        },
      });
    }

    const bookings = await prisma.booking.findMany({
      include: {
        customer: { select: { name: true, email: true } },
        driver: { select: { displayName: true } },
        vehicle: { select: { make: true, model: true, year: true, licensePlate: true } },
        startCity: { select: { name: true } },
        endCity: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const header = [
      "Booking Number",
      "Status",
      "Service Type",
      "Customer",
      "Customer Email",
      "Driver",
      "Vehicle",
      "Plate",
      "Start City",
      "End City",
      "Start Time (UTC)",
      "End Time (UTC)",
      "Total Price",
      "Currency",
      "Payment Status",
      "Created At",
    ];
    const rows = bookings.map((b) =>
      [
        b.bookingNumber,
        b.status,
        b.serviceType,
        b.customer.name,
        b.customer.email,
        b.driver.displayName ?? "",
        `${b.vehicle.year} ${b.vehicle.make} ${b.vehicle.model}`,
        b.vehicle.licensePlate,
        b.startCity.name,
        b.endCity.name,
        b.startTime.toISOString(),
        b.endTime.toISOString(),
        b.totalPrice.toString(),
        b.currency,
        b.paymentStatus,
        b.createdAt.toISOString(),
      ]
        .map(csvCell)
        .join(",")
    );

    const csv = [header.join(","), ...rows].join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="rideflow-bookings.csv"`,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.code === "UNAUTHENTICATED" ? 401 : 403 }
      );
    }
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}

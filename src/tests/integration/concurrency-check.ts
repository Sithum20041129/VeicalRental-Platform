/**
 * Concurrency & DB exclusion-constraint verification script (§13).
 * Usage (with PostgreSQL running & seeded): npx tsx src/tests/integration/concurrency-check.ts
 */
import { addDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { createBooking, BookingConflictError } from "@/server/services/booking";

async function main() {
  const vehicle = await prisma.vehicle.findFirstOrThrow({
    where: { isListed: true },
    include: {
      driverProfile: { include: { serviceCities: true } },
    },
  });
  const customer = await prisma.user.findFirstOrThrow({
    where: { role: "CUSTOMER" },
  });
  const cityId = vehicle.driverProfile.serviceCities[0]?.cityId;
  if (!cityId) throw new Error("No operating city on test vehicle");

  const startTime = addDays(new Date(), 20);
  const endTime = addDays(startTime, 2);

  const attempts = Array.from({ length: 20 }, () =>
    createBooking(
      prisma,
      {
        vehicleId: vehicle.id,
        serviceType:
          vehicle.offeredService === "WITHOUT_DRIVER"
            ? "WITHOUT_DRIVER"
            : "WITH_DRIVER",
        startCityId: cityId,
        endCityId: cityId,
        startTime,
        endTime,
      },
      {
        id: customer.id,
        emailVerifiedAt: customer.emailVerifiedAt,
        licenseNumber: customer.licenseNumber,
        licensePhotoUrl: customer.licensePhotoUrl,
      }
    )
  );

  const settled = await Promise.allSettled(attempts);
  const successes = settled.filter((r) => r.status === "fulfilled");
  const conflicts = settled.filter(
    (r) =>
      r.status === "rejected" &&
      (r.reason instanceof BookingConflictError ||
        String(r.reason).includes("already booked"))
  );

  console.log(
    `Concurrency result: ${successes.length} succeeded, ${conflicts.length} rejected`
  );

  // Cleanup test booking
  for (const s of successes) {
    if (s.status === "fulfilled") {
      await prisma.booking.delete({ where: { id: s.value.id } });
    }
  }

  if (successes.length !== 1) {
    throw new Error(`Expected exactly 1 success, got ${successes.length}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

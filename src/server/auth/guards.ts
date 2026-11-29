import { prisma } from "@/lib/prisma";
import { AuthError } from "./requireRole";

export async function assertOwnsBooking(bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { id: true, customerId: true },
  });
  if (!booking || booking.customerId !== userId) {
    throw new AuthError("FORBIDDEN", "Booking not found or access denied.");
  }
  return booking;
}

export async function assertOwnsVehicle(vehicleId: string, userId: string) {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    include: { driverProfile: { select: { userId: true } } },
  });
  if (!vehicle || vehicle.driverProfile.userId !== userId) {
    throw new AuthError("FORBIDDEN", "Vehicle not found or access denied.");
  }
  return vehicle;
}

export async function assertOwnsDriverTrip(bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { driver: { select: { userId: true } } },
  });
  if (!booking || booking.driver.userId !== userId) {
    throw new AuthError("FORBIDDEN", "Trip not found or access denied.");
  }
  return booking;
}

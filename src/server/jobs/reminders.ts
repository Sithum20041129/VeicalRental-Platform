import { addHours } from "date-fns";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { formatBusinessDateTime } from "@/lib/time";
import { getSettings } from "@/server/services/settings";
import { sendTransactionalEmail, renderEmailHtml } from "@/server/services/email";

export async function runReminderJob(): Promise<{ sentCount: number }> {
  const now = new Date();
  const in24Hours = addHours(now, 24);
  const in25Hours = addHours(now, 25);
  const settings = await getSettings(prisma);

  const upcoming = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      reminderSentAt: null,
      startTime: { gte: in24Hours, lte: in25Hours },
    },
    include: {
      customer: true,
      vehicle: true,
      driver: { include: { user: true } },
      startCity: true,
      endCity: true,
    },
  });

  let sentCount = 0;
  for (const b of upcoming) {
    const when = formatBusinessDateTime(b.startTime, settings.timezone);
    const vehicleName = `${b.vehicle.year} ${b.vehicle.make} ${b.vehicle.model}`;
    const route = `${b.startCity.name} → ${b.endCity.name}`;

    await Promise.all([
      sendTransactionalEmail(prisma, {
        to: b.customer.email,
        subject: `Reminder: Your trip starts tomorrow (${b.bookingNumber})`,
        template: "trip-reminder-customer",
        html: renderEmailHtml({
          title: "Your trip is 24 hours away",
          greeting: `Hi ${b.customer.name},`,
          bodyLines: [
            `Booking: <strong>${b.bookingNumber}</strong>`,
            `Vehicle: ${vehicleName}`,
            `Route: ${route}`,
            `Pickup: ${when}`,
          ],
          ctaLabel: "View Booking",
          ctaUrl: `${env.NEXT_PUBLIC_SITE_URL}/account/bookings/${b.id}`,
        }),
      }),
      sendTransactionalEmail(prisma, {
        to: b.driver.user.email,
        subject: `Trip Reminder (${b.bookingNumber}): Pickup tomorrow`,
        template: "trip-reminder-driver",
        html: renderEmailHtml({
          title: "Upcoming trip in 24 hours",
          greeting: `Hi ${b.driver.displayName ?? b.driver.user.name},`,
          bodyLines: [
            `Booking: <strong>${b.bookingNumber}</strong>`,
            `Customer: ${b.customer.name} (${b.customer.phone ?? "No phone"})`,
            `Route: ${route}`,
            `Pickup: ${when}`,
          ],
          ctaLabel: "Open Trip",
          ctaUrl: `${env.NEXT_PUBLIC_SITE_URL}/driver/trips/${b.id}`,
        }),
      }),
    ]);

    await prisma.booking.update({
      where: { id: b.id },
      data: { reminderSentAt: new Date() },
    });
    sentCount += 1;
  }

  return { sentCount };
}

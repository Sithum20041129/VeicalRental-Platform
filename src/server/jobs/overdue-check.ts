import { subHours } from "date-fns";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/server/services/settings";
import { sendTransactionalEmail, renderEmailHtml } from "@/server/services/email";

export async function runOverdueCheckJob(): Promise<{ overdueCount: number }> {
  const cutoff = subHours(new Date(), 24);
  const settings = await getSettings(prisma);

  const overdue = await prisma.booking.findMany({
    where: {
      status: { in: ["CONFIRMED", "IN_PROGRESS"] },
      endTime: { lt: cutoff },
    },
    select: {
      id: true,
      bookingNumber: true,
      status: true,
      endTime: true,
    },
  });

  if (overdue.length > 0) {
    await sendTransactionalEmail(prisma, {
      to: settings.contactEmail,
      subject: `Admin Alert: ${overdue.length} overdue booking(s) need review`,
      template: "overdue-bookings-alert",
      html: renderEmailHtml({
        title: "Overdue Bookings Requiring Review",
        greeting: "Hello Admin,",
        bodyLines: [
          `The following bookings are more than 24 hours past their scheduled end time and are not yet marked completed:`,
          ...overdue.map(
            (b) => `• <strong>${b.bookingNumber}</strong> (${b.status})`
          ),
        ],
      }),
    });
  }

  return { overdueCount: overdue.length };
}

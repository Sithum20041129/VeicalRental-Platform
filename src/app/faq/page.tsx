import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers to common questions about booking with a driver, self-drive requirements, LKR pricing, and cancellations.",
};

const FAQS = [
  {
    q: "How do I pay for my booking?",
    a: "In the current release, you place your booking online with instant confirmation and pay at pickup directly.",
  },
  {
    q: "What is required for self-drive rentals?",
    a: "You need a verified RideFlow account and must provide your driving licence number and a clear photo of your licence before confirming.",
  },
  {
    q: "How does the smart daily cap work?",
    a: "Bookings under 24 hours or with extra hours are billed hourly, unless the extra hours cost more than one full day — in which case we automatically cap it at the daily rate.",
  },
  {
    q: "Can I cancel my booking?",
    a: "Yes. Customers can cancel directly from My Bookings up to 24 hours before the scheduled pickup time.",
  },
  {
    q: "Can a driver reject my confirmed booking?",
    a: "No. Once you confirm a booking, it is final and locked on the vehicle calendar.",
  },
  {
    q: "What happens if a vehicle doesn't cover my city or dates?",
    a: "We show a clear explanation of every requirement that didn't match and immediately list available vehicles that match your exact trip.",
  },
];

export default function FaqPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <h1 className="font-heading text-3xl font-extrabold text-ink">
        Frequently asked questions
      </h1>
      <div className="mt-8 space-y-4">
        {FAQS.map((item) => (
          <div
            key={item.q}
            className="rounded-2xl border border-border bg-white p-5"
          >
            <h2 className="font-heading text-lg font-bold text-ink">{item.q}</h2>
            <p className="mt-2 text-sm text-slate-600">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

import { Award, MapPin, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function DriverCard({
  displayName,
  age,
  yearsExperience,
  bio,
  photoUrl,
  homeCityName,
  operatingCities,
}: {
  displayName: string;
  age: number | null;
  yearsExperience: number | null;
  bio: string | null;
  photoUrl: string | null;
  homeCityName: string;
  operatingCities: string[];
}) {
  return (
    <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5">
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoUrl || "/images/drivers/driver-1.svg"}
          alt={`${displayName} profile photo`}
          className="h-16 w-16 shrink-0 rounded-full border-2 border-white object-cover shadow-sm"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-lg font-bold text-ink">
              Your Driver: {displayName}
            </h3>
            <Badge tone="blue">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Chauffeur
            </Badge>
          </div>
          <div className="mt-1 flex flex-wrap gap-3 text-sm text-slate-600">
            {yearsExperience !== null && (
              <span className="inline-flex items-center gap-1">
                <Award className="h-4 w-4 text-primary" aria-hidden="true" />
                {yearsExperience} years experience
              </span>
            )}
            {age !== null && <span>Age {age}</span>}
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
              Based in {homeCityName}
            </span>
          </div>
        </div>
      </div>

      {bio && <p className="mt-3 text-sm text-slate-700 leading-relaxed">{bio}</p>}

      <div className="mt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Operating Cities
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {operatingCities.map((city) => (
            <span
              key={city}
              className="rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-xs font-medium text-ink"
            >
              {city}
            </span>
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Direct driver contact details are shared right after booking confirmation.
      </p>
    </div>
  );
}

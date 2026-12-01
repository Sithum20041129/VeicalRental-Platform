"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, PartyPopper } from "lucide-react";
import type { OfferedService, ServiceType, VehicleType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CityCombobox, type CityOption } from "@/components/ui/city-combobox";
import { ImageUploader } from "@/components/ui/image-uploader";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/money";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import {
  saveOnboardingStep1Action,
  saveOnboardingStep2Action,
  saveOnboardingStep3Action,
  saveOnboardingStep4Action,
} from "@/server/actions/driver";

export interface OnboardingInitialData {
  displayName: string;
  age: number | "";
  yearsExperience: number | "";
  bio: string;
  photoUrl: string;
  homeCityId: string;
  serviceCityIds: string[];
  offeredService: OfferedService;
  vehicle: {
    make: string;
    model: string;
    year: number;
    vehicleType: VehicleType;
    licensePlate: string;
    seats: number;
    transmission: "Automatic" | "Manual";
    hasAC: boolean;
    kmPerLiter: number;
    description: string;
    conditions: string;
    photos: string[];
  } | null;
}

export function OnboardingWizard({
  step,
  cities,
  initial,
  globalRates,
  currency,
}: {
  step: number;
  cities: CityOption[];
  initial: OnboardingInitialData;
  globalRates: Array<{
    vehicleType: VehicleType;
    serviceType: ServiceType;
    hourlyRate: number;
    dailyRate: number;
  }>;
  currency: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [completed, setCompleted] = React.useState(false);

  // Step 1 state
  const [displayName, setDisplayName] = React.useState(initial.displayName);
  const [age, setAge] = React.useState<string>(
    initial.age ? String(initial.age) : "35"
  );
  const [yearsExperience, setYearsExperience] = React.useState<string>(
    initial.yearsExperience ? String(initial.yearsExperience) : "5"
  );
  const [bio, setBio] = React.useState(initial.bio);
  const [photoUrl, setPhotoUrl] = React.useState(
    initial.photoUrl || "/images/drivers/driver-1.svg"
  );

  // Step 2 state
  const [homeCityId, setHomeCityId] = React.useState(
    initial.homeCityId || cities[0]?.id || ""
  );
  const [serviceCityIds, setServiceCityIds] = React.useState<string[]>(
    initial.serviceCityIds.length > 0
      ? initial.serviceCityIds
      : cities[0]?.id
      ? [cities[0].id]
      : []
  );
  const [offeredService, setOfferedService] = React.useState<OfferedService>(
    initial.offeredService
  );

  // Step 3 state
  const [make, setMake] = React.useState(initial.vehicle?.make ?? "");
  const [model, setModel] = React.useState(initial.vehicle?.model ?? "");
  const [year, setYear] = React.useState(
    String(initial.vehicle?.year ?? 2022)
  );
  const [vehicleType, setVehicleType] = React.useState<VehicleType>(
    initial.vehicle?.vehicleType ?? "SEDAN"
  );
  const [licensePlate, setLicensePlate] = React.useState(
    initial.vehicle?.licensePlate ?? ""
  );
  const [seats, setSeats] = React.useState(
    String(initial.vehicle?.seats ?? 5)
  );
  const [transmission, setTransmission] = React.useState<"Automatic" | "Manual">(
    initial.vehicle?.transmission ?? "Automatic"
  );
  const [hasAC, setHasAC] = React.useState(initial.vehicle?.hasAC ?? true);
  const [kmPerLiter, setKmPerLiter] = React.useState(
    String(initial.vehicle?.kmPerLiter ?? 15)
  );
  const [description, setDescription] = React.useState(
    initial.vehicle?.description ?? ""
  );
  const [conditions, setConditions] = React.useState(
    initial.vehicle?.conditions ??
      "Full tank at start. No smoking inside the vehicle."
  );
  const [photos, setPhotos] = React.useState<string[]>(
    initial.vehicle?.photos ?? []
  );

  // Step 4 state
  const [pricingMode, setPricingMode] = React.useState<"standard" | "custom">(
    "standard"
  );
  const applicableServices: ServiceType[] =
    offeredService === "BOTH"
      ? ["WITH_DRIVER", "WITHOUT_DRIVER"]
      : [offeredService];

  const [customRates, setCustomRates] = React.useState<
    Record<ServiceType, { hourly: string; daily: string }>
  >(() => {
    const findRate = (st: ServiceType) =>
      globalRates.find(
        (r) => r.vehicleType === vehicleType && r.serviceType === st
      );
    const wd = findRate("WITH_DRIVER");
    const sd = findRate("WITHOUT_DRIVER");
    const at = findRate("AIRPORT_TRANSFER");
    const we = findRate("WEDDING_EVENT");
    return {
      WITH_DRIVER: {
        hourly: String(wd?.hourlyRate ?? 7),
        daily: String(wd?.dailyRate ?? 65),
      },
      WITHOUT_DRIVER: {
        hourly: String(sd?.hourlyRate ?? 5),
        daily: String(sd?.dailyRate ?? 45),
      },
      AIRPORT_TRANSFER: {
        hourly: String(at?.hourlyRate ?? 0.35),
        daily: String(at?.dailyRate ?? 18),
      },
      WEDDING_EVENT: {
        hourly: String(we?.hourlyRate ?? 14),
        daily: String(we?.dailyRate ?? 95),
      },
    };
  });

  function toggleCity(cityId: string) {
    if (cityId === homeCityId) return; // home city always included
    setServiceCityIds((prev) =>
      prev.includes(cityId) ? prev.filter((id) => id !== cityId) : [...prev, cityId]
    );
  }

  async function handleStep1(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await saveOnboardingStep1Action({
      displayName,
      age: Number(age),
      yearsExperience: Number(yearsExperience),
      bio,
      photoUrl,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    toast("Step 1 saved", "success");
    router.push("/driver/onboarding/2");
    router.refresh();
  }

  async function handleStep2(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const mergedCities = Array.from(new Set([homeCityId, ...serviceCityIds]));
    const res = await saveOnboardingStep2Action({
      homeCityId,
      serviceCityIds: mergedCities,
      offeredService,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    toast("Step 2 saved", "success");
    router.push("/driver/onboarding/3");
    router.refresh();
  }

  async function handleStep3(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await saveOnboardingStep3Action(
      {
        make,
        model,
        year: Number(year),
        vehicleType,
        licensePlate,
        seats: Number(seats),
        transmission,
        hasAC,
        kmPerLiter: Number(kmPerLiter),
        description,
        conditions,
        photos,
      },
      offeredService
    );
    setSaving(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    toast("Vehicle saved", "success");
    router.push("/driver/onboarding/4");
    router.refresh();
  }

  async function handleStep4(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await saveOnboardingStep4Action({
      mode: pricingMode,
      requests:
        pricingMode === "custom"
          ? applicableServices.map((st) => ({
              serviceType: st,
              hourlyRate: Number(customRates[st].hourly),
              dailyRate: Number(customRates[st].daily),
            }))
          : undefined,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setCompleted(true);
    router.refresh();
  }

  if (completed) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <CardContent className="py-10 space-y-4">
          <PartyPopper className="mx-auto h-12 w-12 text-cta" />
          <h1 className="font-heading text-3xl font-extrabold text-ink">
            Profile 100%, you&apos;re live!
          </h1>
          <p className="text-slate-600">
            Your vehicle is now published in the RideFlow catalog and ready to
            receive confirmed bookings.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Button asChild variant="cta">
              <Link href="/driver">Go to Driver Dashboard</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/vehicles">View public catalog</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Progress Bar */}
      <div>
        <div className="flex items-center justify-between text-sm font-semibold">
          <span className="text-primary">Step {step} of 4</span>
          <span className="text-slate-500">
            {step === 1
              ? "About You"
              : step === 2
              ? "Where & How"
              : step === 3
              ? "Your Vehicle"
              : "Pricing"}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((s) => (
            <Link
              key={s}
              href={`/driver/onboarding/${s}`}
              className={`h-2.5 rounded-full transition-colors ${
                s <= step ? "bg-primary" : "bg-slate-200"
              }`}
              aria-label={`Go to step ${s}`}
            />
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-2xl">
              Step 1: About You
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStep1} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold text-ink">
                  Display name (shown to customers)
                </label>
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Age (18–80)
                  </label>
                  <Input
                    type="number"
                    min={18}
                    max={80}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Years of driving experience
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={60}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-ink">
                  Short bio (languages, routes you know best)
                </label>
                <Textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="12 years driving tourists across Colombo, Kandy, and Ella..."
                  required
                  minLength={20}
                />
              </div>
              <ImageUploader
                kind="profile"
                single
                label="Profile photo"
                value={photoUrl ? [photoUrl] : []}
                onChange={(urls) => setPhotoUrl(urls[0] ?? "")}
              />
              <div className="flex justify-end">
                <Button type="submit" variant="cta" size="lg" disabled={saving}>
                  {saving ? "Saving..." : "Save & continue"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-2xl">
              Step 2: Where &amp; How You Operate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStep2} className="space-y-5">
              <div>
                <label className="mb-1 block text-sm font-semibold text-ink">
                  Home city (auto-included in operating cities)
                </label>
                <CityCombobox
                  cities={cities}
                  value={homeCityId}
                  onChange={(val) => {
                    setHomeCityId(val);
                    setServiceCityIds((prev) =>
                      Array.from(new Set([val, ...prev]))
                    );
                  }}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-ink">
                  Operating cities (pickups &amp; drop-offs you cover)
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {cities.map((c) => {
                    const checked =
                      c.id === homeCityId || serviceCityIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                          checked
                            ? "border-primary bg-blue-50 font-semibold text-primary"
                            : "border-border bg-white text-ink"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={c.id === homeCityId}
                          onChange={() => toggleCity(c.id)}
                          className="h-4 w-4 accent-primary"
                        />
                        <span className="truncate">{c.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-ink">
                  Service offering
                </label>
                <div className="space-y-2">
                  {[
                    {
                      value: "WITH_DRIVER" as OfferedService,
                      label: "Only with me driving",
                      desc: "You drive customers for every trip.",
                    },
                    {
                      value: "WITHOUT_DRIVER" as OfferedService,
                      label: "Only self-drive rental",
                      desc: "Verified customers drive your vehicle.",
                    },
                    {
                      value: "BOTH" as OfferedService,
                      label: "Both (With Driver & Self-Drive)",
                      desc: "Customers choose their preference at booking.",
                    },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 ${
                        offeredService === opt.value
                          ? "border-primary bg-blue-50/60"
                          : "border-border bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="offeredService"
                        checked={offeredService === opt.value}
                        onChange={() => setOfferedService(opt.value)}
                        className="mt-1 h-4 w-4 accent-primary"
                      />
                      <div>
                        <p className="font-semibold text-ink">{opt.label}</p>
                        <p className="text-xs text-slate-600">{opt.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-between">
                <Button asChild type="button" variant="outline">
                  <Link href="/driver/onboarding/1">Back</Link>
                </Button>
                <Button type="submit" variant="cta" size="lg" disabled={saving}>
                  {saving ? "Saving..." : "Save & continue"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-2xl">
              Step 3: Your Vehicle
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStep3} className="space-y-4">
              <div className="space-y-2">
                <ImageUploader
                  kind="vehicle"
                  maxFiles={12}
                  label="Vehicle photos (min 4, max 12; first photo is cover)"
                  hint="Add a front, back, side, and interior photo."
                  value={photos}
                  onChange={setPhotos}
                />
                {photos.length >= 4 && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-cta">
                    <CheckCircle2 className="h-4 w-4" />
                    Photos look good ({photos.length} uploaded)
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Vehicle type
                  </label>
                  <Select
                    value={vehicleType}
                    onChange={(e) =>
                      setVehicleType(e.target.value as VehicleType)
                    }
                  >
                    {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map(
                      (vt) => (
                        <option key={vt} value={vt}>
                          {VEHICLE_TYPE_LABELS[vt]}
                        </option>
                      )
                    )}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Make
                  </label>
                  <Input
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    placeholder="Toyota"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Model
                  </label>
                  <Input
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Prius"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Year
                  </label>
                  <Input
                    type="number"
                    min={1990}
                    max={2030}
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Licence plate
                  </label>
                  <Input
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value)}
                    placeholder="WP-CAB-1234"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Seats
                  </label>
                  <Input
                    type="number"
                    min={2}
                    max={60}
                    value={seats}
                    onChange={(e) => setSeats(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Fuel (km/L)
                  </label>
                  <Input
                    type="number"
                    step="0.5"
                    min={2}
                    max={60}
                    value={kmPerLiter}
                    onChange={(e) => setKmPerLiter(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-ink">
                    Transmission
                  </label>
                  <Select
                    value={transmission}
                    onChange={(e) =>
                      setTransmission(e.target.value as "Automatic" | "Manual")
                    }
                  >
                    <option value="Automatic">Automatic</option>
                    <option value="Manual">Manual</option>
                  </Select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={hasAC}
                      onChange={(e) => setHasAC(e.target.checked)}
                      className="h-5 w-5 accent-primary"
                    />
                    Air conditioning (A/C)
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-ink">
                  Vehicle description
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe comfort, luggage space, and features..."
                  required
                  minLength={20}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-ink">
                  Rental conditions
                </label>
                <Textarea
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                  required
                  minLength={10}
                />
              </div>

              <div className="flex justify-between">
                <Button asChild type="button" variant="outline">
                  <Link href="/driver/onboarding/2">Back</Link>
                </Button>
                <Button type="submit" variant="cta" size="lg" disabled={saving}>
                  {saving ? "Saving..." : "Save & continue"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-2xl">
              Step 4: Pricing
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStep4} className="space-y-5">
              <div className="rounded-xl border border-border bg-surface p-4 space-y-2">
                <p className="text-sm font-bold text-ink">
                  Standard RideFlow rates for {VEHICLE_TYPE_LABELS[vehicleType]}
                </p>
                {applicableServices.map((st) => {
                  const g = globalRates.find(
                    (r) =>
                      r.vehicleType === vehicleType && r.serviceType === st
                  );
                  return (
                    <div
                      key={st}
                      className="flex justify-between text-sm text-slate-700"
                    >
                      <span>
                        {st === "WITH_DRIVER" ? "With Driver" : "Self-Drive"}
                      </span>
                      <span className="font-semibold">
                        {g
                          ? `${formatCurrency(g.dailyRate, currency)}/day · ${formatCurrency(
                              g.hourlyRate,
                              currency
                            )}/hr`
                          : "Configured by admin"}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3.5">
                  <input
                    type="radio"
                    name="pricingMode"
                    checked={pricingMode === "standard"}
                    onChange={() => setPricingMode("standard")}
                    className="h-4 w-4 accent-primary"
                  />
                  <div>
                    <p className="font-semibold text-ink">
                      Use standard company rates (Recommended)
                    </p>
                    <p className="text-xs text-slate-600">
                      Your vehicle goes live immediately with standard rates.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3.5">
                  <input
                    type="radio"
                    name="pricingMode"
                    checked={pricingMode === "custom"}
                    onChange={() => setPricingMode("custom")}
                    className="h-4 w-4 accent-primary"
                  />
                  <div>
                    <p className="font-semibold text-ink">
                      Request my own custom rates
                    </p>
                    <p className="text-xs text-slate-600">
                      Goes live with standard rates while an admin reviews your
                      request.
                    </p>
                  </div>
                </label>
              </div>

              {pricingMode === "custom" && (
                <div className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                  {applicableServices.map((st) => (
                    <div key={st} className="space-y-2">
                      <p className="text-sm font-bold text-ink">
                        {st === "WITH_DRIVER" ? "With Driver" : "Self-Drive"}
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Hourly rate ({currency})
                          </label>
                          <Input
                            type="number"
                            min={1}
                            value={customRates[st].hourly}
                            onChange={(e) =>
                              setCustomRates((prev) => ({
                                ...prev,
                                [st]: { ...prev[st], hourly: e.target.value },
                              }))
                            }
                            required
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Daily rate ({currency})
                          </label>
                          <Input
                            type="number"
                            min={1}
                            value={customRates[st].daily}
                            onChange={(e) =>
                              setCustomRates((prev) => ({
                                ...prev,
                                [st]: { ...prev[st], daily: e.target.value },
                              }))
                            }
                            required
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between">
                <Button asChild type="button" variant="outline">
                  <Link href="/driver/onboarding/3">Back</Link>
                </Button>
                <Button type="submit" variant="cta" size="lg" disabled={saving}>
                  {saving ? "Publishing..." : "Finish & go live"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

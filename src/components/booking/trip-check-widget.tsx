"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Crown,
  KeyRound,
  Loader2,
  Plane,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import type { OfferedService, ServiceType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { CityCombobox, type CityOption } from "@/components/ui/city-combobox";
import { ImageUploader } from "@/components/ui/image-uploader";
import { formatCurrency } from "@/lib/money";
import { formatVehicleType } from "@/lib/utils";
import { PLATFORM_SERVICES } from "@/lib/services-catalog";
import {
  checkTripAction,
  createBookingAction,
  type TripCheckResponse,
} from "@/server/actions/trip";

export interface TripWidgetProps {
  vehicle: {
    id: string;
    slug: string;
    make: string;
    model: string;
    year: number;
    offeredService: OfferedService;
    serviceTypes: ServiceType[];
    serviceRates: Record<ServiceType, { hourly: number; daily: number } | null>;
    currency: string;
  };
  cities: CityOption[];
  currentUser: {
    id: string;
    emailVerifiedAt: string | null;
    licenseNumber: string | null;
    licensePhotoUrl: string | null;
  } | null;
  requireLicenseForSelfDrive: boolean;
  initialTrip?: {
    serviceType?: ServiceType;
    startCityId?: string;
    endCityId?: string;
    startTime?: string;
    endTime?: string;
  };
  onServiceChange?: (serviceType: ServiceType) => void;
}

function defaultStartTime(): string {
  const d = new Date(Date.now() + 4 * 3_600_000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:00`;
}

function defaultEndTime(): string {
  const d = new Date(Date.now() + 28 * 3_600_000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:00`;
}

export function TripCheckWidget({
  vehicle,
  cities,
  currentUser,
  requireLicenseForSelfDrive,
  initialTrip,
  onServiceChange,
}: TripWidgetProps) {
  const router = useRouter();

  const offeredTypes =
    vehicle.serviceTypes.length > 0
      ? vehicle.serviceTypes
      : (["WITH_DRIVER"] as ServiceType[]);

  const defaultService: ServiceType =
    initialTrip?.serviceType && offeredTypes.includes(initialTrip.serviceType)
      ? initialTrip.serviceType
      : offeredTypes[0];

  const [serviceType, setServiceType] = React.useState<ServiceType>(defaultService);
  const [startCityId, setStartCityId] = React.useState(
    initialTrip?.startCityId ?? cities[0]?.id ?? ""
  );
  const [endCityId, setEndCityId] = React.useState(
    initialTrip?.endCityId ?? cities[0]?.id ?? ""
  );
  const [startTime, setStartTime] = React.useState(
    initialTrip?.startTime ?? defaultStartTime()
  );
  const [endTime, setEndTime] = React.useState(
    initialTrip?.endTime ?? defaultEndTime()
  );
  const [customerNote, setCustomerNote] = React.useState("");

  // Self-drive license fields when user doesn't have them on file
  const [licenseNumber, setLicenseNumber] = React.useState(
    currentUser?.licenseNumber ?? ""
  );
  const [licensePhotoUrl, setLicensePhotoUrl] = React.useState(
    currentUser?.licensePhotoUrl ?? ""
  );

  const [status, setStatus] = React.useState<
    "idle" | "checking" | "checked" | "confirming" | "error"
  >("idle");
  const [checkResult, setCheckResult] = React.useState<TripCheckResponse | null>(
    null
  );
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [conflictState, setConflictState] = React.useState(false);

  function renderServiceIcon(st: ServiceType) {
    if (st === "WITH_DRIVER") {
      return <UserCheck className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />;
    }
    if (st === "WITHOUT_DRIVER") {
      return <KeyRound className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />;
    }
    if (st === "AIRPORT_TRANSFER") {
      return <Plane className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />;
    }
    return <Crown className="h-4 w-4 text-primary" strokeWidth={1.5} aria-hidden="true" />;
  }

  function selectService(next: ServiceType) {
    setServiceType(next);
    setCheckResult(null);
    setConflictState(false);
    onServiceChange?.(next);
  }

  async function handleCheckTrip(e?: React.FormEvent) {
    e?.preventDefault();
    setStatus("checking");
    setErrorMsg(null);
    setConflictState(false);

    try {
      const res = await checkTripAction({
        vehicleId: vehicle.id,
        serviceType,
        startCityId,
        endCityId,
        startTime,
        endTime,
      });

      if (!res.ok) {
        setStatus("error");
        setErrorMsg(res.message);
        return;
      }

      setCheckResult(res.data);
      setStatus("checked");
    } catch {
      setStatus("error");
      setErrorMsg("Something went wrong, please try again.");
    }
  }

  async function handleConfirmBooking() {
    if (!currentUser) {
      const params = new URLSearchParams({
        serviceType,
        startCityId,
        endCityId,
        startTime,
        endTime,
      });
      const returnUrl = `/vehicles/${vehicle.slug}?${params.toString()}`;
      router.push(`/login?next=${encodeURIComponent(returnUrl)}`);
      return;
    }

    setStatus("confirming");
    setErrorMsg(null);

    try {
      const res = await createBookingAction({
        vehicleId: vehicle.id,
        serviceType,
        startCityId,
        endCityId,
        startTime,
        endTime,
        customerNote,
        ...(serviceType === "WITHOUT_DRIVER"
          ? { licenseNumber, licensePhotoUrl }
          : {}),
      });

      if (res.ok) {
        router.push(`/booking/confirmed/${res.data.bookingNumber}`);
        return;
      }

      if (res.code === "CONFLICT") {
        setConflictState(true);
        await handleCheckTrip();
        return;
      }

      setStatus("checked");
      setErrorMsg(res.message);
    } catch {
      setStatus("checked");
      setErrorMsg("Could not confirm booking. Please try again.");
    }
  }

  const needsLicenseInput =
    serviceType === "WITHOUT_DRIVER" &&
    requireLicenseForSelfDrive &&
    currentUser &&
    (!currentUser.licenseNumber || !currentUser.licensePhotoUrl);

  const recQuery = new URLSearchParams({
    serviceType,
    cityId: startCityId,
    startTime,
    endTime,
  }).toString();

  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-md">
      <h2 className="font-heading text-xl font-bold text-ink">
        Check availability &amp; book
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Exact total shown upfront before you confirm. Pay at pickup.
      </p>

      {/* Service type selection (VEH-05, VEH-06) */}
      <div className="mt-4">
        <label className="text-xs font-medium text-ink-muted">
          Choose a service
        </label>
        <div
          className={`mt-2 grid gap-2 ${
            offeredTypes.length === 1 ? "grid-cols-1" : "grid-cols-2"
          }`}
        >
          {offeredTypes.map((st) => {
            const def = PLATFORM_SERVICES[st];
            const rates = vehicle.serviceRates[st];
            const isActive = serviceType === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => selectService(st)}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors duration-150 ${
                  isActive
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border bg-card hover:bg-raised"
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                  {renderServiceIcon(st)}
                  {def.shortLabel}
                </span>
                <span className="mt-1 font-mono text-xs tabular-nums text-ink-secondary">
                  {rates
                    ? `${formatCurrency(rates.daily, vehicle.currency)}${def.primaryRateUnit}`
                    : "Rate pending"}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-xs text-ink-muted">
          {PLATFORM_SERVICES[serviceType].pricingModelName}
        </p>
      </div>

      <form onSubmit={handleCheckTrip} className="mt-4 space-y-3.5">
        <div>
          <label
            htmlFor="trip-start-city"
            className="mb-1 block text-sm font-semibold text-ink"
          >
            Where are you starting?
          </label>
          <CityCombobox
            id="trip-start-city"
            cities={cities}
            value={startCityId}
            onChange={(val) => {
              setStartCityId(val);
              setCheckResult(null);
            }}
            placeholder="Select pickup city"
          />
        </div>

        <div>
          <label
            htmlFor="trip-end-city"
            className="mb-1 block text-sm font-semibold text-ink"
          >
            Where are you ending?
          </label>
          <CityCombobox
            id="trip-end-city"
            cities={cities}
            value={endCityId}
            onChange={(val) => {
              setEndCityId(val);
              setCheckResult(null);
            }}
            placeholder="Select drop-off city"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="trip-start-time"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              Pickup (Colombo time)
            </label>
            <Input
              id="trip-start-time"
              type="datetime-local"
              value={startTime}
              onChange={(e) => {
                setStartTime(e.target.value);
                setCheckResult(null);
              }}
              required
            />
          </div>
          <div>
            <label
              htmlFor="trip-end-time"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              Return (Colombo time)
            </label>
            <Input
              id="trip-end-time"
              type="datetime-local"
              value={endTime}
              onChange={(e) => {
                setEndTime(e.target.value);
                setCheckResult(null);
              }}
              required
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={status === "checking" || status === "confirming"}
        >
          {status === "checking" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Checking trip...
            </>
          ) : (
            <>
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              Check my trip
            </>
          )}
        </Button>
      </form>

      <div aria-live="polite" className="mt-4 space-y-4">
        {status === "error" && errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-danger">
            <p className="font-semibold">{errorMsg}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => handleCheckTrip()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        )}

        {checkResult && checkResult.valid && checkResult.pricing && (
          <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex items-center gap-2 text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-cta" aria-hidden="true" />
              <span className="font-heading font-bold">
                Available for your trip!
              </span>
            </div>

            <div className="space-y-1.5 border-t border-emerald-200/80 pt-3 text-sm text-ink-secondary">
              {serviceType === "AIRPORT_TRANSFER" ? (
                <>
                  <div className="flex justify-between">
                    <span>Base transfer fee</span>
                    <span className="font-mono font-medium tabular-nums text-ink">
                      {formatCurrency(
                        checkResult.pricing.appliedDailyRate,
                        checkResult.pricing.currency
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>
                      Road distance ({checkResult.pricing.distanceKm ?? 25} km ×{" "}
                      {formatCurrency(
                        checkResult.pricing.appliedHourlyRate,
                        checkResult.pricing.currency
                      )}
                      /km)
                    </span>
                    <span className="font-mono font-medium tabular-nums text-ink">
                      {formatCurrency(
                        checkResult.pricing.roadDistanceFee ?? 0,
                        checkResult.pricing.currency
                      )}
                    </span>
                  </div>
                </>
              ) : serviceType === "WEDDING_EVENT" ? (
                <>
                  <div className="flex justify-between">
                    <span>8-hour event package</span>
                    <span className="font-mono font-medium tabular-nums text-ink">
                      {formatCurrency(
                        checkResult.pricing.appliedDailyRate,
                        checkResult.pricing.currency
                      )}
                    </span>
                  </div>
                  {checkResult.pricing.billableHours > 0 && (
                    <div className="flex justify-between">
                      <span>
                        {checkResult.pricing.billableHours} extra hour
                        {checkResult.pricing.billableHours > 1 ? "s" : ""} ×{" "}
                        {formatCurrency(
                          checkResult.pricing.appliedHourlyRate,
                          checkResult.pricing.currency
                        )}
                      </span>
                      <span className="font-mono font-medium tabular-nums text-ink">
                        {formatCurrency(
                          checkResult.pricing.billableHours *
                            checkResult.pricing.appliedHourlyRate,
                          checkResult.pricing.currency
                        )}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {checkResult.pricing.billableDays > 0 && (
                    <div className="flex justify-between">
                      <span>
                        {checkResult.pricing.billableDays} day
                        {checkResult.pricing.billableDays > 1 ? "s" : ""} ×{" "}
                        {formatCurrency(
                          checkResult.pricing.appliedDailyRate,
                          checkResult.pricing.currency
                        )}
                      </span>
                      <span className="font-mono font-medium tabular-nums text-ink">
                        {formatCurrency(
                          checkResult.pricing.billableDays *
                            checkResult.pricing.appliedDailyRate,
                          checkResult.pricing.currency
                        )}
                      </span>
                    </div>
                  )}
                  {checkResult.pricing.billableHours > 0 && (
                    <div className="flex justify-between">
                      <span>
                        {checkResult.pricing.billableHours} hour
                        {checkResult.pricing.billableHours > 1 ? "s" : ""} ×{" "}
                        {formatCurrency(
                          checkResult.pricing.appliedHourlyRate,
                          checkResult.pricing.currency
                        )}
                      </span>
                      <span className="font-mono font-medium tabular-nums text-ink">
                        {formatCurrency(
                          checkResult.pricing.billableHours *
                            checkResult.pricing.appliedHourlyRate,
                          checkResult.pricing.currency
                        )}
                      </span>
                    </div>
                  )}
                  {(checkResult.pricing.roadDistanceFee ?? 0) > 0 && (
                    <div className="flex justify-between">
                      <span>
                        Inter-city distance ({checkResult.pricing.distanceKm ?? 0} km)
                      </span>
                      <span className="font-mono font-medium tabular-nums text-ink">
                        {formatCurrency(
                          checkResult.pricing.roadDistanceFee ?? 0,
                          checkResult.pricing.currency
                        )}
                      </span>
                    </div>
                  )}
                </>
              )}
              {checkResult.pricing.smartCapped && (
                <p className="text-xs font-medium text-emerald-800">
                  Daily cap applied — extra hours billed as 1 full day because it
                  saved you money.
                </p>
              )}
              {checkResult.pricing.formulaNote && (
                <p className="text-xs text-ink-muted">
                  {checkResult.pricing.formulaNote}
                </p>
              )}
              <div className="flex justify-between border-t border-emerald-200 pt-2 text-base font-semibold text-ink">
                <span>Total (Pay at pickup)</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(
                    checkResult.pricing.totalPrice,
                    checkResult.pricing.currency
                  )}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="customer-note"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Pickup notes for the driver (optional)
              </label>
              <Textarea
                id="customer-note"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Flight number, landmark, or pickup instructions..."
                className="min-h-[72px] text-sm"
              />
            </div>

            {needsLicenseInput && (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-white p-3.5">
                <p className="text-xs font-bold text-ink">
                  Driving licence required for self-drive
                </p>
                <div>
                  <label
                    htmlFor="booking-license-num"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Licence number
                  </label>
                  <Input
                    id="booking-license-num"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="e.g. B2948102"
                  />
                </div>
                <ImageUploader
                  kind="license"
                  single
                  label="Licence photo"
                  value={licensePhotoUrl ? [licensePhotoUrl] : []}
                  onChange={(urls) => setLicensePhotoUrl(urls[0] ?? "")}
                />
              </div>
            )}

            {currentUser && !currentUser.emailVerifiedAt && (
              <div className="rounded-xl border border-amber-300 bg-warning-bg p-3 text-xs text-amber-900">
                <p className="font-semibold">
                  Please verify your email before confirming a booking.
                </p>
                <Link
                  href="/account"
                  className="mt-1 inline-block font-bold underline"
                >
                  Verify email in your account →
                </Link>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-danger">
                {errorMsg}
              </div>
            )}

            <Button
              type="button"
              variant="cta"
              size="lg"
              className="w-full"
              disabled={status === "confirming"}
              onClick={handleConfirmBooking}
            >
              {status === "confirming"
                ? "Confirming booking..."
                : currentUser
                ? "Confirm Booking"
                : "Log in to Confirm Booking"}
            </Button>
          </div>
        )}

        {checkResult && !checkResult.valid && (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-300 bg-warning-bg p-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-heading text-sm font-bold text-amber-950">
                    {conflictState
                      ? "Sorry, this vehicle was just booked by someone else."
                      : "This vehicle can't do your trip, but here's why, and here are some that can."}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm text-amber-900">
                    {checkResult.failures.map((f, idx) => (
                      <li key={`${f.code}-${idx}`} className="flex gap-2">
                        <span>•</span>
                        <span>{f.message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {checkResult.recommendations.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-sm font-bold text-ink">
                    Vehicles that match your trip
                  </h3>
                  {checkResult.totalMatching > 6 && (
                    <Link
                      href={`/vehicles?${recQuery}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      See all ({checkResult.totalMatching})
                    </Link>
                  )}
                </div>

                <div className="space-y-2">
                  {checkResult.recommendations.map((rec) => {
                    const carryParams = new URLSearchParams({
                      serviceType,
                      startCityId,
                      endCityId,
                      startTime,
                      endTime,
                    }).toString();
                    return (
                      <Link
                        key={rec.id}
                        href={`/vehicles/${rec.slug}?${carryParams}`}
                        className="flex items-center gap-3 rounded-xl border border-border bg-white p-2.5 transition-colors hover:border-primary hover:bg-blue-50/40"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={rec.coverPhoto}
                          alt={`${rec.year} ${rec.make} ${rec.model}`}
                          className="h-14 w-20 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-ink">
                              {rec.year} {rec.make} {rec.model}
                            </p>
                            {rec.sameType && (
                              <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                                Same type
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 flex items-center gap-2">
                            <span>{formatVehicleType(rec.vehicleType)}</span>
                            <span className="inline-flex items-center gap-0.5">
                              <Users className="h-3 w-3" /> {rec.seats}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-cta">
                            {formatCurrency(rec.totalPrice, rec.currency)}
                          </p>
                          <p className="text-[11px] text-slate-500">total</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-slate-50 p-4 text-sm text-slate-700">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-4 w-4 text-slate-500" />
                  <div>
                    <p className="font-semibold text-ink">
                      No matching vehicles found for those exact inputs
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Try adjusting your pickup/return dates or choosing a nearby
                      city.
                    </p>
                    {checkResult.nearestFreeWindow && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => {
                          const s = new Date(
                            checkResult.nearestFreeWindow!.startTime
                          );
                          const e = new Date(
                            checkResult.nearestFreeWindow!.endTime
                          );
                          const pad = (n: number) => String(n).padStart(2, "0");
                          const fmt = (d: Date) =>
                            `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
                              d.getDate()
                            )}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
                          setStartTime(fmt(s));
                          setEndTime(fmt(e));
                        }}
                      >
                        Use nearest free dates
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageUploader } from "@/components/ui/image-uploader";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import {
  updateProfileAction,
  updateLicenseAction,
  deleteMyAccountAction,
} from "@/server/actions/auth";

export function AccountClient({
  user,
}: {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    emailVerifiedAt: string | null;
    mustChangePassword: boolean;
    licenseNumber: string | null;
    licensePhotoUrl: string | null;
    role: string;
  };
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = React.useState(user.name);
  const [phone, setPhone] = React.useState(user.phone ?? "");
  const [savingProfile, setSavingProfile] = React.useState(false);

  const [licenseNumber, setLicenseNumber] = React.useState(
    user.licenseNumber ?? ""
  );
  const [licensePhotoUrl, setLicensePhotoUrl] = React.useState(
    user.licensePhotoUrl ?? ""
  );
  const [savingLicense, setSavingLicense] = React.useState(false);

  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateProfileAction({ name, phone });
    setSavingProfile(false);
    if (res.ok) {
      toast("Profile updated", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleSaveLicense(e: React.FormEvent) {
    e.preventDefault();
    setSavingLicense(true);
    const res = await updateLicenseAction({ licenseNumber, licensePhotoUrl });
    setSavingLicense(false);
    if (res.ok) {
      toast("Driving licence saved", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    const res = await deleteMyAccountAction();
    setDeleting(false);
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const hasLicense = Boolean(user.licenseNumber && user.licensePhotoUrl);

  return (
    <div className="space-y-6">
      {/* Account Status Summary Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-charcoal font-mono text-base font-bold text-brand">
              {initials || "U"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-ink">{user.name}</p>
              <p className="truncate text-xs text-ink-muted">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${user.emailVerifiedAt
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-warning-border bg-warning-bg text-warning"
                }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              {user.emailVerifiedAt ? "Email verified" : "Email unverified"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${hasLicense
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-border bg-raised text-ink-secondary"
                }`}
            >
              <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              {hasLicense ? "Self-drive ready" : "Add licence for self-drive"}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Account Status Summary Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-charcoal font-mono text-base font-bold text-brand">
              {initials || "U"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-ink">{user.name}</p>
              <p className="truncate text-xs text-ink-muted">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              Role: {user.role}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                hasLicense
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-border bg-raised text-ink-secondary"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              {hasLicense ? "Self-drive ready" : "Add licence for self-drive"}
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
        <span>Authenticated via Clerk ({user.email})</span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-ink">
                  Full name
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-ink">
                  Phone number
                </label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                />
              </div>
            </div>
            <Button type="submit" variant="primary" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Driving Licence (for Self-Drive Rentals)</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveLicense} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-semibold text-ink">
                Driving licence number
              </label>
              <Input
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="e.g. B2948102"
              />
            </div>
            <ImageUploader
              kind="license"
              single
              label="Licence photo (stored privately)"
              value={licensePhotoUrl ? [licensePhotoUrl] : []}
              onChange={(urls) => setLicensePhotoUrl(urls[0] ?? "")}
            />
            <Button type="submit" variant="cta" disabled={savingLicense}>
              {savingLicense ? "Saving..." : "Save driving licence"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
            <span>Sign-In &amp; Password Security</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-ink-secondary">
            Authentication, passwords, email verification, and multi-factor
            security are managed securely by <strong>Clerk</strong>. Your role
            is delivered inside your signed Clerk access token.
          </p>
        </CardContent>
      </Card>

      {user.role !== "ADMIN" && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-danger">Delete Account</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-ink-secondary">
              Permanently deactivate your account and anonymize your personal
              data. Financial booking records are retained for compliance.
            </p>
            <Button
              type="button"
              variant="danger"
              onClick={() => setDeleteOpen(true)}
            >
              Delete account
            </Button>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete your RideFlow account?"
        description="This action cannot be undone. You will be logged out immediately and your personal details will be anonymized."
        confirmLabel="Yes, delete my account"
        confirmVariant="danger"
        loading={deleting}
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}

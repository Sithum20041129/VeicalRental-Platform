"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, MailWarning, ShieldCheck, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageUploader } from "@/components/ui/image-uploader";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import {
  updateProfileAction,
  changePasswordAction,
  updateLicenseAction,
  resendVerificationAction,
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

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [savingPw, setSavingPw] = React.useState(false);

  const [devVerifyUrl, setDevVerifyUrl] = React.useState<string | null>(null);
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

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPw(true);
    const res = await changePasswordAction({ currentPassword, newPassword });
    setSavingPw(false);
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
      toast("Password updated successfully", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleResendVerify() {
    const res = await resendVerificationAction();
    if (res.ok) {
      if (res.data.devVerificationUrl) {
        setDevVerifyUrl(res.data.devVerificationUrl);
      }
      toast("Verification link generated", "success");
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
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                user.emailVerifiedAt
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-warning-border bg-warning-bg text-warning"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              {user.emailVerifiedAt ? "Email verified" : "Email unverified"}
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

      {user.mustChangePassword && (
        <div className="rounded-2xl border border-warning-border bg-warning-bg p-4 text-sm text-ink">
          <strong>Security notice:</strong> Please change your initial seeded
          password below.
        </div>
      )}

      {!user.emailVerifiedAt ? (
        <div className="rounded-2xl border border-warning-border bg-warning-bg p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <MailWarning className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
              <div>
                <p className="font-semibold text-ink">
                  Your email address is not verified yet
                </p>
                <p className="text-xs text-ink-secondary">
                  Verify your email to confirm vehicle bookings.
                </p>
              </div>
            </div>
            <Button type="button" variant="cta" size="sm" onClick={handleResendVerify}>
              Send verification link
            </Button>
          </div>
          {devVerifyUrl && (
            <div className="mt-3">
              <Link
                href={`${new URL(devVerifyUrl).pathname}${new URL(devVerifyUrl).search}`}
                className="text-xs font-bold text-primary underline"
              >
                Click here to verify email (Dev mode) →
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>Email verified ({user.email})</span>
        </div>
      )}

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
          <CardTitle>Change Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-ink">
                  Current password
                </label>
                <PasswordInput
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-ink">
                  New password (min 8 chars)
                </label>
                <PasswordInput
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
            </div>
            <Button type="submit" variant="outline" disabled={savingPw}>
              {savingPw ? "Updating..." : "Update password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {user.role !== "ADMIN" && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-danger">Delete Account</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              Permanently deactivate your account and anonymize your personal data.
              Financial booking records are retained for compliance.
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

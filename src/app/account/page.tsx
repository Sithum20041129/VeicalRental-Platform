import { requirePageAuth } from "@/server/auth/requireRole";
import { AccountClient } from "@/components/account/account-client";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requirePageAuth("/account");

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-heading text-3xl font-extrabold text-ink">
          Account Settings
        </h1>
        <p className="mt-1 text-slate-600">
          Manage your profile, driving licence, and security preferences.
        </p>
      </div>

      <AccountClient
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          emailVerifiedAt: user.emailVerifiedAt
            ? user.emailVerifiedAt.toISOString()
            : null,
          mustChangePassword: user.mustChangePassword,
          licenseNumber: user.licenseNumber,
          licensePhotoUrl: user.licensePhotoUrl,
          role: user.role,
        }}
      />
    </div>
  );
}

import { requirePageAuth } from "@/server/auth/requireRole";
import { AccountClient } from "@/components/account/account-client";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requirePageAuth("/account");

  return (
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
  );
}

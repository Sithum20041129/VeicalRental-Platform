import { requirePageRole } from "@/server/auth/requireRole";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePageRole(["ADMIN"], "/admin");

  return (
    <div className="w-full px-4 py-6 sm:px-6 lg:px-8">{children}</div>
  );
}

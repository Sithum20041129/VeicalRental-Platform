"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, UserPlus } from "lucide-react";
import type { Role } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import {
  findUsersByEmailAction,
  promoteToDriverAction,
} from "@/server/actions/admin";

interface FoundUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: Date | string;
  _count: { bookings: number };
  driverProfile: {
    id: string;
    isRemoved: boolean;
    isProfileComplete: boolean;
  } | null;
}

export function UserLookupClient({
  initialUsers,
}: {
  initialUsers: FoundUser[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [query, setQuery] = React.useState("");
  const [users, setUsers] = React.useState<FoundUser[]>(initialUsers);
  const [searching, setSearching] = React.useState(false);
  const [promoteTarget, setPromoteTarget] = React.useState<FoundUser | null>(
    null
  );
  const [promoting, setPromoting] = React.useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    try {
      const results = await findUsersByEmailAction(query);
      setUsers(results);
    } finally {
      setSearching(false);
    }
  }

  async function handlePromote() {
    if (!promoteTarget) return;
    setPromoting(true);
    const res = await promoteToDriverAction(promoteTarget.id);
    setPromoting(false);
    if (res.ok) {
      toast(`${promoteTarget.name} promoted to Driver!`, "success");
      setPromoteTarget(null);
      if (query.trim()) {
        const refreshed = await findUsersByEmailAction(query);
        setUsers(refreshed);
      } else {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === promoteTarget.id ? { ...u, role: "DRIVER" } : u
          )
        );
      }
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSearch} className="flex gap-2 max-w-xl">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search user by email (exact or partial)..."
        />
        <Button type="submit" variant="primary" disabled={searching}>
          <Search className="h-4 w-4" />
          {searching ? "Searching..." : "Find user"}
        </Button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {users.map((u) => (
          <Card key={u.id}>
            <CardContent className="pt-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-heading text-lg font-bold text-ink">
                    {u.name}
                  </h3>
                  <p className="text-sm text-slate-600">{u.email}</p>
                  {u.phone && (
                    <p className="text-xs text-slate-500">{u.phone}</p>
                  )}
                </div>
                <Badge
                  tone={
                    u.role === "ADMIN"
                      ? "blue"
                      : u.role === "DRIVER"
                      ? "green"
                      : "neutral"
                  }
                >
                  {u.role}
                </Badge>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-slate-500">
                <span>
                  Joined {new Date(u.createdAt).toLocaleDateString()} ·{" "}
                  {u._count.bookings} booking(s)
                </span>
                {u.role === "CUSTOMER" && (
                  <Button
                    type="button"
                    variant="cta"
                    size="sm"
                    onClick={() => setPromoteTarget(u)}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Promote to Driver
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(promoteTarget)}
        onOpenChange={(o) => !o && setPromoteTarget(null)}
        title={`Promote ${promoteTarget?.name ?? ""} to Driver?`}
        description="They will immediately gain access to the Driver Portal and 4-step onboarding wizard, and an email with instructions will be sent."
        confirmLabel="Promote to Driver"
        confirmVariant="cta"
        loading={promoting}
        onConfirm={handlePromote}
      />
    </div>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { OfferedService } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CityCombobox, type CityOption } from "@/components/ui/city-combobox";
import { ImageUploader } from "@/components/ui/image-uploader";
import { useToast } from "@/components/ui/toast";
import { updateDriverProfileAction } from "@/server/actions/driver";

export function EditDriverProfileForm({
  cities,
  initial,
}: {
  cities: CityOption[];
  initial: {
    displayName: string;
    age: number;
    yearsExperience: number;
    bio: string;
    photoUrl: string;
    homeCityId: string;
    serviceCityIds: string[];
    offeredService: OfferedService;
  };
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [displayName, setDisplayName] = React.useState(initial.displayName);
  const [age, setAge] = React.useState(String(initial.age));
  const [yearsExperience, setYearsExperience] = React.useState(
    String(initial.yearsExperience)
  );
  const [bio, setBio] = React.useState(initial.bio);
  const [photoUrl, setPhotoUrl] = React.useState(initial.photoUrl);
  const [homeCityId, setHomeCityId] = React.useState(initial.homeCityId);
  const [serviceCityIds, setServiceCityIds] = React.useState(
    initial.serviceCityIds
  );
  const [offeredService, setOfferedService] = React.useState<OfferedService>(
    initial.offeredService
  );
  const [saving, setSaving] = React.useState(false);

  function toggleCity(id: string) {
    if (id === homeCityId) return;
    setServiceCityIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateDriverProfileAction({
      displayName,
      age: Number(age),
      yearsExperience: Number(yearsExperience),
      bio,
      photoUrl,
      homeCityId,
      serviceCityIds: Array.from(new Set([homeCityId, ...serviceCityIds])),
      offeredService,
    });
    setSaving(false);
    if (res.ok) {
      toast("Driver profile updated (existing bookings unchanged)", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Driver Profile &amp; Operating Cities</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Display name
              </label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Age</label>
              <Input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Experience (yrs)
              </label>
              <Input
                type="number"
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">Bio</label>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              required
            />
          </div>

          <ImageUploader
            kind="profile"
            single
            label="Profile photo"
            value={photoUrl ? [photoUrl] : []}
            onChange={(urls) => setPhotoUrl(urls[0] ?? "")}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Home city
              </label>
              <CityCombobox
                cities={cities}
                value={homeCityId}
                onChange={(val) => {
                  setHomeCityId(val);
                  setServiceCityIds((prev) => Array.from(new Set([val, ...prev])));
                }}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Service offering
              </label>
              <Select
                value={offeredService}
                onChange={(e) =>
                  setOfferedService(e.target.value as OfferedService)
                }
              >
                <option value="WITH_DRIVER">Only with me driving</option>
                <option value="WITHOUT_DRIVER">Only self-drive rental</option>
                <option value="BOTH">Both (With Driver &amp; Self-Drive)</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Operating cities
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {cities.map((c) => {
                const checked =
                  c.id === homeCityId || serviceCityIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                      checked
                        ? "border-primary bg-blue-50 text-primary"
                        : "border-border bg-white"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={c.id === homeCityId}
                      onChange={() => toggleCity(c.id)}
                    />
                    <span>{c.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <Button type="submit" variant="cta" disabled={saving}>
            {saving ? "Saving..." : "Save profile changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

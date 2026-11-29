import { PrismaClient, ServiceType, VehicleType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { addDays, addHours } from "date-fns";

const prisma = new PrismaClient();

const CITIES = [
  { name: "Colombo", slug: "colombo", region: "Western", lat: 6.9271, lng: 79.8612 },
  { name: "Kandy", slug: "kandy", region: "Central", lat: 7.2906, lng: 80.6337 },
  { name: "Galle", slug: "galle", region: "Southern", lat: 6.0535, lng: 80.221 },
  { name: "Negombo", slug: "negombo", region: "Western", lat: 7.2008, lng: 79.8737 },
  { name: "Ella", slug: "ella", region: "Uva", lat: 6.8667, lng: 81.0466 },
  { name: "Sigiriya", slug: "sigiriya", region: "Central", lat: 7.957, lng: 80.7603 },
  { name: "Nuwara Eliya", slug: "nuwara-eliya", region: "Central", lat: 6.9497, lng: 80.7891 },
  { name: "Jaffna", slug: "jaffna", region: "Northern", lat: 9.6615, lng: 80.0255 },
  { name: "Bentota", slug: "bentota", region: "Southern", lat: 6.4216, lng: 79.9979 },
  { name: "Trincomalee", slug: "trincomalee", region: "Eastern", lat: 8.5874, lng: 81.2152 },
  { name: "Anuradhapura", slug: "anuradhapura", region: "North Central", lat: 8.3114, lng: 80.4037 },
  { name: "Matara", slug: "matara", region: "Southern", lat: 5.9549, lng: 80.555 },
  { name: "Mirissa", slug: "mirissa", region: "Southern", lat: 5.9483, lng: 80.4716 },
  { name: "Dambulla", slug: "dambulla", region: "Central", lat: 7.8742, lng: 80.6511 },
];

const GLOBAL_PRICING: Array<{
  vehicleType: VehicleType;
  serviceType: ServiceType;
  hourlyRate: string;
  dailyRate: string;
}> = [
  { vehicleType: "COMPACT", serviceType: "WITHOUT_DRIVER", hourlyRate: "1100.00", dailyRate: "8500.00" },
  { vehicleType: "COMPACT", serviceType: "WITH_DRIVER", hourlyRate: "1500.00", dailyRate: "12000.00" },
  { vehicleType: "SEDAN", serviceType: "WITHOUT_DRIVER", hourlyRate: "1500.00", dailyRate: "12000.00" },
  { vehicleType: "SEDAN", serviceType: "WITH_DRIVER", hourlyRate: "2100.00", dailyRate: "16500.00" },
  { vehicleType: "SUV", serviceType: "WITHOUT_DRIVER", hourlyRate: "2500.00", dailyRate: "20000.00" },
  { vehicleType: "SUV", serviceType: "WITH_DRIVER", hourlyRate: "3200.00", dailyRate: "26000.00" },
  { vehicleType: "VAN", serviceType: "WITHOUT_DRIVER", hourlyRate: "2300.00", dailyRate: "18000.00" },
  { vehicleType: "VAN", serviceType: "WITH_DRIVER", hourlyRate: "3000.00", dailyRate: "24000.00" },
  { vehicleType: "LUXURY", serviceType: "WITHOUT_DRIVER", hourlyRate: "4000.00", dailyRate: "32000.00" },
  { vehicleType: "LUXURY", serviceType: "WITH_DRIVER", hourlyRate: "5000.00", dailyRate: "40000.00" },
  { vehicleType: "MINI_BUS", serviceType: "WITHOUT_DRIVER", hourlyRate: "3800.00", dailyRate: "30000.00" },
  { vehicleType: "MINI_BUS", serviceType: "WITH_DRIVER", hourlyRate: "4800.00", dailyRate: "38000.00" },
];

async function main() {
  console.log("Seeding RideFlow database...");

  // 1. Settings
  const defaultSettings: Record<string, unknown> = {
    bufferHours: 2,
    minLeadTimeHours: 2,
    maxTripDays: 30,
    cancellationWindowHours: 24,
    commissionRate: 0,
    currency: "LKR",
    timezone: "Asia/Colombo",
    requireLicenseForSelfDrive: true,
    guardrailPercent: 50,
    contactEmail: "bookings@rideflow.lk",
    contactPhone: "+94 11 234 5678",
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.setting.upsert({
      where: { key },
      update: {},
      create: { key, value: value as never },
    });
  }

  // 2. Cities
  const cityMap = new Map<string, string>();
  for (const city of CITIES) {
    const row = await prisma.city.upsert({
      where: { slug: city.slug },
      update: { name: city.name, region: city.region, lat: city.lat, lng: city.lng },
      create: city,
    });
    cityMap.set(city.slug, row.id);
  }

  // 3. Global Pricing
  for (const row of GLOBAL_PRICING) {
    await prisma.globalPricing.upsert({
      where: {
        vehicleType_serviceType: {
          vehicleType: row.vehicleType,
          serviceType: row.serviceType,
        },
      },
      update: {},
      create: row,
    });
  }

  // 4. Admin account
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? "admin@rideflow.lk").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "AdminPassword123!";
  const adminHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: "Ruwan Perera",
      phone: "+94 77 100 0001",
      passwordHash: adminHash,
      role: "ADMIN",
      emailVerifiedAt: new Date(),
      mustChangePassword: true,
    },
  });

  // 5. Sample Customer
  const customerHash = await bcrypt.hash("Customer123!", 12);
  const customer = await prisma.user.upsert({
    where: { email: "nimali@example.lk" },
    update: {},
    create: {
      email: "nimali@example.lk",
      name: "Nimali Fernando",
      phone: "+94 77 234 5678",
      passwordHash: customerHash,
      role: "CUSTOMER",
      emailVerifiedAt: new Date(),
      licenseNumber: "B2948102",
      licensePhotoUrl: "/images/vehicles/license-sample.svg",
    },
  });

  // 6. Sample Drivers & Vehicles
  const driverHash = await bcrypt.hash("Driver123!", 12);

  const sampleDrivers = [
    {
      email: "kamal@rideflow.lk",
      name: "Kamal Jayawardena",
      phone: "+94 77 301 1122",
      displayName: "Kamal Jayawardena",
      age: 45,
      yearsExperience: 12,
      bio: "Experienced chauffeur specializing in cultural triangle, hill country, and airport transfers across Sri Lanka. Fluent in English and Sinhala.",
      photoUrl: "/images/drivers/driver-1.svg",
      homeCitySlug: "colombo",
      serviceCitySlugs: ["colombo", "negombo", "kandy", "galle", "bentota", "ella", "sigiriya"],
      vehicle: {
        slug: "2022-toyota-kdh-van-colombo-a1b2c3",
        make: "Toyota",
        model: "HiAce KDH",
        year: 2022,
        vehicleType: "VAN" as VehicleType,
        licensePlate: "WP-PH-4821",
        seats: 9,
        transmission: "Automatic",
        hasAC: true,
        kmPerLiter: 11.5,
        offeredService: "WITH_DRIVER" as const,
        description:
          "Spacious high-roof 9-seater touring van with dual-zone A/C, reclining captain seats, and generous luggage capacity for family or group tours.",
        conditions:
          "Full tank at start. No smoking inside the cabin. Driver accommodation included on multi-day outstation trips.",
        photos: [
          "/images/vehicles/van-1.svg",
          "/images/vehicles/van-2.svg",
          "/images/vehicles/interior-1.svg",
          "/images/vehicles/van-1.svg",
        ],
      },
    },
    {
      email: "dilshan@rideflow.lk",
      name: "Dilshan Silva",
      phone: "+94 71 442 8899",
      displayName: "Dilshan Silva",
      age: 36,
      yearsExperience: 9,
      bio: "Friendly, punctual driver offering clean hybrid sedans for both self-drive renters and chauffeured business or leisure trips.",
      photoUrl: "/images/drivers/driver-2.svg",
      homeCitySlug: "colombo",
      serviceCitySlugs: ["colombo", "negombo", "galle", "kandy", "bentota", "matara"],
      vehicle: {
        slug: "2023-toyota-prius-colombo-d4e5f6",
        make: "Toyota",
        model: "Prius",
        year: 2023,
        vehicleType: "SEDAN" as VehicleType,
        licensePlate: "WP-CBD-9104",
        seats: 5,
        transmission: "Automatic",
        hasAC: true,
        kmPerLiter: 22.0,
        offeredService: "BOTH" as const,
        description:
          "Fuel-efficient 2023 Toyota Prius hybrid sedan with Apple CarPlay, reverse camera, and whisper-quiet cabin ideal for coastal and highway drives.",
        conditions:
          "Valid driving licence required for self-drive. Return with the same fuel level. Standard insurance included.",
        photos: [
          "/images/vehicles/sedan-1.svg",
          "/images/vehicles/sedan-2.svg",
          "/images/vehicles/interior-1.svg",
          "/images/vehicles/sedan-1.svg",
        ],
      },
    },
    {
      email: "suresh@rideflow.lk",
      name: "Suresh Kumar",
      phone: "+94 76 550 3311",
      displayName: "Suresh Kumar",
      age: 41,
      yearsExperience: 14,
      bio: "Mountain and wildlife route specialist based in Kandy. Safe, smooth driving through Ella, Nuwara Eliya, and Sigiriya.",
      photoUrl: "/images/drivers/driver-3.svg",
      homeCitySlug: "kandy",
      serviceCitySlugs: ["kandy", "ella", "nuwara-eliya", "sigiriya", "dambulla", "colombo"],
      vehicle: {
        slug: "2021-mitsubishi-montero-kandy-g7h8i9",
        make: "Mitsubishi",
        model: "Montero Sport",
        year: 2021,
        vehicleType: "SUV" as VehicleType,
        licensePlate: "CP-CAP-7730",
        seats: 7,
        transmission: "Automatic",
        hasAC: true,
        kmPerLiter: 10.5,
        offeredService: "BOTH" as const,
        description:
          "Comfortable 4x4 7-seater SUV built for hill-country roads and long Sri Lankan road trips, featuring leather seats and rear climate control.",
        conditions:
          "Self-drive renters must be 23+ with a valid licence. No off-road racing. Pets allowed in carriers with prior note.",
        photos: [
          "/images/vehicles/suv-1.svg",
          "/images/vehicles/suv-2.svg",
          "/images/vehicles/interior-1.svg",
          "/images/vehicles/suv-1.svg",
        ],
      },
    },
    {
      email: "kasun@rideflow.lk",
      name: "Kasun Bandara",
      phone: "+94 77 889 2210",
      displayName: "Kasun Bandara",
      age: 32,
      yearsExperience: 6,
      bio: "Galle and southern coast specialist providing reliable compact cars for independent travellers and beach hoppers.",
      photoUrl: "/images/drivers/driver-4.svg",
      homeCitySlug: "galle",
      serviceCitySlugs: ["galle", "mirissa", "matara", "bentota", "colombo"],
      vehicle: {
        slug: "2023-suzuki-swift-galle-j1k2l3",
        make: "Suzuki",
        model: "Swift",
        year: 2023,
        vehicleType: "COMPACT" as VehicleType,
        licensePlate: "SP-CBI-3382",
        seats: 5,
        transmission: "Automatic",
        hasAC: true,
        kmPerLiter: 19.5,
        offeredService: "WITHOUT_DRIVER" as const,
        description:
          "Nimble, easy-to-park 2023 Suzuki Swift with crisp A/C and Bluetooth audio. Perfect for coastal towns and city errands.",
        conditions:
          "Self-drive only. Driving licence photo required before confirmation. Refundable security deposit arranged at pickup.",
        photos: [
          "/images/vehicles/compact-1.svg",
          "/images/vehicles/compact-2.svg",
          "/images/vehicles/interior-1.svg",
          "/images/vehicles/compact-1.svg",
        ],
      },
    },
    {
      email: "rohan@rideflow.lk",
      name: "Rohan Wijesinghe",
      phone: "+94 77 990 4567",
      displayName: "Rohan Wijesinghe",
      age: 48,
      yearsExperience: 18,
      bio: "Executive chauffeur with 18 years serving corporate guests, diplomats, and luxury resort transfers out of Colombo.",
      photoUrl: "/images/drivers/driver-1.svg",
      homeCitySlug: "colombo",
      serviceCitySlugs: ["colombo", "negombo", "bentota", "galle", "kandy"],
      vehicle: {
        slug: "2024-mercedes-e200-colombo-m4n5o6",
        make: "Mercedes-Benz",
        model: "E200 AMG Line",
        year: 2024,
        vehicleType: "LUXURY" as VehicleType,
        licensePlate: "WP-CBY-0018",
        seats: 5,
        transmission: "Automatic",
        hasAC: true,
        kmPerLiter: 13.5,
        offeredService: "WITH_DRIVER" as const,
        description:
          "Flagship executive sedan with ambient lighting, plush leather interior, bottled water, and Wi-Fi hotspot for VIP airport and city travel.",
        conditions:
          "Chauffeur-driven only. Smart-casual dress code by driver guaranteed. Wait time grace period of 45 minutes for airport pickups.",
        photos: [
          "/images/vehicles/luxury-1.svg",
          "/images/vehicles/sedan-2.svg",
          "/images/vehicles/interior-1.svg",
          "/images/vehicles/luxury-1.svg",
        ],
      },
    },
    {
      email: "mahesh@rideflow.lk",
      name: "Mahesh Ratnayake",
      phone: "+94 77 612 7890",
      displayName: "Mahesh Ratnayake",
      age: 44,
      yearsExperience: 15,
      bio: "Group tour specialist operating island-wide coaches for weddings, corporate retreats, and multi-family holidays.",
      photoUrl: "/images/drivers/driver-2.svg",
      homeCitySlug: "negombo",
      serviceCitySlugs: ["negombo", "colombo", "kandy", "anuradhapura", "trincomalee", "jaffna", "sigiriya", "galle"],
      vehicle: {
        slug: "2022-toyota-coaster-negombo-p7q8r9",
        make: "Toyota",
        model: "Coaster",
        year: 2022,
        vehicleType: "MINI_BUS" as VehicleType,
        licensePlate: "WP-NA-6620",
        seats: 26,
        transmission: "Manual",
        hasAC: true,
        kmPerLiter: 7.5,
        offeredService: "WITH_DRIVER" as const,
        description:
          "26-seat air-conditioned Toyota Coaster mini-bus with PA microphone, overhead luggage racks, and wide panoramic windows for island tours.",
        conditions:
          "Chauffeur-driven only. Ideal for groups of 12–26 passengers. Please share your itinerary in booking notes.",
        photos: [
          "/images/vehicles/minibus-1.svg",
          "/images/vehicles/van-2.svg",
          "/images/vehicles/interior-1.svg",
          "/images/vehicles/minibus-1.svg",
        ],
      },
    },
  ];

  const createdVehicles: Array<{ id: string; driverProfileId: string }> = [];

  for (const d of sampleDrivers) {
    const user = await prisma.user.upsert({
      where: { email: d.email },
      update: {},
      create: {
        email: d.email,
        name: d.name,
        phone: d.phone,
        passwordHash: driverHash,
        role: "DRIVER",
        emailVerifiedAt: new Date(),
      },
    });

    const homeCityId = cityMap.get(d.homeCitySlug)!;
    const profile = await prisma.driverProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        displayName: d.displayName,
        age: d.age,
        yearsExperience: d.yearsExperience,
        bio: d.bio,
        photoUrl: d.photoUrl,
        homeCityId,
        onboardingStep: 4,
        isProfileComplete: true,
      },
    });

    for (const cSlug of d.serviceCitySlugs) {
      const cityId = cityMap.get(cSlug);
      if (!cityId) continue;
      await prisma.driverServiceCity.upsert({
        where: {
          driverProfileId_cityId: {
            driverProfileId: profile.id,
            cityId,
          },
        },
        update: {},
        create: {
          driverProfileId: profile.id,
          cityId,
        },
      });
    }

    const vehicle = await prisma.vehicle.upsert({
      where: { slug: d.vehicle.slug },
      update: {},
      create: {
        driverProfileId: profile.id,
        slug: d.vehicle.slug,
        make: d.vehicle.make,
        model: d.vehicle.model,
        year: d.vehicle.year,
        vehicleType: d.vehicle.vehicleType,
        licensePlate: d.vehicle.licensePlate,
        seats: d.vehicle.seats,
        transmission: d.vehicle.transmission,
        hasAC: d.vehicle.hasAC,
        kmPerLiter: d.vehicle.kmPerLiter,
        offeredService: d.vehicle.offeredService,
        description: d.vehicle.description,
        conditions: d.vehicle.conditions,
        photos: d.vehicle.photos,
        isListed: true,
      },
    });

    createdVehicles.push({ id: vehicle.id, driverProfileId: profile.id });
  }

  // Add 1 DriverPricing override and 1 pending PricingRequest for realistic admin demo
  if (createdVehicles[0]) {
    await prisma.driverPricing.upsert({
      where: {
        vehicleId_serviceType: {
          vehicleId: createdVehicles[0].id,
          serviceType: "WITH_DRIVER",
        },
      },
      update: {},
      create: {
        vehicleId: createdVehicles[0].id,
        serviceType: "WITH_DRIVER",
        hourlyRate: "3200.00",
        dailyRate: "25500.00",
        setBy: "DRIVER",
      },
    });
  }

  if (createdVehicles[1]) {
    const existingReq = await prisma.pricingRequest.findFirst({
      where: { vehicleId: createdVehicles[1].id, status: "PENDING" },
    });
    if (!existingReq) {
      await prisma.pricingRequest.create({
        data: {
          vehicleId: createdVehicles[1].id,
          serviceType: "WITH_DRIVER",
          hourlyRate: "2400.00",
          dailyRate: "18500.00",
          status: "PENDING",
        },
      });
    }
  }

  // Create a sequence & sample bookings if none exist
  await prisma.$executeRaw`CREATE SEQUENCE IF NOT EXISTS booking_number_seq START WITH 1 INCREMENT BY 1`;
  const existingBookingCount = await prisma.booking.count();
  if (existingBookingCount === 0 && createdVehicles[0] && createdVehicles[1]) {
    const colomboId = cityMap.get("colombo")!;
    const kandyId = cityMap.get("kandy")!;
    const galleId = cityMap.get("galle")!;

    const now = new Date();
    const pastStart = addDays(now, -5);
    const pastEnd = addDays(now, -3);
    const futureStart = addDays(now, 3);
    const futureEnd = addDays(now, 5);

    await prisma.booking.create({
      data: {
        bookingNumber: "BK-2026-000001",
        customerId: customer.id,
        vehicleId: createdVehicles[0].id,
        driverProfileId: createdVehicles[0].driverProfileId,
        serviceType: "WITH_DRIVER",
        startCityId: colomboId,
        endCityId: kandyId,
        startTime: pastStart,
        endTime: pastEnd,
        blockedUntil: addHours(pastEnd, 2),
        billableDays: 2,
        billableHours: 0,
        appliedDailyRate: "25500.00",
        appliedHourlyRate: "3200.00",
        rateSource: "DRIVER",
        totalPrice: "51000.00",
        currency: "LKR",
        commissionRate: "0.0000",
        commissionAmount: "0.00",
        status: "COMPLETED",
        paymentStatus: "PAID",
        startedAt: pastStart,
        completedAt: pastEnd,
      },
    });

    await prisma.booking.create({
      data: {
        bookingNumber: "BK-2026-000002",
        customerId: customer.id,
        vehicleId: createdVehicles[1].id,
        driverProfileId: createdVehicles[1].driverProfileId,
        serviceType: "WITHOUT_DRIVER",
        startCityId: colomboId,
        endCityId: galleId,
        startTime: futureStart,
        endTime: futureEnd,
        blockedUntil: addHours(futureEnd, 2),
        billableDays: 2,
        billableHours: 0,
        appliedDailyRate: "12000.00",
        appliedHourlyRate: "1500.00",
        rateSource: "GLOBAL",
        totalPrice: "24000.00",
        currency: "LKR",
        commissionRate: "0.0000",
        commissionAmount: "0.00",
        status: "CONFIRMED",
        paymentStatus: "UNPAID",
        customerNote: "Picking up around 9 AM near Galle Face.",
      },
    });

    await prisma.$executeRaw`SELECT setval('booking_number_seq', 2, true)`;
  }

  console.log("Seed completed successfully!");
  console.log(`Admin login: ${adminEmail} / ${adminPassword}`);
  console.log("Customer demo: nimali@example.lk / Customer123!");
  console.log("Driver demo: kamal@rideflow.lk / Driver123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

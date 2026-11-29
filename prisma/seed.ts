import {
  BookingStatus,
  OfferedService,
  PrismaClient,
  RequestStatus,
  Role,
  ServiceType,
  VehicleType,
} from "@prisma/client";
import { addHours } from "date-fns";

const prisma = new PrismaClient();

const CITIES = [
  { name: "Colombo", slug: "colombo", region: "Western", lat: 6.9271, lng: 79.8612 },
  { name: "Kandy", slug: "kandy", region: "Central", lat: 7.2906, lng: 80.6337 },
  { name: "Galle", slug: "galle", region: "Southern", lat: 6.0535, lng: 80.221 },
  { name: "Negombo", slug: "negombo", region: "Western", lat: 7.2008, lng: 79.8737 },
  { name: "Bentota", slug: "bentota", region: "Southern", lat: 6.4216, lng: 79.9979 },
  { name: "Ella", slug: "ella", region: "Uva", lat: 6.8667, lng: 81.0466 },
  { name: "Nuwara Eliya", slug: "nuwara-eliya", region: "Central", lat: 6.9497, lng: 80.7891 },
  { name: "Sigiriya", slug: "sigiriya", region: "Central", lat: 7.957, lng: 80.7603 },
  { name: "Yala", slug: "yala", region: "Southern", lat: 6.3728, lng: 81.5169 },
  { name: "Hambantota", slug: "hambantota", region: "Southern", lat: 6.1429, lng: 81.1212 },
  { name: "Jaffna", slug: "jaffna", region: "Northern", lat: 9.6615, lng: 80.0255 },
  { name: "Trincomalee", slug: "trincomalee", region: "Eastern", lat: 8.5874, lng: 81.2152 },
  { name: "Anuradhapura", slug: "anuradhapura", region: "North Central", lat: 8.3114, lng: 80.4037 },
  { name: "Matara", slug: "matara", region: "Southern", lat: 5.9549, lng: 80.555 },
];

async function main() {
  console.log("Starting database purge and seeding...");

  // 1. Clean existing records in foreign-key safe order
  await prisma.emailLog.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.vehicleBlock.deleteMany();
  await prisma.pricingRequest.deleteMany();
  await prisma.driverPricing.deleteMany();
  await prisma.globalPricing.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.driverServiceCity.deleteMany();
  await prisma.driverProfile.deleteMany();
  await prisma.emailVerificationToken.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.user.deleteMany();

  console.log("Database cleared.");

  // Placeholder string (no password hashing; Clerk auth planned later)
  const placeholderPassword = "Password@123";

  // 1b. Settings
  const defaultSettings: Record<string, unknown> = {
    bufferHours: 2,
    minLeadTimeHours: 2,
    maxTripDays: 30,
    cancellationWindowHours: 24,
    commissionRate: 0,
    currency: "USD",
    timezone: "Asia/Colombo",
    requireLicenseForSelfDrive: true,
    guardrailPercent: 50,
    contactEmail: "admin@rideflow.com",
    contactPhone: "+94771234567",
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.setting.upsert({
      where: { key },
      update: { value: value as never },
      create: { key, value: value as never },
    });
  }

  // 1c. Cities
  const cityMap = new Map<string, string>();
  for (const city of CITIES) {
    const row = await prisma.city.upsert({
      where: { slug: city.slug },
      update: { name: city.name, region: city.region, lat: city.lat, lng: city.lng, isActive: true },
      create: city,
    });
    cityMap.set(city.slug, row.id);
  }
  const cityId = (slug: string) => {
    const id = cityMap.get(slug);
    if (!id) throw new Error(`Missing city slug: ${slug}`);
    return id;
  };

  // 2. Global Pricing Matrix (VehicleType x ServiceType)
  console.log("Seeding Global Pricing Matrix...");
  const pricingMatrix = [
    { vehicleType: VehicleType.COMPACT, serviceType: ServiceType.WITHOUT_DRIVER, hourly: "3.50", daily: "30.00" },
    { vehicleType: VehicleType.COMPACT, serviceType: ServiceType.WITH_DRIVER, hourly: "5.00", daily: "45.00" },
    { vehicleType: VehicleType.SEDAN, serviceType: ServiceType.WITHOUT_DRIVER, hourly: "5.00", daily: "45.00" },
    { vehicleType: VehicleType.SEDAN, serviceType: ServiceType.WITH_DRIVER, hourly: "7.00", daily: "65.00" },
    { vehicleType: VehicleType.SUV, serviceType: ServiceType.WITHOUT_DRIVER, hourly: "8.00", daily: "75.00" },
    { vehicleType: VehicleType.SUV, serviceType: ServiceType.WITH_DRIVER, hourly: "11.00", daily: "100.00" },
    { vehicleType: VehicleType.VAN, serviceType: ServiceType.WITHOUT_DRIVER, hourly: "9.00", daily: "85.00" },
    { vehicleType: VehicleType.VAN, serviceType: ServiceType.WITH_DRIVER, hourly: "12.00", daily: "110.00" },
    { vehicleType: VehicleType.LUXURY, serviceType: ServiceType.WITHOUT_DRIVER, hourly: "18.00", daily: "160.00" },
    { vehicleType: VehicleType.LUXURY, serviceType: ServiceType.WITH_DRIVER, hourly: "22.00", daily: "200.00" },
    { vehicleType: VehicleType.MINI_BUS, serviceType: ServiceType.WITH_DRIVER, hourly: "25.00", daily: "230.00" },
  ];

  for (const price of pricingMatrix) {
    await prisma.globalPricing.create({
      data: {
        vehicleType: price.vehicleType,
        serviceType: price.serviceType,
        hourlyRate: price.hourly,
        dailyRate: price.daily,
      },
    });
  }

  // 3. Seed Platform Admin
  console.log("Seeding Admin...");
  const adminUser = await prisma.user.create({
    data: {
      email: "admin@rideflow.com",
      name: "Ruwan Wickramasinghe (Owner)",
      phone: "+94771234567",
      passwordHash: placeholderPassword,
      role: Role.ADMIN,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  // 4. Seed Customers
  console.log("Seeding Customers...");
  const customer1 = await prisma.user.create({
    data: {
      email: "nimali.customer@gmail.com",
      name: "Nimali Fernando",
      phone: "+94719876543",
      passwordHash: placeholderPassword,
      role: Role.CUSTOMER,
      isActive: true,
      emailVerifiedAt: new Date(),
      licenseNumber: "B2948102",
      licensePhotoUrl: "/images/vehicles/license-sample.svg",
    },
  });

  const customer2 = await prisma.user.create({
    data: {
      email: "john.tourist@gmail.com",
      name: "John Miller",
      phone: "+447911123456",
      passwordHash: placeholderPassword,
      role: Role.CUSTOMER,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  // 5. Seed Drivers & Complete Vehicle Profiles with Real Automotive Photos
  console.log("Seeding Drivers & Vehicles...");

  // Helper to attach serviceCities
  async function attachCities(driverProfileId: string, slugs: string[]) {
    await prisma.driverServiceCity.createMany({
      data: slugs.map((slug) => ({
        driverProfileId,
        cityId: cityId(slug),
      })),
    });
  }

  // DRIVER 1: Kamal Perera - Sedan (Both With/Without Driver)
  const driverUser1 = await prisma.user.create({
    data: {
      email: "kamal.driver@gmail.com",
      name: "Kamal Perera",
      phone: "+94772345678",
      passwordHash: placeholderPassword,
      role: Role.DRIVER,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  const driverProfile1 = await prisma.driverProfile.create({
    data: {
      userId: driverUser1.id,
      displayName: "Kamal Perera",
      age: 42,
      yearsExperience: 14,
      bio: "Former luxury hotel chauffeur. Fluent in English and Sinhala. Safe, punctual, and well-versed in central & southern travel routes.",
      photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80",
      homeCityId: cityId("colombo"),
      onboardingStep: 4,
      isProfileComplete: true,
      isRemoved: false,
    },
  });
  await attachCities(driverProfile1.id, ["colombo", "kandy", "galle", "negombo", "bentota"]);

  const vehicleSedan = await prisma.vehicle.create({
    data: {
      driverProfileId: driverProfile1.id,
      slug: "toyota-premio-2021-colombo-wp-cae-1029",
      make: "Toyota",
      model: "Premio F-Superior",
      year: 2021,
      vehicleType: VehicleType.SEDAN,
      licensePlate: "WP CAE-1029",
      seats: 4,
      transmission: "Automatic",
      hasAC: true,
      kmPerLiter: 15.5,
      conditions:
        "Dual-zone climate control A/C. Max 150 km per day included for self-drive. Clean interior, non-smoking vehicle. Fuel policy: Full-to-Full. $100 refundable security deposit for self-drive.",
      description:
        "Pristine white Toyota Premio F-Superior. Highly comfortable executive sedan ideal for family airport transfers, business travel, and city-to-city touring. Fully serviced with brand-new tires.",
      offeredService: OfferedService.BOTH,
      isListed: true,
      photos: [
        "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1200&q=80",
      ],
    },
  });

  // DRIVER 2: Sunil Jayasuriya - Van (ONLY With Driver)
  const driverUser2 = await prisma.user.create({
    data: {
      email: "sunil.van@gmail.com",
      name: "Sunil Jayasuriya",
      phone: "+94773456789",
      passwordHash: placeholderPassword,
      role: Role.DRIVER,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  const driverProfile2 = await prisma.driverProfile.create({
    data: {
      userId: driverUser2.id,
      displayName: "Sunil Jayasuriya",
      age: 49,
      yearsExperience: 22,
      bio: "Certified tourist guide lecturer with 22 years of island-wide round-trip experience. Specialist in wildlife safaris, hill-country tours, and family holidays.",
      photoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80",
      homeCityId: cityId("negombo"),
      onboardingStep: 4,
      isProfileComplete: true,
      isRemoved: false,
    },
  });
  await attachCities(driverProfile2.id, [
    "colombo",
    "negombo",
    "kandy",
    "galle",
    "ella",
    "nuwara-eliya",
    "sigiriya",
    "yala",
  ]);

  const vehicleVan = await prisma.vehicle.create({
    data: {
      driverProfileId: driverProfile2.id,
      slug: "toyota-hiace-kdh-2019-negombo-wp-pd-8821",
      make: "Toyota",
      model: "HiAce KDH Super GL (High Roof)",
      year: 2019,
      vehicleType: VehicleType.VAN,
      licensePlate: "WP PD-8821",
      seats: 9,
      transmission: "Automatic",
      hasAC: true,
      kmPerLiter: 11.0,
      conditions:
        "Driver trip service ONLY (Owner does not allow self-drive). Dual A/C with line vents for every passenger row. Reclining velvet captain seats. Large rear luggage compartment for up to 8 large suitcases. Free onboard Wi-Fi & chilled bottled water included.",
      description:
        "Spacious and comfortable Toyota HiAce KDH Super GL. The preferred choice for foreign tourist groups, corporate delegations, and large families touring across Sri Lanka. Experienced driver provided.",
      offeredService: OfferedService.WITH_DRIVER,
      isListed: true,
      photos: [
        "https://images.unsplash.com/photo-1565043666747-69f6646db940?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1527786356703-4b100091cd2c?auto=format&fit=crop&w=1200&q=80",
      ],
    },
  });

  // DRIVER 3: Dinesh Chandimal - Compact (ONLY Without Driver / Self Drive)
  const driverUser3 = await prisma.user.create({
    data: {
      email: "dinesh.compact@gmail.com",
      name: "Dinesh Chandimal",
      phone: "+94774567890",
      passwordHash: placeholderPassword,
      role: Role.DRIVER,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  const driverProfile3 = await prisma.driverProfile.create({
    data: {
      userId: driverUser3.id,
      displayName: "Dinesh Chandimal",
      age: 29,
      yearsExperience: 6,
      bio: "Renting my well-maintained fuel-efficient hatchback for responsible daily and weekly commuters in Colombo.",
      photoUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=600&q=80",
      homeCityId: cityId("colombo"),
      onboardingStep: 4,
      isProfileComplete: true,
      isRemoved: false,
    },
  });
  await attachCities(driverProfile3.id, ["colombo", "negombo", "galle"]);

  const vehicleCompact = await prisma.vehicle.create({
    data: {
      driverProfileId: driverProfile3.id,
      slug: "suzuki-wagon-r-stingray-2022-colombo-wp-cbg-4432",
      make: "Suzuki",
      model: "Wagon R Stingray Hybrid",
      year: 2022,
      vehicleType: VehicleType.COMPACT,
      licensePlate: "WP CBG-4432",
      seats: 4,
      transmission: "Automatic",
      hasAC: true,
      kmPerLiter: 19.5,
      conditions:
        "Self-drive rental ONLY (Driver trip service not offered). Valid driver's license copy required before checkout. $50 refundable deposit upon collection. No smoking or pets inside.",
      description:
        "Ultra-economical Suzuki Stingray Hybrid with modern features like Head-Up Display (HUD), reverse camera, Apple CarPlay, and incredible 19.5 km/L fuel efficiency. Effortless to park anywhere in the city.",
      offeredService: OfferedService.WITHOUT_DRIVER,
      isListed: true,
      photos: [
        "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80",
      ],
    },
  });

  // DRIVER 4: Asanka Fernando - Luxury SUV (Both With/Without Driver)
  const driverUser4 = await prisma.user.create({
    data: {
      email: "asanka.suv@gmail.com",
      name: "Asanka Fernando",
      phone: "+94775678901",
      passwordHash: placeholderPassword,
      role: Role.DRIVER,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  const driverProfile4 = await prisma.driverProfile.create({
    data: {
      userId: driverUser4.id,
      displayName: "Asanka Fernando",
      age: 38,
      yearsExperience: 16,
      bio: "VIP protection certified driver. Providing executive SUV transit for business executives, foreign diplomats, and luxury travelers.",
      photoUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80",
      homeCityId: cityId("colombo"),
      onboardingStep: 4,
      isProfileComplete: true,
      isRemoved: false,
    },
  });
  await attachCities(driverProfile4.id, [
    "colombo",
    "kandy",
    "galle",
    "bentota",
    "nuwara-eliya",
    "hambantota",
  ]);

  const vehicleSUV = await prisma.vehicle.create({
    data: {
      driverProfileId: driverProfile4.id,
      slug: "toyota-land-cruiser-prado-tx-2020-colombo-wp-cbf-7007",
      make: "Toyota",
      model: "Land Cruiser Prado TX-L",
      year: 2020,
      vehicleType: VehicleType.SUV,
      licensePlate: "WP CBF-7007",
      seats: 7,
      transmission: "Automatic",
      hasAC: true,
      kmPerLiter: 9.8,
      conditions:
        "Premium 4WD SUV with sun-roof. Available both with professional VIP driver or self-drive. Full comprehensive VIP insurance with zero excess. Leather upholstery, cool-box in center console.",
      description:
        "Commanding presence and uncompromised luxury. The Toyota Prado TX-L conquers hill-country terrain with effortless comfort. Equipped with 7 leather seats, multi-terrain monitor, and sunroof.",
      offeredService: OfferedService.BOTH,
      isListed: true,
      photos: [
        "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80",
      ],
    },
  });

  // DRIVER 5: Anusha Senanayake - Luxury Sedan (With Driver)
  const driverUser5 = await prisma.user.create({
    data: {
      email: "anusha.luxury@gmail.com",
      name: "Anusha Senanayake",
      phone: "+94776789012",
      passwordHash: placeholderPassword,
      role: Role.DRIVER,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  const driverProfile5 = await prisma.driverProfile.create({
    data: {
      userId: driverUser5.id,
      displayName: "Anusha Senanayake",
      age: 35,
      yearsExperience: 10,
      bio: "Professional female chauffeur specialized in wedding car hires, luxury VIP events, and corporate delegations. Highly rated for courtesy and smooth driving.",
      photoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80",
      homeCityId: cityId("colombo"),
      onboardingStep: 4,
      isProfileComplete: true,
      isRemoved: false,
    },
  });
  await attachCities(driverProfile5.id, [
    "colombo",
    "negombo",
    "bentota",
    "galle",
    "kandy",
  ]);

  await prisma.vehicle.create({
    data: {
      driverProfileId: driverProfile5.id,
      slug: "mercedes-benz-e-class-e200-2022-colombo-wp-cba-5500",
      make: "Mercedes-Benz",
      model: "E-Class E200 AMG Line",
      year: 2022,
      vehicleType: VehicleType.LUXURY,
      licensePlate: "WP CBA-5500",
      seats: 4,
      transmission: "Automatic",
      hasAC: true,
      kmPerLiter: 12.0,
      conditions:
        "With driver only (Self-drive strictly prohibited). Professional suited chauffeur provided. Burmester surround audio system. Ambient interior lighting with 64 colors.",
      description:
        "The pinnacle of German luxury. Obsidian black Mercedes-Benz E-Class AMG Line. Ideal for executive airport transfers, weddings, and premium travel throughout Sri Lanka.",
      offeredService: OfferedService.WITH_DRIVER,
      isListed: true,
      photos: [
        "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80",
      ],
    },
  });

  // DRIVER 6: Inactive/Soft-Removed Driver
  const driverUser6 = await prisma.user.create({
    data: {
      email: "archived.driver@gmail.com",
      name: "Tissa Wijeratne (Former Driver)",
      phone: "+94770001122",
      passwordHash: placeholderPassword,
      role: Role.CUSTOMER,
      isActive: true,
      emailVerifiedAt: new Date(),
    },
  });

  const driverProfile6 = await prisma.driverProfile.create({
    data: {
      userId: driverUser6.id,
      displayName: "Tissa Wijeratne (Former Driver)",
      age: 55,
      yearsExperience: 25,
      bio: "Account deactivated by owner upon retirement.",
      homeCityId: cityId("galle"),
      onboardingStep: 4,
      isProfileComplete: true,
      isRemoved: true,
      removedAt: new Date(),
    },
  });
  await attachCities(driverProfile6.id, ["galle"]);

  const vehicleArchived = await prisma.vehicle.create({
    data: {
      driverProfileId: driverProfile6.id,
      slug: "nissan-caravan-2015-galle-sp-na-1200",
      make: "Nissan",
      model: "Caravan NV350",
      year: 2015,
      vehicleType: VehicleType.VAN,
      licensePlate: "SP NA-1200",
      seats: 10,
      transmission: "Manual",
      hasAC: true,
      kmPerLiter: 10.0,
      conditions: "Decommissioned vehicle.",
      description: "Past active vehicle now archived.",
      offeredService: OfferedService.WITH_DRIVER,
      isListed: false,
      photos: [
        "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1200&q=80",
      ],
    },
  });

  // 6. Seed Driver Custom Pricing & Pending Admin Approvals
  console.log("Seeding Custom Pricing Overrides & Requests...");

  await prisma.driverPricing.create({
    data: {
      vehicleId: vehicleSUV.id,
      serviceType: ServiceType.WITH_DRIVER,
      hourlyRate: "14.00",
      dailyRate: "125.00",
      setBy: Role.ADMIN,
    },
  });

  await prisma.pricingRequest.create({
    data: {
      vehicleId: vehicleSUV.id,
      serviceType: ServiceType.WITH_DRIVER,
      hourlyRate: "14.00",
      dailyRate: "125.00",
      status: RequestStatus.APPROVED,
      adminNote: "Approved due to premium vehicle condition and VIP chauffeur service.",
      reviewedAt: new Date(),
      reviewedById: adminUser.id,
    },
  });

  await prisma.pricingRequest.create({
    data: {
      vehicleId: vehicleSedan.id,
      serviceType: ServiceType.WITH_DRIVER,
      hourlyRate: "8.50",
      dailyRate: "75.00",
      status: RequestStatus.PENDING,
      adminNote: null,
      requestedAt: new Date(),
    },
  });

  // 7. Seed Realistic Bookings
  console.log("Seeding Trips & Booking Analytics Data...");

  const now = new Date();
  const pastDays = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const futureDays = (d: number, hoursOffset = 0) =>
    new Date(now.getTime() + d * 24 * 60 * 60 * 1000 + hoursOffset * 60 * 60 * 1000);

  const b1Start = futureDays(2, 9);
  const b1End = futureDays(4, 17);
  await prisma.booking.create({
    data: {
      bookingNumber: "BK-2025-0001",
      customerId: customer1.id,
      vehicleId: vehicleSedan.id,
      driverProfileId: driverProfile1.id,
      serviceType: ServiceType.WITH_DRIVER,
      startCityId: cityId("colombo"),
      endCityId: cityId("kandy"),
      startTime: b1Start,
      endTime: b1End,
      blockedUntil: addHours(b1End, 2),
      billableDays: 2,
      billableHours: 8,
      appliedDailyRate: "65.00",
      appliedHourlyRate: "7.00",
      rateSource: "GLOBAL",
      totalPrice: "186.00",
      currency: "USD",
      status: BookingStatus.CONFIRMED,
    },
  });

  const b2Start = pastDays(1);
  const b2End = futureDays(1);
  await prisma.booking.create({
    data: {
      bookingNumber: "BK-2025-0002",
      customerId: customer2.id,
      vehicleId: vehicleVan.id,
      driverProfileId: driverProfile2.id,
      serviceType: ServiceType.WITH_DRIVER,
      startCityId: cityId("negombo"),
      endCityId: cityId("galle"),
      startTime: b2Start,
      endTime: b2End,
      blockedUntil: addHours(b2End, 2),
      billableDays: 2,
      billableHours: 0,
      appliedDailyRate: "110.00",
      appliedHourlyRate: "12.00",
      rateSource: "GLOBAL",
      totalPrice: "220.00",
      currency: "USD",
      status: BookingStatus.IN_PROGRESS,
      startedAt: b2Start,
    },
  });

  const b3Start = pastDays(10);
  const b3End = pastDays(7);
  await prisma.booking.create({
    data: {
      bookingNumber: "BK-2025-0003",
      customerId: customer1.id,
      vehicleId: vehicleSedan.id,
      driverProfileId: driverProfile1.id,
      serviceType: ServiceType.WITHOUT_DRIVER,
      startCityId: cityId("colombo"),
      endCityId: cityId("galle"),
      startTime: b3Start,
      endTime: b3End,
      blockedUntil: addHours(b3End, 2),
      billableDays: 3,
      billableHours: 0,
      appliedDailyRate: "45.00",
      appliedHourlyRate: "5.00",
      rateSource: "GLOBAL",
      totalPrice: "135.00",
      currency: "USD",
      status: BookingStatus.COMPLETED,
      paymentStatus: "PAID",
      startedAt: b3Start,
      completedAt: b3End,
    },
  });

  const b4Start = pastDays(20);
  const b4End = pastDays(15);
  await prisma.booking.create({
    data: {
      bookingNumber: "BK-2025-0004",
      customerId: customer2.id,
      vehicleId: vehicleVan.id,
      driverProfileId: driverProfile2.id,
      serviceType: ServiceType.WITH_DRIVER,
      startCityId: cityId("negombo"),
      endCityId: cityId("ella"),
      startTime: b4Start,
      endTime: b4End,
      blockedUntil: addHours(b4End, 2),
      billableDays: 5,
      billableHours: 0,
      appliedDailyRate: "110.00",
      appliedHourlyRate: "12.00",
      rateSource: "GLOBAL",
      totalPrice: "550.00",
      currency: "USD",
      status: BookingStatus.COMPLETED,
      paymentStatus: "PAID",
      startedAt: b4Start,
      completedAt: b4End,
    },
  });

  const b5Start = pastDays(45);
  const b5End = pastDays(43);
  await prisma.booking.create({
    data: {
      bookingNumber: "BK-2025-0005",
      customerId: customer1.id,
      vehicleId: vehicleArchived.id,
      driverProfileId: driverProfile6.id,
      serviceType: ServiceType.WITH_DRIVER,
      startCityId: cityId("galle"),
      endCityId: cityId("galle"),
      startTime: b5Start,
      endTime: b5End,
      blockedUntil: addHours(b5End, 2),
      billableDays: 2,
      billableHours: 0,
      appliedDailyRate: "90.00",
      appliedHourlyRate: "10.00",
      rateSource: "GLOBAL",
      totalPrice: "180.00",
      currency: "USD",
      status: BookingStatus.COMPLETED,
      paymentStatus: "PAID",
      startedAt: b5Start,
      completedAt: b5End,
    },
  });

  const b6Start = pastDays(5);
  const b6End = pastDays(4);
  await prisma.booking.create({
    data: {
      bookingNumber: "BK-2025-0006",
      customerId: customer1.id,
      vehicleId: vehicleCompact.id,
      driverProfileId: driverProfile3.id,
      serviceType: ServiceType.WITHOUT_DRIVER,
      startCityId: cityId("colombo"),
      endCityId: cityId("colombo"),
      startTime: b6Start,
      endTime: b6End,
      blockedUntil: addHours(b6End, 2),
      billableDays: 1,
      billableHours: 0,
      appliedDailyRate: "30.00",
      appliedHourlyRate: "3.50",
      rateSource: "GLOBAL",
      totalPrice: "30.00",
      currency: "USD",
      status: BookingStatus.CANCELLED,
      cancelledAt: pastDays(6),
      cancelledBy: Role.CUSTOMER,
      cancelReason: "Change of plans",
    },
  });

  await prisma.$executeRaw`CREATE SEQUENCE IF NOT EXISTS booking_number_seq START WITH 1 INCREMENT BY 1`;
  await prisma.$executeRaw`SELECT setval('booking_number_seq', 6, true)`;

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error while seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  console.log("🌱 Seeding BOOKLY demo data...");

  // ── Clean existing data ──
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.chatMessage.deleteMany(),
    prisma.chatThread.deleteMany(),
    prisma.consentLog.deleteMany(),
    prisma.review.deleteMany(),
    prisma.pageView.deleteMany(),
    prisma.pushSubscription.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.serviceResource.deleteMany(),
    prisma.resource.deleteMany(),
    prisma.serviceStaff.deleteMany(),
    prisma.service.deleteMany(),
    prisma.serviceCategory.deleteMany(),
    prisma.staff.deleteMany(),
    prisma.membership.deleteMany(),
    prisma.user.deleteMany(),
    prisma.client.deleteMany(),
    prisma.tenant.deleteMany(),
  ]);

  // ── Tenant ──
  const tenant = await prisma.tenant.create({
    data: {
      name: "Брутал",
      slug: "brutal-barbarshop",
      timezone: "Europe/Moscow",
      address: "г. Москва, ул. Тверская, 15",
      geoLat: 55.7658,
      geoLng: 37.6065,
      phone: "+7 (495) 123-45-67",
      description: "Барбершоп для настоящих мужчин. Классические и современные стрижки, бритьё опасной бритвой, уход за бородой.",
      logoUrl: "/logos/brutal.png",
      tariffPlan: "PRO",
      isPublished: true,
      workingHours: {
        monday:    { start: "09:00", end: "21:00" },
        tuesday:   { start: "09:00", end: "21:00" },
        wednesday: { start: "09:00", end: "21:00" },
        thursday:  { start: "09:00", end: "21:00" },
        friday:    { start: "09:00", end: "21:00" },
        saturday:  { start: "10:00", end: "20:00" },
        sunday:    { start: "10:00", end: "18:00" },
      },
    },
  });
  console.log(`  ✓ Tenant created: ${tenant.name}`);

  // ── Users & Staff ──
  const ownerUser = await prisma.user.create({
    data: {
      email: "owner@brutal.ru",
      name: "Александр Барберов",
      phone: "+7 (916) 111-11-11",
    },
  });

  const ownerMembership = await prisma.membership.create({
    data: {
      tenantId: tenant.id,
      userId: ownerUser.id,
      role: "OWNER",
      permissions: { all: true },
    },
  });

  const staffData = [
    { email: "ivan@brutal.ru", name: "Иван Петров",    phone: "+7 (916) 222-22-11", color: "#D45D3D", specialization: "Барбер",     bio: "Опыт работы 5 лет. Мастер спорта по барберингу." },
    { email: "aleksey@brutal.ru", name: "Алексей Смирнов", phone: "+7 (916) 222-22-22", color: "#4A8C7C", specialization: "Барбер",     bio: "Специализируется на классических стрижках и бороде." },
    { email: "dmitry@brutal.ru", name: "Дмитрий Козлов",  phone: "+7 (916) 222-22-33", color: "#C4A35A", specialization: "Топ-барбер", bio: "Чемпион России по барберингу 2023. Призёр международных конкурсов." },
    { email: "sergey@brutal.ru", name: "Сергей Новиков",  phone: "+7 (916) 222-22-44", color: "#8B6F9E", specialization: "Барбер",     bio: "Креативный подход к мужским стрижкам и укладкам." },
  ];

  const staffMembers: { user: typeof ownerUser; staff: Awaited<ReturnType<typeof prisma.staff.create>> }[] = [];

  for (const s of staffData) {
    const user = await prisma.user.create({
      data: {
        email: s.email,
        name: s.name,
        phone: s.phone,
      },
    });

    const membership = await prisma.membership.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        role: "STAFF",
        permissions: { bookings: true, clients: true },
      },
    });

    const staff = await prisma.staff.create({
      data: {
        membershipId: membership.id,
        specialization: s.specialization,
        bio: s.bio,
        colorTag: s.color,
        isBookable: true,
        scheduleTemplate: {
          monday:    [{ start: "09:00", end: "18:00" }],
          tuesday:   [{ start: "09:00", end: "18:00" }],
          wednesday: [{ start: "09:00", end: "18:00" }],
          thursday:  [{ start: "09:00", end: "18:00" }],
          friday:    [{ start: "09:00", end: "18:00" }],
          saturday:  [{ start: "10:00", end: "17:00" }],
          sunday:    [],
        },
      },
    });

    staffMembers.push({ user, staff });
  }
  console.log(`  ✓ ${staffMembers.length} staff members created`);

  // ── Resources ──
  const resource1 = await prisma.resource.create({
    data: { tenantId: tenant.id, name: "Кресло №1", type: "WORKPLACE" },
  });
  const resource2 = await prisma.resource.create({
    data: { tenantId: tenant.id, name: "Кресло №2", type: "WORKPLACE" },
  });
  const resource3 = await prisma.resource.create({
    data: { tenantId: tenant.id, name: "Кресло №3", type: "WORKPLACE" },
  });
  const resource4 = await prisma.resource.create({
    data: { tenantId: tenant.id, name: "VIP-кабинет", type: "ROOM" },
  });
  console.log("  ✓ 4 resources created");

  // ── Service Categories & Services ──
  const catHaircuts = await prisma.serviceCategory.create({
    data: { tenantId: tenant.id, name: "Стрижки", sortOrder: 1 },
  });
  const catBeard = await prisma.serviceCategory.create({
    data: { tenantId: tenant.id, name: "Борода и бритьё", sortOrder: 2 },
  });
  const catComplex = await prisma.serviceCategory.create({
    data: { tenantId: tenant.id, name: "Комплексные услуги", sortOrder: 3 },
  });

  const serviceData = [
    { name: "Мужская стрижка", catId: catHaircuts.id, dur: 30, price: 1200 },
    { name: "Модельная стрижка", catId: catHaircuts.id, dur: 45, price: 1800 },
    { name: "Стрижка машинкой", catId: catHaircuts.id, dur: 20, price: 800 },
    { name: "Коррекция бороды", catId: catBeard.id, dur: 20, price: 600 },
    { name: "Моделирование бороды", catId: catBeard.id, dur: 30, price: 1000 },
    { name: "Бритьё опасной бритвой", catId: catBeard.id, dur: 40, price: 1500 },
    { name: "Стрижка + борода", catId: catComplex.id, dur: 60, price: 2500, prepayType: "FIXED", prepayVal: 1000 },
    { name: "VIP-уход (стрижка + бритьё + маска)", catId: catComplex.id, dur: 90, price: 3500, prepayType: "PERCENT", prepayVal: 30 },
  ];

  const services: Awaited<ReturnType<typeof prisma.service.create>>[] = [];

  for (const svc of serviceData) {
    const service = await prisma.service.create({
      data: {
        tenantId: tenant.id,
        categoryId: svc.catId,
        name: svc.name,
        durationMinutes: svc.dur,
        price: svc.price,
        prepaymentType: (svc as any).prepayType ?? "NONE",
        prepaymentValue: (svc as any).prepayVal ?? null,
        bufferTimeBefore: 10,
        bufferTimeAfter: 5,
      },
    });
    services.push(service);
  }
  console.log(`  ✓ ${services.length} services created`);

  // ── Service-Staff assignments ──
  // Each master can do all services
  for (const svc of services) {
    for (const sm of staffMembers) {
      await prisma.serviceStaff.create({
        data: { serviceId: svc.id, staffId: sm.staff.id },
      });
    }
  }
  // VIP-уход only by Dmitry (top barber) and Sergey
  const vipService = services[services.length - 1];
  for (const sm of staffMembers.slice(0, 2)) {
    await prisma.serviceStaff.deleteMany({
      where: { serviceId: vipService.id, staffId: sm.staff.id },
    });
  }

  // ── Service-Resource assignments ──
  await prisma.serviceResource.create({
    data: { serviceId: services[6].id, resourceId: resource4.id },
  });
  await prisma.serviceResource.create({
    data: { serviceId: services[7].id, resourceId: resource4.id },
  });

  console.log("  ✓ Service-staff and service-resource links created");

  // ── Clients ──
  const clientNames = [
    "Павел Кузнецов",  "Максим Иванов",   "Артём Соколов",
    "Денис Попов",     "Николай Лебедев",  "Владислав Морозов",
    "Егор Волков",     "Кирилл Зайцев",    "Роман Павлов",
    "Тимофей Орлов",   "Даниил Фёдоров",   "Матвей Михайлов",
    "Глеб Николаев",   "Мирон Васильев",   "Савелий Степанов",
  ];

  const clients: Awaited<ReturnType<typeof prisma.client.create>>[] = [];
  for (let i = 0; i < clientNames.length; i++) {
    const client = await prisma.client.create({
      data: {
        tenantId: tenant.id,
        name: clientNames[i],
        phone: `+7 (9${String(10 + i).padStart(2, "0")}) ${String(100 + 50 * i).padStart(3, "0")}-${String(10 + i).padStart(2, "0")}-${String(i).padStart(2, "0")}`,
        email: `client${i + 1}@example.com`,
        source: i < 5 ? "MAP" : i < 10 ? "ONLINE_LINK" : "MANUAL",
        consentPersonalData: true,
        consentPersonalDataAt: new Date("2025-06-01"),
        consentMarketing: i < 8,
        consentMarketingAt: i < 8 ? new Date("2025-06-01") : null,
        tags: i % 3 === 0 ? ["VIP", "постоянный"] : i % 3 === 1 ? ["постоянный"] : [],
        totalVisits: Math.floor(Math.random() * 8) + 1,
        totalSpent: Math.floor(Math.random() * 15000) + 1000,
        lastVisitAt: new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000),
      },
    });
    clients.push(client);
  }
  console.log(`  ✓ ${clients.length} clients created`);

  // ── Bookings (30 across 2 weeks) ──
  const now = new Date();
  const twoWeeksLater = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const statuses: ("PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW")[] = [
    "COMPLETED", "COMPLETED", "COMPLETED", "COMPLETED", "COMPLETED",
    "COMPLETED", "CONFIRMED", "CONFIRMED", "CONFIRMED", "CONFIRMED",
    "PENDING",   "PENDING",   "PENDING",   "CANCELLED", "NO_SHOW",
    "COMPLETED", "COMPLETED", "COMPLETED", "CONFIRMED", "PENDING",
    "COMPLETED", "CONFIRMED", "CANCELLED", "COMPLETED", "COMPLETED",
    "PENDING",   "CONFIRMED", "COMPLETED", "NO_SHOW",   "CONFIRMED",
  ];

  const bookings: Awaited<ReturnType<typeof prisma.booking.create>>[] = [];

  for (let i = 0; i < 30; i++) {
    const sm = staffMembers[i % staffMembers.length];
    const service = services[i % services.length];
    const client = clients[i % clients.length];

    const dayOffset = Math.floor(i / 3);
    const hoursOffset = 9 + (i % 8);

    const startAt = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
    startAt.setHours(hoursOffset, 0, 0, 0);

    if (startAt > twoWeeksLater) continue;

    const endAt = new Date(startAt.getTime() + service.durationMinutes * 60 * 1000);

    const status = statuses[i];
    const isPast = status === "COMPLETED" || status === "CANCELLED" || status === "NO_SHOW";
    const isCancelled = status === "CANCELLED";

    const booking = await prisma.booking.create({
      data: {
        tenantId: tenant.id,
        clientId: client.id,
        staffId: sm.staff.id,
        serviceId: service.id,
        startAt,
        endAt,
        status,
        source: i < 10 ? "ONLINE_LINK" : i < 20 ? "MAP" : "MANUAL",
        totalPrice: service.price,
        clientComment: i % 5 === 0 ? "Спасибо!" : undefined,
        internalComment: isCancelled ? "Клиент отменил по телефону" : undefined,
        cancelledAt: isCancelled ? new Date(startAt.getTime() - 2 * 60 * 60 * 1000) : null,
        cancelReason: isCancelled ? "Клиент передумал" : null,
        prepaymentStatus: service.prepaymentType !== "NONE" && status !== "CANCELLED" ? "SUCCEEDED" : null,
        prepaymentAmount:
          service.prepaymentType === "FIXED" && status !== "CANCELLED"
            ? 1000
            : service.prepaymentType === "PERCENT" && status !== "CANCELLED"
              ? Math.round(Number(service.price) * 0.3)
              : null,
      },
    });
    bookings.push(booking);
  }
  console.log(`  ✓ ${bookings.length} bookings created`);

  // ── Reviews (for COMPLETED bookings) ──
  const completedBookings = bookings.filter((b) => b.status === "COMPLETED");
  for (let i = 0; i < Math.min(completedBookings.length, 6); i++) {
    const b = completedBookings[i];
    await prisma.review.create({
      data: {
        tenantId: tenant.id,
        clientId: b.clientId,
        staffId: b.staffId,
        rating: i < 4 ? 5 : 4,
        text: [
          "Отличная стрижка, спасибо! Всё аккуратно и профессионально.",
          "Лучший барбершоп в городе! Иван просто волшебник.",
          "Давно ищу нормального мастера. Теперь только сюда.",
          "Отличное место, приятная атмосфера, квалифицированные мастера.",
          "Хорошая стрижка, но пришлось немного подождать.",
          "В целом всё понравилось. Рекомендую.",
        ][i],
        createdAt: new Date(b.endAt.getTime() + 3600 * 1000),
      },
    });
  }
  console.log(`  ✓ ${Math.min(completedBookings.length, 6)} reviews created`);

  console.log("✅ Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

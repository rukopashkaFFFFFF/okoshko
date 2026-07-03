import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { TipForm } from "./tip-form";

export default async function TipPage({
  params,
}: {
  params: Promise<{ slug: string; bookingId: string }>;
}) {
  const { slug, bookingId } = await params;

  const tenant = await prisma.tenant.findUnique({ where: { slug } });
  if (!tenant) notFound();

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      staff: {
        include: {
          membership: { include: { user: { select: { name: true } } } },
        },
      },
      service: true,
      tenant: true,
    },
  });

  if (!booking || booking.tenantId !== tenant.id) notFound();

  const staffName = booking.staff.membership.user.name;
  const serviceName = booking.service.name;

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-bold text-brand-600">BOOKLY</h1>
          <p className="text-sm text-muted-foreground mt-1">{tenant.name}</p>
        </div>
        <TipForm
          bookingId={booking.id}
          staffName={staffName}
          serviceName={serviceName}
        />
      </div>
    </div>
  );
}

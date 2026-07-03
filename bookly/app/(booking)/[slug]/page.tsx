import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getTenantBySlug } from "@/lib/actions/booking";
import { BookingWizard } from "./booking-wizard";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await prisma.tenant.findUnique({ where: { slug } });
  if (!tenant) return { title: "Страница не найдена" };

  return {
    title: `${tenant.name} — онлайн-запись | BOOKLY`,
    description: tenant.description ?? `Записаться онлайн в ${tenant.name}. Удобный выбор времени и мастера.`,
    openGraph: {
      title: `${tenant.name} — онлайн-запись`,
      description: tenant.description ?? undefined,
      type: "website",
      images: tenant.logoUrl ? [{ url: tenant.logoUrl }] : [],
    },
    twitter: {
      card: "summary",
      title: `${tenant.name} — онлайн-запись`,
      description: tenant.description ?? undefined,
      images: tenant.logoUrl ? [tenant.logoUrl] : [],
    },
    other: {
      "schema:LocalBusiness": JSON.stringify({
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: tenant.name,
        image: tenant.logoUrl,
        telephone: tenant.phone,
        address: {
          "@type": "PostalAddress",
          streetAddress: tenant.address,
        },
        url: `${process.env.NEXT_PUBLIC_APP_URL}/booking/${slug}`,
      }),
    },
  };
}

export default async function BookingPage({ params }: Props) {
  const { slug } = await params;
  const data = await getTenantBySlug(slug);

  if (!data) notFound();

  return <BookingWizard tenant={JSON.parse(JSON.stringify(data))} />;
}

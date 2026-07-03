import { notFound } from "next/navigation";
import { getTenantBySlug } from "@/lib/actions/booking";
import { BookingWizard } from "../booking-wizard";

export default async function WidgetPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getTenantBySlug(slug);
  if (!data) notFound();

  return (
    <div className="min-h-screen bg-white">
      <BookingWizard tenant={JSON.parse(JSON.stringify(data))} />
    </div>
  );
}

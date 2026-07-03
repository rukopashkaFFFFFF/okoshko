import { getActiveTenant, type TenantContext } from "@/lib/auth-helpers";
import { getCategories } from "@/lib/actions/services";
import { ServicesClient } from "./services-client";

export default async function ServicesPage() {
  const tenant = (await getActiveTenant()) as TenantContext | null;
  if (!tenant) return null;

  const categories = await getCategories(tenant.id);

  return <ServicesClient categories={JSON.parse(JSON.stringify(categories))} />;
}

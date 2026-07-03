import { getActiveTenant, type TenantContext } from "@/lib/auth-helpers";
import { getTenantStaff } from "@/lib/actions/staff";
import { CalendarClient } from "./calendar-client";

export default async function CalendarPage() {
  const tenant = (await getActiveTenant()) as TenantContext | null;
  if (!tenant) return null;

  const staff = await getTenantStaff(tenant.id);

  return (
    <CalendarClient
      staff={JSON.parse(JSON.stringify(staff))}
    />
  );
}

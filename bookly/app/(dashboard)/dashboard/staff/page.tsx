import { getActiveTenant, type TenantContext } from "@/lib/auth-helpers";
import { getTenantStaff, getTenantResources } from "@/lib/actions/staff";
import { StaffClient } from "./staff-client";

export default async function StaffPage() {
  const tenant = (await getActiveTenant()) as TenantContext | null;
  if (!tenant) return null;

  const [staff, resources] = await Promise.all([
    getTenantStaff(tenant.id),
    getTenantResources(tenant.id),
  ]);

  return (
    <StaffClient
      staff={JSON.parse(JSON.stringify(staff))}
      resources={JSON.parse(JSON.stringify(resources))}
    />
  );
}

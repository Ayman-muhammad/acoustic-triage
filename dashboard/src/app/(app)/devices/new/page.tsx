import { PermissionDenied } from "@/components/feedback/permission-denied";
import { getSession } from "@/lib/auth/session";

import { RegisterDeviceForm } from "./register-device-form";

export const dynamic = "force-dynamic";

export default async function NewDevicePage() {
  const session = await getSession();
  if (!session) return null;
  if (session.user.role !== "admin") return <PermissionDenied />;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-lg font-semibold text-fg">Register a device</h1>
        <p className="text-sm text-fg-muted">
          The API key is generated server-side and displayed exactly once. Copy
          it into the device configuration immediately; it cannot be recovered.
        </p>
      </header>
      <RegisterDeviceForm />
    </div>
  );
}
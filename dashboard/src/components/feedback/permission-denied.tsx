import { ShieldAlert } from "lucide-react";

export function PermissionDenied() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-warning/30 bg-warning/5 px-6 py-16 text-center">
      <ShieldAlert className="h-6 w-6 text-warning" aria-hidden />
      <h3 className="text-sm font-semibold text-fg">Insufficient permissions</h3>
      <p className="max-w-md text-sm text-fg-muted">
        Your account does not have access to this screen. Contact an
        administrator if you believe this is a mistake.
      </p>
    </div>
  );
}
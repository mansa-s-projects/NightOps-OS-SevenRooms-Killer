import Link from "next/link";
import { GROUP_BRAND } from "@/lib/config/brand";

export default function NoAccessPage() {
  return (
    <div
      className="flex min-h-screen items-center justify-center text-white"
      style={{ backgroundColor: "#0a0a0a" }}
    >
      <div className="w-full max-w-md text-center space-y-6 px-4">
        {/* Logo */}
        <div className="text-center space-y-3">
          <div className="flex justify-center mb-4">
            <img
              src={GROUP_BRAND.markLogo}
              alt={GROUP_BRAND.shortName}
              className="h-16 w-16"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
              }}
            />
          </div>
          <h1 className="text-2xl font-bold">{GROUP_BRAND.shortName}</h1>
        </div>

        {/* Message */}
        <div className="space-y-3">
          <h2 className="text-xl font-semibold text-amber-400">No Venue Access</h2>
          <p className="text-gray-400 text-sm">
            Your account has been created, but you have not yet been assigned to any venues or organizations.
          </p>
          <p className="text-gray-500 text-xs">
            Please contact your administrator to request access.
          </p>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Link
            href="/login"
            className="block w-full py-2 px-4 rounded font-medium transition-colors text-center"
            style={{ backgroundColor: "#d8aa55", color: "#000" }}
          >
            Sign Out
          </Link>

          <div className="text-xs text-gray-500">
            <p>Questions?</p>
            <a href="mailto:support@w-w.local" className="hover:text-[#d8aa55]">
              Contact Support
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500">
          <p>{GROUP_BRAND.poweredBy}</p>
        </div>
      </div>
    </div>
  );
}

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

/**
 * Suspended Access Page
 *
 * Shown when a user's account has been suspended.
 * Users can contact support for account reinstatement.
 */
export default async function SuspendedPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Make sure they're logged in
  if (!user) {
    redirect("/auth/login");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black px-4">
      <div className="max-w-md w-full">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-500/10 mb-6">
            <svg
              className="w-6 h-6 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4v2m0 4v2M6.172 5.172a4 4 0 015.656 0l.707.707M17.172 5.172a4 4 0 010 5.656l-.707-.707M17.172 17.172a4 4 0 01-5.656 5.656l.707-.707M5.172 17.172a4 4 0 015.656-5.656l.707.707"
              />
            </svg>
          </div>

          <h1 className="text-2xl font-bold text-white mb-2">
            Account Suspended
          </h1>

          <p className="text-gray-400 mb-6">
            Your account has been suspended and you cannot access the operations portal at this time.
          </p>

          <p className="text-sm text-gray-500 mb-8">
            If you believe this is an error, please contact the W&W organization support team for assistance.
          </p>

          <div className="space-y-3">
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                redirect("/auth/login");
              }}
              className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
            >
              Sign Out
            </button>

            <Link
              href="https://support.ww-group.com"
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full px-4 py-2 border border-gray-700 hover:border-gray-600 text-gray-300 rounded-lg font-medium transition-colors"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

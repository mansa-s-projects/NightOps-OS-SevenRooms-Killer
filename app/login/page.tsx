import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function LoginRedirectPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (user) {
    redirect("/select-venue");
  }
  
  redirect("/auth/login");
}
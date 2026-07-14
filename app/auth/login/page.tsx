import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const login = async (formData: FormData) => {
    "use server";
    
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    
    const supabase = await createClient();
    
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      redirect("/auth/login?error=true");
    }

    redirect("/owner");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] text-white">
      <div className="w-full max-w-md p-8 space-y-6 bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333]">
        <div className="text-center">
          <h1 className="text-3xl font-bold" style={{ color: "#d8aa55" }}>NightOps OS</h1>
          <p className="mt-2 text-gray-400">Sign in to your account</p>
        </div>
        
        <form action={login} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="email">Email</label>
            <input 
              id="email"
              name="email" 
              type="email" 
              required 
              className="w-full px-4 py-2 bg-[#222] border border-[#444] rounded focus:outline-none focus:border-[#d8aa55] text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" htmlFor="password">Password</label>
            <input 
              id="password"
              name="password" 
              type="password" 
              required 
              className="w-full px-4 py-2 bg-[#222] border border-[#444] rounded focus:outline-none focus:border-[#d8aa55] text-white"
            />
          </div>
          <button 
            type="submit" 
            className="w-full py-2 px-4 rounded font-medium transition-colors"
            style={{ backgroundColor: "#d8aa55", color: "#000" }}
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}

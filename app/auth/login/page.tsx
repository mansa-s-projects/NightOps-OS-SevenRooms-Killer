"use client";

import Image from "next/image";
import { LoginBackgroundMotion } from "@/components/auth/LoginBackgroundMotion";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <section className="login-page">
      <LoginBackgroundMotion />

      <div className="login-light" aria-hidden="true" />

      <div className="login-layout">
        <div className="brand-panel">
          <Image
            src="/logos/Main/ww-logo-transparent-3d.png"
            alt="W&W Lounge"
            width={1738}
            height={905}
            priority
            unoptimized
            className="brand-logo"
          />

          <div className="brand-copy">
            <p>PRIVATE OPERATIONS PORTAL</p>
            <h1>
              Welcome back. Sign in to manage your venues, teams and guest
              operations.
            </h1>
          </div>
        </div>

        <div className="login-card-wrapper">
          <LoginForm />
        </div>
      </div>
    </section>
  );
}

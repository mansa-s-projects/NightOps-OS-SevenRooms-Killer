"use client";

import Image from "next/image";
import { LoginBackgroundMotion } from "@/components/auth/LoginBackgroundMotion";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <section className="luxury-login-page">
      <LoginBackgroundMotion />

      <div className="luxury-ambient-light" aria-hidden="true" />

      <div className="luxury-login-container">
        <div className="luxury-brand-section">
          <div className="luxury-brand-content">
            <Image
              src="/logos/Main/ww-logo-transparent-3d.png"
              alt="W&W"
              width={1738}
              height={905}
              priority
              unoptimized
              className="luxury-brand-logo"
            />

            <div className="luxury-brand-text">
              <span className="luxury-eyebrow">PRIVATE OPERATIONS PORTAL</span>
              <h1 className="luxury-headline">Your operations, perfectly orchestrated.</h1>
              <p className="luxury-supporting">Secure access for venue, team, and guest experience management.</p>
            </div>
          </div>
        </div>

        <div className="luxury-form-section">
          <LoginForm />
        </div>
      </div>
    </section>
  );
}

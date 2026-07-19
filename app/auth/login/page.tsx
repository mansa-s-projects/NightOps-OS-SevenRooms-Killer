"use client";

import Image from "next/image";
import { LoginBackgroundMotion } from "@/components/auth/LoginBackgroundMotion";
import { WWAnimatedLight } from "@/components/auth/WWAnimatedLight";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <section className="login-page auth-luxe">
      <LoginBackgroundMotion />

      {/* Cinematic visual field — brand imagery over the marble base */}
      <div className="auth-luxe-visual" aria-hidden="true" />

      <div className="login-light" aria-hidden="true" />

      {/* Film grain */}
      <div className="noise-overlay" aria-hidden="true" />

      {/* Signature gold arc light */}
      <WWAnimatedLight />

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
            <p className="eyebrow-luxe">NightOps OS · Private Operations Portal</p>
            <h1 className="font-display auth-luxe-headline">
              The Night, <em className="gold-text">Orchestrated.</em>
            </h1>
            <p className="auth-luxe-sub">
              Sign in to command venues, teams and guest operations across the
              group.
            </p>
          </div>

          <div className="auth-luxe-venues" aria-hidden="true">
            <span>
              <i />
              ORA
            </span>
            <span>
              <i />
              Avenue
            </span>
            <span>
              <i />
              Black Tape
            </span>
          </div>
        </div>

        <div className="login-card-wrapper">
          <LoginForm />
        </div>
      </div>
    </section>
  );
}

import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink],
  animations: [
    trigger('heroIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(40px)' }),
        animate('800ms 200ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <div class="landing">
      <!-- Animated background -->
      <div class="landing-bg">
        <div class="orb orb-1"></div>
        <div class="orb orb-2"></div>
        <div class="orb orb-3"></div>
        <div class="grid-lines"></div>
        <div class="particles">
          @for (p of particles; track p) {
            <div class="particle" [style]="p"></div>
          }
        </div>
      </div>

      <!-- Nav -->
      <nav class="landing-nav">
        <div class="nav-logo">
          <svg width="32" height="32" viewBox="0 0 28 28" fill="none">
            <path d="M4 8L14 3L24 8V20L14 25L4 20V8Z" stroke="url(#lg)" stroke-width="1.5" fill="none"/>
            <path d="M14 3V25M4 8L24 8M4 20L24 20" stroke="url(#lg)" stroke-width="0.8" opacity="0.4"/>
            <defs><linearGradient id="lg" x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
              <stop stop-color="#6366f1"/><stop offset="1" stop-color="#06b6d4"/>
            </linearGradient></defs>
          </svg>
          <span class="nav-brand">CargoMan</span>
        </div>
        <div class="nav-links">
          <a routerLink="/track" class="nav-link">Track Shipment</a>
          <a routerLink="/auth/login" class="btn btn-secondary btn-sm">Sign In</a>
          <a routerLink="/auth/register" class="btn btn-primary btn-sm">Get Started</a>
        </div>
      </nav>

      <!-- Hero -->
      <section class="hero" [@heroIn]>
        <div class="hero-badge">
          <span class="badge-dot"></span>
          Next-Gen Logistics Intelligence Platform
        </div>
        <h1 class="hero-title">
          Move Cargo at the<br>
          <span class="gradient-text">Speed of Intelligence</span>
        </h1>
        <p class="hero-desc">
          Real-time tracking, AI-powered routing, and end-to-end visibility
          for modern logistics operations. Built for scale.
        </p>
        <div class="hero-cta">
          <a routerLink="/auth/register" class="btn btn-primary btn-xl">
            Start Free Trial
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          </a>
          <a routerLink="/track" class="btn btn-ghost btn-xl">
            Track a Shipment
          </a>
        </div>

        <!-- Stats row -->
        <div class="hero-stats">
          <div class="hero-stat">
            <span class="stat-num">99.9%</span>
            <span class="stat-txt">Uptime SLA</span>
          </div>
          <div class="stat-divider"></div>
          <div class="hero-stat">
            <span class="stat-num">50K+</span>
            <span class="stat-txt">Shipments/day</span>
          </div>
          <div class="stat-divider"></div>
          <div class="hero-stat">
            <span class="stat-num">Real-time</span>
            <span class="stat-txt">GPS Tracking</span>
          </div>
          <div class="stat-divider"></div>
          <div class="hero-stat">
            <span class="stat-num">7</span>
            <span class="stat-txt">Microservices</span>
          </div>
        </div>
      </section>

      <!-- Feature cards -->
      <section class="features">
        <div class="features-grid">
          @for (f of features; track f.title) {
            <div class="feature-card glass-card">
              <div class="feature-icon" [style.background]="f.bg">{{ f.icon }}</div>
              <h3>{{ f.title }}</h3>
              <p>{{ f.desc }}</p>
            </div>
          }
        </div>
      </section>

      <!-- CTA Banner -->
      <section class="cta-banner">
        <div class="cta-content">
          <h2>Ready to transform your logistics?</h2>
          <p>Join thousands of businesses running on CargoMan Intelligence.</p>
          <a routerLink="/auth/register" class="btn btn-primary btn-lg">Get Started Free →</a>
        </div>
        <div class="cta-glow"></div>
      </section>

      <footer class="landing-footer">
        <span>© 2025 CargoMan Intelligence. All rights reserved.</span>
      </footer>
    </div>
  `,
  styles: [`
    .landing { min-height: 100vh; position: relative; overflow-x: hidden; }

    .landing-bg { position: fixed; inset: 0; z-index: 0; overflow: hidden; }
    .orb { position: absolute; border-radius: 50%; filter: blur(100px); animation: float 10s ease-in-out infinite; }
    .orb-1 { width: 700px; height: 700px; background: rgba(99,102,241,0.12); top: -200px; left: -200px; }
    .orb-2 { width: 500px; height: 500px; background: rgba(6,182,212,0.1); bottom: -100px; right: -100px; animation-delay: -4s; }
    .orb-3 { width: 400px; height: 400px; background: rgba(139,92,246,0.08); top: 40%; left: 40%; animation-delay: -7s; }
    .grid-lines {
      position: absolute; inset: 0;
      background-image: linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px);
      background-size: 80px 80px;
    }
    .particles { position: absolute; inset: 0; }
    .particle {
      position: absolute; width: 2px; height: 2px; border-radius: 50%;
      background: var(--accent-blue); opacity: 0.4;
      animation: float 6s ease-in-out infinite;
    }

    .landing-nav {
      position: relative; z-index: 10;
      display: flex; align-items: center; justify-content: space-between;
      padding: 20px 48px; border-bottom: 1px solid var(--border);
      background: rgba(8,8,16,0.6); backdrop-filter: blur(20px);
    }
    .nav-logo { display: flex; align-items: center; gap: 10px; }
    .nav-brand { font-family: 'Poppins',sans-serif; font-weight: 800; font-size: 20px; }
    .nav-links { display: flex; align-items: center; gap: 16px; }
    .nav-link { color: var(--text-secondary); font-size: 14px; font-weight: 500; transition: var(--transition-fast); &:hover { color: var(--text-primary); } }

    .hero {
      position: relative; z-index: 1;
      display: flex; flex-direction: column; align-items: center;
      text-align: center; padding: 100px 24px 80px;
      max-width: 900px; margin: 0 auto;
    }
    .hero-badge {
      display: flex; align-items: center; gap: 8px;
      padding: 8px 16px; border-radius: 20px; margin-bottom: 32px;
      background: rgba(99,102,241,0.1); border: 1px solid rgba(99,102,241,0.25);
      color: var(--accent-blue); font-size: 13px; font-weight: 500;
    }
    .badge-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent-blue); animation: pulse-glow 2s ease-in-out infinite; }
    .hero-title {
      font-size: clamp(40px, 7vw, 72px); font-weight: 900;
      line-height: 1.05; margin-bottom: 24px; letter-spacing: -0.02em;
    }
    .gradient-text {
      background: linear-gradient(135deg, var(--accent-blue), var(--accent-cyan), var(--accent-violet));
      -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
    }
    .hero-desc { font-size: 18px; color: var(--text-secondary); max-width: 560px; margin-bottom: 40px; line-height: 1.7; }
    .hero-cta { display: flex; gap: 16px; flex-wrap: wrap; justify-content: center; margin-bottom: 60px; }

    .hero-stats {
      display: flex; align-items: center; gap: 32px; flex-wrap: wrap; justify-content: center;
      padding: 24px 40px; border-radius: var(--radius-xl);
      background: var(--bg-card); border: 1px solid var(--border);
      backdrop-filter: blur(20px);
    }
    .hero-stat { text-align: center; }
    .stat-num { display: block; font-size: 22px; font-weight: 800; font-family: 'Poppins',sans-serif; color: var(--text-primary); }
    .stat-txt { font-size: 12px; color: var(--text-muted); }
    .stat-divider { width: 1px; height: 40px; background: var(--border); }

    .features { position: relative; z-index: 1; padding: 60px 48px; }
    .features-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; max-width: 1200px; margin: 0 auto; }
    .feature-card { padding: 28px; }
    .feature-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 22px; margin-bottom: 16px; }
    .feature-card h3 { font-size: 16px; font-weight: 700; margin-bottom: 8px; }
    .feature-card p { font-size: 14px; color: var(--text-muted); line-height: 1.6; }

    .cta-banner {
      position: relative; z-index: 1; margin: 0 48px 60px;
      border-radius: var(--radius-xl); overflow: hidden;
      background: linear-gradient(135deg, rgba(99,102,241,0.15), rgba(6,182,212,0.1));
      border: 1px solid rgba(99,102,241,0.2); padding: 60px;
      text-align: center;
    }
    .cta-content h2 { font-size: 32px; font-weight: 800; margin-bottom: 12px; }
    .cta-content p { color: var(--text-secondary); margin-bottom: 28px; }
    .cta-glow { position: absolute; inset: 0; background: radial-gradient(ellipse at center, rgba(99,102,241,0.1), transparent 70%); pointer-events: none; }

    .landing-footer { position: relative; z-index: 1; text-align: center; padding: 24px; color: var(--text-muted); font-size: 13px; border-top: 1px solid var(--border); }

    @media (max-width: 768px) {
      .landing-nav { padding: 16px 20px; }
      .nav-links .nav-link { display: none; }
      .features { padding: 40px 20px; }
      .cta-banner { margin: 0 20px 40px; padding: 40px 24px; }
    }
  `]
})
export class LandingComponent {
  features = [
    { icon: '📦', title: 'Smart Shipment Management', desc: 'Create, track, and manage shipments with full lifecycle visibility from pickup to delivery.', bg: 'rgba(99,102,241,0.15)' },
    { icon: '🗺️', title: 'Live Fleet Tracking', desc: 'Real-time GPS tracking of your entire fleet with speed monitoring and signal alerts.', bg: 'rgba(6,182,212,0.15)' },
    { icon: '🏭', title: 'Warehouse Intelligence', desc: 'Bin-level inventory management with cargo condition tracking and automated receipts.', bg: 'rgba(139,92,246,0.15)' },
    { icon: '💳', title: 'Automated Billing', desc: 'Auto-generate invoices, accept Razorpay payments, and download PDF invoices instantly.', bg: 'rgba(16,185,129,0.15)' },
    { icon: '📊', title: 'Analytics & Reports', desc: 'Deep operational insights with revenue trends, shipment analytics, and KPI dashboards.', bg: 'rgba(249,115,22,0.15)' },
    { icon: '🔐', title: 'Role-Based Access', desc: '8 distinct roles from SuperAdmin to Driver, each with precisely scoped permissions.', bg: 'rgba(239,68,68,0.15)' },
  ];

  particles = Array.from({ length: 20 }, (_, i) => {
    const x = Math.random() * 100;
    const y = Math.random() * 100;
    const delay = Math.random() * 8;
    const dur = 5 + Math.random() * 5;
    return `left:${x}%;top:${y}%;animation-delay:-${delay}s;animation-duration:${dur}s`;
  });
}

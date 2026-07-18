# NightOps OS — SevenRooms Killer

AI-powered nightlife command center for multi-venue hospitality groups. Real-time operations, revenue intelligence, staff coordination, and guest relationship management.

## 🎯 What This Is

**Single operating system for nightlife venues.**  
Built for Dubai's most competitive nightlife operators — seamless management of reservations, staff, floor analytics, guest intelligence, and revenue optimization across multiple venues.

## 🏗️ Architecture

```
app/
├── owner/                   # Group-level command center
├── v/[venueSlug]/          # Venue-specific dashboards
├── (auth)/                 # Authentication flows
└── api/                    # Backend endpoints

components/
├── layout/                 # Shell components (sidebar, header)
├── command/                # Owner & venue command components
├── modules/                # Feature modules (auth, venue-twin, etc.)
└── ui/                     # Base UI components

integrations/
├── supabase/              # Database + auth
├── openrouter/            # AI services
├── whatsapp/              # Guest communications
├── payments/              # Stripe integration
└── pos/                   # POS system adapters
```

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env.local
# Add your Supabase & API keys

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — redirects to `/owner`

## 🎮 Core Pages

| Page | Path | Purpose |
|------|------|---------|
| **Owner Command** | `/owner` | Group-level operations dashboard |
| **Venue Command** | `/v/[slug]/command` | Individual venue operations |
| **Auth** | `/(auth)/login` | User authentication |
| **Floor Plans** | `/v/[slug]/floor/twin` | Digital twin floor editor |
| **Reservations** | `/v/[slug]/reservations` | Booking management |

## 📡 Key Features

- **Real-time Operations**: Live occupancy, revenue, staff deployment
- **Digital Twin Floor Plans**: AI-powered floor detection & live overlay
- **Guest Intelligence**: Unified guest profiles across all venues
- **Revenue Leakage Detection**: ML-based anomaly detection
- **Staff Command**: Shift management, task assignment, incident reporting
- **Approvals Engine**: Real-time authorization with audit logging
- **OpenRouter AI**: Conversational operations copilot

## 🔐 Security

- Supabase Row-Level Security (per-venue isolation)
- JWT-based auth with SSO ready
- Rate limiting on all APIs
- Audit logging on sensitive operations
- Environment-based secrets management

## 🛠️ Development

**Modular component structure:**
- `/components` contains reusable pieces (extracted from large monolithic file)
- `/lib` contains utilities, types, demo data (keep temporarily)
- `/integrations` contains service adapters

**To add a new venue dashboard:**
1. Add to `lib/demo-data.ts`
2. Navigate: `/v/[venueSlug]` picks up the route automatically

**To wire a new API:**
1. Create in `app/api/[feature]/route.ts`
2. Add integration client in `integrations/`
3. Create service in `modules/`

## 📊 Data Model

**Core entities:**
- Venues (ORA, Avenue, Black Tape)
- Reservations (guests, tables, minimums, status)
- Staff (roles, schedules, assignments)
- Floor Plans (digital twin layouts)
- Approvals (authorization workflows)
- Audit Logs (compliance & security)

## 🎯 Next Steps

1. **Wire Supabase** — Connect real database
2. **Auth Implementation** — Login/invite flows
3. **Floor Plan Twin** — Upload & AI detection
4. **Revenue Leakage Rules** — Anomaly detection engine
5. **OpenRouter Integration** — AI operations copilot

## 📚 Documentation

- [Supabase Setup](./docs/supabase.md)
- [Component Architecture](./docs/architecture.md)
- [API Reference](./docs/api.md)

## 📄 License

Private. All rights reserved.

 

# Folder structure

```text
nightops-os/
├── app/                         Next application and command interface
│   ├── page.tsx                 Interactive product surface
│   ├── globals.css              Responsive white-label design system
│   └── layout.tsx               Application shell and metadata
├── lib/
│   ├── demo-data.ts             Three-venue demonstration repositories
│   └── types.ts                 Shared domain types
├── supabase/
│   ├── migrations/001_nightops_core.sql
│   └── seed.sql
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PRODUCT.md
│   ├── INTEGRATIONS.md
│   ├── FOLDER_STRUCTURE.md
│   └── SETUP.md
├── tests/                       Build and rendered output tests
├── worker/                      Hosting worker entrypoint
├── .env.example                Production integration contract
├── package.json
└── README.md
```

The source intentionally separates product interface, domain data, database schema and external integration contracts. Demo repositories can be replaced module by module without redesigning the interface.

# FleetHub - Fleet Management System

A simple, modern web-based fleet management system with booking, status tracking, AI assistant, and OneDrive sync. Built with Next.js, Prisma, and shadcn/ui.

## Features

- **Dashboard** — Fleet overview with stats, vehicle status, upcoming bookings
- **Booking Management** — Create, edit, cancel bookings with calendar date picker
- **Share/Carpool** — Auto-detect booking conflicts, one-click share with existing bookers
- **Vehicle Management** — Add/edit vehicles with type, license plate, status
- **Configurable Settings** — Custom statuses, vehicle types, and custom fields via UI
- **AI Assistant** — Chat + voice (speech-to-text and text-to-speech) for fleet queries
- **Authentication** — Password login + Microsoft Entra ID SSO
- **OneDrive Sync** — Push/pull fleet data to/from OneDrive for team sharing
- **Responsive** — Mobile-first design with desktop sidebar layout

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 + shadcn/ui |
| Database | Prisma ORM + SQLite |
| State | Zustand |
| Auth | NextAuth.js v4 |
| AI | z-ai-web-dev-sdk |
| Voice | Browser Web Speech API |
| Cloud Sync | Microsoft Graph API |

## Quick Start

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd fleethub
bun install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

See the [Environment Variables](#environment-variables) section below.

### 3. Initialize Database

```bash
bun run db:push
```

### 4. Run Development Server

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Default Login Credentials

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin123` | admin |
| `john` | `john123` | member |
| `sarah` | `sarah123` | member |
| `mike` | `mike123` | member |

> **Change these in production!** Set `AUTH_ADMIN_PASSWORD` and `AUTH_TEAM_USERS` in your environment.

---

## Environment Variables

All configuration is done via environment variables. No config files to edit.

### Required Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | SQLite database file path | `file:./db/custom.db` |
| `NEXTAUTH_SECRET` | Secret key for JWT/session encryption | (generate a random 32+ char string) |
| `NEXTAUTH_URL` | Base URL of your application | `http://localhost:3000` |

### Credentials Authentication

Used for simple username/password login. Always available as a fallback.

| Variable | Description | Default |
|----------|-------------|---------|
| `AUTH_ADMIN_USER` | Admin username | `admin` |
| `AUTH_ADMIN_PASSWORD` | Admin password | `admin123` |
| `AUTH_TEAM_USERS` | Team user credentials | `john:john123,sarah:sarah123,mike:mike123` |

**Format for `AUTH_TEAM_USERS`:** Comma-separated list of `username:password` pairs.

Examples:
```env
# Single team user
AUTH_TEAM_USERS=johndoe:mySecretPass

# Multiple team users
AUTH_TEAM_USERS=johndoe:pass1,janesmith:pass2,bobjones:pass3

# No additional team users (only admin)
AUTH_TEAM_USERS=
```

### Microsoft Entra ID (Azure AD) — Optional

Enable Microsoft SSO and OneDrive sync by setting these three variables.

| Variable | Description | Example |
|----------|-------------|---------|
| `AZURE_AD_CLIENT_ID` | Application (client) ID from Azure portal | `a1b2c3d4-e5f6-7890-abcd-ef1234567890` |
| `AZURE_AD_CLIENT_SECRET` | Client secret from Azure portal | `abc123~DEF456-ghi789...` |
| `AZURE_AD_TENANT_ID` | Directory (tenant) ID from Azure portal | `abcd1234-5678-efgh-9012-ijklmnopqrst` |
| `AUTH_AZURE_ADMIN_EMAILS` | Comma-separated emails that get admin role | `admin@company.com,fleet@company.com` |

When Azure AD is **not configured**, the login page only shows the password form.
When Azure AD **is configured**, both "Sign in with Microsoft" button and password form appear.

### OneDrive Sync — Optional

Only active when Azure AD is configured. Controls where fleet data is stored in OneDrive.

| Variable | Description | Default |
|----------|-------------|---------|
| `ONEDRIVE_FOLDER` | Folder name in OneDrive | `FleetHub` |
| `ONEDRIVE_FILENAME` | JSON filename in the folder | `fleet-data.json` |

The full OneDrive path will be: `OneDrive/FleetHub/fleet-data.json`

---

## Setting Up Microsoft Entra ID (Azure AD)

### Step 1: Create App Registration

1. Go to [Azure Portal → App Registrations](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)
2. Click **New registration**
3. **Name:** `FleetHub`
4. **Supported account types:** Single tenant (your organization only)
5. **Redirect URI:** Select "Web", enter:
   ```
   https://your-app.vercel.app/api/auth/callback/azure-ad
   ```
   (For local dev: `http://localhost:3000/api/auth/callback/azure-ad`)
6. Click **Register**

### Step 2: Copy Credentials

From the app's **Overview** page, copy:
- **Application (client) ID** → `AZURE_AD_CLIENT_ID`
- **Directory (tenant) ID** → `AZURE_AD_TENANT_ID`

From **Certificates & secrets** → New client secret → copy the **Value** → `AZURE_AD_CLIENT_SECRET`

### Step 3: Configure API Permissions

In your app → **API permissions** → Add permission → Microsoft Graph:

| Permission | Type | Description |
|-----------|------|-------------|
| `User.Read` | Delegated | Read user profile |
| `Files.ReadWrite.All` | Delegated | Read/write files in OneDrive |
| `offline_access` | Delegated | Refresh tokens for long-lived access |

Click **Grant admin consent** for your organization.

### Step 4: Set Environment Variables

```env
AZURE_AD_CLIENT_ID=a1b2c3d4-e5f6-7890-abcd-ef1234567890
AZURE_AD_CLIENT_SECRET=your-client-secret-value
AZURE_AD_TENANT_ID=abcd1234-5678-efgh-9012-ijklmnopqrst
AUTH_AZURE_ADMIN_EMAILS=admin@yourcompany.com,fleet@yourcompany.com
```

---

## Deploying to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial FleetHub setup"
git remote add origin <your-github-repo-url>
git push -u origin main
```

### 2. Connect to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "New Project"
3. Import your GitHub repository
4. Framework preset: **Next.js** (auto-detected)

### 3. Set Environment Variables

In Vercel project → Settings → Environment Variables, add all variables from the [Environment Variables](#environment-variables) section.

**Critical for production:**
```env
NEXTAUTH_SECRET=<generate-with-openssl-rand-base64-32>
NEXTAUTH_URL=https://your-app.vercel.app
DATABASE_URL=file:/tmp/fleethub.db
AUTH_ADMIN_PASSWORD=<strong-password>
AUTH_TEAM_USERS=<your-team-credentials>
```

### 4. Deploy

Vercel auto-deploys on every push. No build commands needed — it's all auto-detected.

### SQLite on Vercel

Vercel's serverless functions have an ephemeral filesystem. For persistent SQLite:

| Option | Description |
|--------|-------------|
| **Turso** | Managed SQLite with Vercel integration |
| **Cloudflare D1** | SQLite at the edge |
| **Planetscale** | MySQL-compatible (requires Prisma adapter change) |

For small teams with the OneDrive sync feature, the local SQLite works fine since data is regularly pushed to OneDrive as backup.

---

## User Roles

| Role | Dashboard | Bookings | Vehicles | Settings | AI Assistant |
|------|-----------|----------|----------|----------|-------------|
| **admin** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **member** | ✅ | ✅ | ✅ | ❌ | ✅ |

### How roles are assigned:

- **Password login:** Admin role goes to `AUTH_ADMIN_USER`. All `AUTH_TEAM_USERS` get `member` role.
- **Microsoft SSO:** Role determined by `AUTH_AZURE_ADMIN_EMAILS`. If user's email is in the list → `admin`, otherwise → `member`.

---

## OneDrive Sync

### How It Works

1. **Push:** FleetHub exports all vehicles, bookings, and settings as JSON → uploads to `OneDrive/FleetHub/fleet-data.json`
2. **Pull:** Downloads the JSON file from OneDrive → imports/updates all data in the local database

### Sync Actions

| Action | Description | Use When |
|--------|-------------|----------|
| **Push to OneDrive** | Uploads current data to OneDrive | After making changes you want to share |
| **Pull from OneDrive** | Downloads and imports data from OneDrive | After another team member pushed changes |

### Sharing with Team

Since the JSON file lives in a shared OneDrive folder, team members can:

1. Sign in with Microsoft SSO
2. Click **Pull from OneDrive** to get the latest data
3. Make their changes
4. Click **Push to OneDrive** to share back

For real-time collaboration, consider the file as a "shared document" — coordinate pushes to avoid overwrites.

---

## Project Structure

```
fleethub/
├── prisma/
│   └── schema.prisma          # Database models (Vehicle, Booking, FleetSetting)
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with SessionProvider
│   │   ├── page.tsx            # Main app (dashboard, bookings, vehicles, settings, AI)
│   │   ├── login/
│   │   │   └── page.tsx        # Login page (credentials + Microsoft SSO)
│   │   ├── globals.css         # Tailwind styles
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── [...nextauth]/
│   │       │   │   └── route.ts     # NextAuth config (credentials + Azure AD)
│   │       │   └── providers/
│   │       │       └── route.ts     # Reports which auth providers are active
│   │       ├── vehicles/
│   │       │   └── route.ts         # CRUD for vehicles
│   │       ├── bookings/
│   │       │   └── route.ts         # CRUD for bookings
│   │       ├── settings/
│   │       │   └── route.ts         # Fleet settings (statuses, types, columns)
│   │       ├── ai-chat/
│   │       │   └── route.ts         # AI assistant chat endpoint
│   │       ├── export/
│   │       │   └── route.ts         # JSON export endpoint
│   │       └── onedrive/
│   │           ├── sync/
│   │           │   └── route.ts     # Push to OneDrive + status check
│   │           └── pull/
│   │               └── route.ts     # Pull from OneDrive
│   ├── components/
│   │   ├── ui/                # shadcn/ui components
│   │   ├── fleet/
│   │   │   ├── Dashboard.tsx        # Fleet overview + stats
│   │   │   ├── BookingForm.tsx      # Booking form with conflict detection
│   │   │   ├── BookingList.tsx      # Booking table with filters
│   │   │   ├── VehicleManager.tsx   # Vehicle CRUD
│   │   │   ├── SettingsPanel.tsx    # Configurable settings + OneDrive sync
│   │   │   └── AIAssistant.tsx      # Chat + voice assistant
│   │   └── SessionProvider.tsx     # NextAuth session wrapper
│   ├── lib/
│   │   ├── db.ts              # Prisma client
│   │   ├── store.ts           # Zustand store
│   │   ├── types.ts           # TypeScript types
│   │   └── utils.ts           # Utility functions
│   ├── hooks/
│   │   ├── use-toast.ts       # Toast hook
│   │   └── use-mobile.ts      # Mobile detection hook
│   └── types/
│       └── next-auth.d.ts     # NextAuth type augmentation
├── .env                       # Environment variables (not committed)
├── package.json
└── README.md
```

---

## License

Private / Internal Use

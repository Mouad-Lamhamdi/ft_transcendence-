# ft_transcendence — Auto Cars

Auto Cars is a responsive car-rental showroom built for the 42 School `ft_transcendence` project. It lets users browse vehicles, compare rental options, and manage bookings, with customer and agency-owner experiences, recommendations, and AI-powered assistance.

**42 login:** `haitaabe`

## Features

- Browse a curated fleet with search, fuel and transmission filters, sorting, and pagination.
- View vehicle details, pricing estimates, reviews, and booking options.
- Sign up and sign in as a customer or agency owner, with role-based dashboards.
- Manage agency vehicle listings and review customer bookings.
- Get account-specific car recommendations and use the AI showroom chat and assistant.
- Switch between light and dark themes; install the production app as a PWA.

## Tech stack

- React 19 and TypeScript
- Vite
- Tailwind CSS 4
- React Router
- Axios and Lucide icons

## Getting started

Requirements: Node.js and npm.

```bash
cd auto_cars
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

### Backend configuration

The frontend uses `http://localhost:8000/api/v1` as its API base URL by default. To configure the API or optional WebSocket status updates, copy the example environment file and edit the values:

```bash
cp .env.example .env
```

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_WS_URL=ws://localhost:8000/ws/status
```

The app includes sample fleet data for browsing when no API base URL is configured. Authentication and backend-powered features require the backend to be running and reachable from the browser.

## Available scripts

Run these from `auto_cars/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint |

## Project structure

```text
auto_cars/
├── public/       # App icons, manifest, and service worker
└── src/
    ├── components/
    ├── context/  # Shared app state
    ├── pages/    # Routes and page-level UI
    ├── services/ # API and browser-storage integrations
    └── types/    # Shared TypeScript types
```

The production build includes a web app manifest and service worker. The service worker caches the app shell and same-origin assets; live API requests still require a network connection.

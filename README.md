# SocialSync Mobile

Expo SDK 57 React Native client for the SocialSync backend.

## Setup

```bash
cd mobile
npm install
copy .env.example .env
npm run start
```

If Expo reports `Cannot find module '@react-native/debugger-frontend'`, repair the interrupted SDK install before starting Metro:

```bash
npm run repair
npm start
```

The mobile app uses the deployed backend API in `.env`:

`https://newproject-chi-gold.vercel.app/api`

Start the backend from `backend` with `npm run dev` before signing in. The mobile app uses the same JWT endpoints and feature contracts as the web frontend: authentication, dashboard stats and AI batch generation, composer, calendar, analytics periods/platform insights, queue filters/actions, social account connections, automation preferences, and settings/webhooks.

Verify the mobile network path before opening Expo Go:

```text
https://newproject-chi-gold.vercel.app/api/health
```

The expected response is `{"status":"healthy","database":"connected"}`.

## Checks

```bash
npm run typecheck
```

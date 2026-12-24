# VeriFlow

Signed-in KYC / KYB onboarding. Create an account, complete individual or business verification, and open saved applications.

The browser talks to the Next.js app. Auth, verification, and application storage are handled by the FastAPI service in `backend/`, which writes to Postgres.

This is a product demo. It does not run a government ID check, liveness model, or AML screening. Use sample images only.

## Run

Start Postgres, then the API, then the UI.

```bat
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 3848
```

If `DATABASE_URL` is unset, the API uses local Postgres at `postgresql://veriflow:veriflow@127.0.0.1:5432/veriflow`.

```bat
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:3847`. The UI proxies `/api` to FastAPI.

```bat
cd frontend
npm test
npx playwright install chromium
npm run test:e2e
```

## What is stored

- Account email and a password hash
- Session cookie
- Application details, document photo, and selfie for the signed-in account

English and Hindi are available. Indigo, emerald, and amber themes are available after sign-in. Review can simulate Fast, Slow 3G, and Fail once.

## WebView hosts

These load the hosted page. They are WebView wrappers, not native SDKs.

- `sdk-examples/flutter_webview.dart`
- `sdk-examples/react_native_webview.tsx`

Query contract:

```
/?embed=true&flow=kyb&theme=emerald&lang=hi
```

## Lighthouse

Measured on 24 Dec 2026 at 05:51 IST against `https://veriflow.apps.grok.bot`, the version that was live at that time:

| Category | Score |
| --- | --- |
| Performance | 100 |
| Accessibility | 100 |
| Best practices | 96 |
| SEO | 60 |

Performance detail: first contentful paint 1.1 s, largest contentful paint 1.1 s, total blocking time 10 ms, cumulative layout shift 0, speed index 1.4 s. The SEO score is lower because the live response sends `x-robots-tag: noindex`. These numbers are for that published build. Re-run Lighthouse after the FastAPI update is published.

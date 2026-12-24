# VeriFlow

VeriFlow is a signed-in KYC and KYB onboarding demo. A person creates an account, fills an individual or business form, adds a document photo and a selfie, and submits. The application is stored and can be opened again from Your applications.

Use sample images only. VeriFlow does not check a government ID, run a liveness model, read a document with OCR, or screen anyone against sanctions or AML lists. A successful submit means the form and both photos were accepted and saved. The risk band on the result is a demo label based on the document photo size, not a risk decision.

The product requirements are in [PRD.md](PRD.md). The system design is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Demo

This recording shows account creation, Hindi and English, individual verification with sample photos, Fail once, Retry, and the saved application. The current app has no Sandbox label.

<video controls width="720" src="docs/veriflow-demo.mp4"></video>

[Open the demo video](docs/veriflow-demo.mp4)

## What a person can do

1. Create an account or sign in with email and a password of 8 to 72 characters.
2. Choose Individual or Business.
3. Complete the details form. Country and nationality are picked from a searchable list. For an individual, the ID type is passport, national ID, or driving licence, and the ID photo is attached on this step.
4. Capture a document photo and a selfie with the camera, or upload an image file if the camera is unavailable.
5. Review the details and photos, then submit. Retry is available if the submit fails.
6. Open saved applications, including the stored details and photos.
7. Sign out.

The interface is available in English and Hindi. After sign-in, the theme can be Indigo, Emerald, or Amber, and the page can be light or dark. Those choices are also written into the URL:

```
/?flow=kyc&theme=emerald&lang=hi
/?embed=true&flow=kyb&theme=amber&lang=en&mode=dark
```

`embed=true` hides the page footer so another app can host the flow. The Flutter and React Native files in `sdk-examples/` load that hosted page in a WebView. They are WebView wrappers, not native SDKs.

On Review, Network can be set to Fast, Slow 3G, or Fail once. Slow 3G waits 2.5 seconds before saving. Fail once rejects the first submit for that attempt, and Retry then saves the application.

An unfinished form is kept in the browser so a refresh can restore it. Starting over clears that draft.

## What is stored

Postgres keeps:

- Account email and a password hash
- A session, represented in the browser by an HttpOnly cookie
- Each submitted application: form details, document photo, selfie, status, reference, and demo risk band

A person can only read their own applications. The list shows the latest 50.

## Run locally

Postgres must be running. If `DATABASE_URL` is unset, the API uses `postgresql://veriflow:veriflow@127.0.0.1:5432/veriflow`.

```bat
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 3848
```

In a second terminal:

```bat
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:3847`. The Next.js app forwards `/api` to FastAPI. If FastAPI is not already running, the Next.js server tries to start it.

```bat
cd frontend
npm test
npx playwright install chromium
npm run test:e2e
```

`npm test` runs the unit tests. `npm run test:e2e` needs the UI on port 3847, FastAPI on port 3848, and Postgres.

## WebView hosts

- `sdk-examples/flutter_webview.dart` uses `webview_flutter` and loads `https://veriflow.apps.grok.bot/?embed=true&flow=kyc&theme=indigo&lang=en`
- `sdk-examples/react_native_webview.tsx` does the same with `react-native-webview`

## Lighthouse

Measured on 24 Dec 2026 at 05:51 IST against `https://veriflow.apps.grok.bot`, the version that was live at that time:

| Category | Score |
| --- | --- |
| Performance | 100 |
| Accessibility | 100 |
| Best practices | 96 |
| SEO | 60 |

Performance detail: first contentful paint 1.1 s, largest contentful paint 1.1 s, total blocking time 10 ms, cumulative layout shift 0, speed index 1.4 s. The SEO score is lower because the live response sends `x-robots-tag: noindex`. These numbers are for that published build. Re-run Lighthouse after the FastAPI update is published.

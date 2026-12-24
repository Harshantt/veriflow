# VeriFlow product requirements

## Purpose

VeriFlow demonstrates a KYC and KYB onboarding flow that a frontend engineer can walk through end to end: account, form, capture, submit, and a saved application.

KYC here means collecting an individual's identity details and photos. KYB means collecting a business's registration details and the representative's photos. The demo stores that submission. It does not perform a real identity check.

## Who it is for

- A person completing individual verification
- A person completing business verification as a director or ultimate beneficial owner
- A host app that opens the same flow in a WebView with `embed=true`

The demo assumes synthetic details and sample images.

## In scope

### Account

- Create an account with email and password
- Sign in and sign out
- Keep the session in an HttpOnly cookie for 7 days
- Send a signed-out visitor to the sign-in page
- Reject a wrong password without saying whether the email exists
- Limit repeated register or login attempts for the same email

### Individual verification

Required fields:

- Full legal name
- Email
- Mobile number, 10 to 15 digits
- Nationality, from the supported country list
- ID document type: passport, national ID, or driving licence
- Residential address
- ID photo, from the camera or a file

### Business verification

Required fields:

- Business name
- Registration ID
- Country, from the supported country list
- Representative name
- Email
- Mobile number
- Role: director or UBO
- Registration document photo and selfie, from the camera or a file

### Capture

- Start the camera, flip it, and stop it
- Show a framing guide
- Fall back to a file upload when the camera is denied, missing, or opened on a non-secure page
- Compress the image to JPEG before submit
- Ask for a selfie after the document photo
- Tell the person to hold still. This is an instruction on the selfie step. It is not a vendor liveness check.

### Submit and saved applications

- Block moving ahead until the current step is complete
- Submit only when details, document photo, and selfie are present
- Save an accepted application for the signed-in account
- Show a reference such as `VF-` plus a short id
- Show a demo risk band: `medium` when the document photo is under 8,000 bytes, otherwise `low`
- Let the same person open the application list and one application's details and photos
- Treat a repeated submit with the same attempt key as the same application

### Language, appearance, and hosting

- English and Hindi
- Themes: Indigo, Emerald, Amber
- Light and dark mode
- URL parameters for flow, theme, language, mode, and embed
- Flutter and React Native WebView examples that load the hosted URL

### Weak network demo

- Fast: submit normally
- Slow 3G: the API waits 2.5 seconds, then saves
- Fail once: the first submit for that attempt returns a temporary failure, and Retry saves it
- A real timeout, offline state, or server error also offers Retry
- After three submit failures, further submits pause for 12 seconds

### Draft

- Keep an unfinished form in the browser
- Restore it after refresh, except in embed mode
- Clear it after a successful submit, sign-out, or Start over

## Out of scope

- Government ID verification
- Face match or vendor liveness
- OCR or automatic document reading
- Sanctions, PEP, or AML screening
- A published npm or pub SDK package
- An admin review queue
- Email verification or password reset

## Acceptance

The demo is acceptable when:

1. A new account can sign in, complete KYC with sample images, and see the saved application.
2. The same account can complete KYB and see that application too.
3. A signed-out visitor cannot open the flow or another account's application.
4. Hindi, theme, and the embed URL change the page as specified.
5. Fail once fails the first submit and Retry saves the application.
6. The Flutter and React Native examples load the hosted embed URL.

## Success for a walkthrough

A reviewer can create an account, switch to Hindi, change the theme, submit with Fail once, retry, and open the saved application. They should also be able to say what the demo does not do: it does not verify identity, liveness, or AML.

# Testing Fidara

Three levels. Run 1 and 2 after every change. Run 3 before printing QR codes and before each release.

| Level | What | How long |
|---|---|---|
| 1. Server tests | API: register, code sign-in, personal icon, progress, reviews, admin | `cd server && npm test` (seconds) |
| 2. Browser test | The whole customer flow in headless Chrome, as iPhone, Android and Instagram | `cd server && npm run e2e` (about 1 min) |
| 3. Real phones | Installing the icon, iPhone storage, camera, emails | 30–45 min, steps below |

## 1 and 2: automatic tests

```
cd server
npm test        # 16 server tests
npm run e2e     # 50 browser checks; needs Google Chrome (set CHROME=/path/to/chrome if not found)
```

`npm run e2e` checks: QR page → registration → personal icon address → Chrome says the app is installable → icon opens the account with empty storage (iPhone case) → Charlotte's welcome → Course 1 → ticking off opens the next course → locked courses → in-app sign-in with an emailed code → the iPhone guide for iOS 26, iOS 18 and Instagram → offline sign-up → the phone check page → no JavaScript errors. Screenshots are saved in `server/e2e-shots/`; look at them after design changes.

What automatic tests **cannot** prove: what a real iPhone does when you tap Add to Home Screen, real emails, the real camera. That is level 3.

## 3. Real phones

### Set up (once per session)

Phones only install apps from an **https** address. Run the server on your PC and open a free tunnel to it:

1. Install the tunnel tool once: `winget install --id Cloudflare.cloudflared`
2. Terminal 1:
   ```
   cloudflared tunnel --url http://localhost:3000
   ```
   It prints an address like `https://quiet-river-1234.trycloudflare.com`. That is your test address (it changes every time you start the tunnel).
3. Terminal 2 (from `server/`), with that address:
   ```
   $env:PUBLIC_URL="https://quiet-river-1234.trycloudflare.com"; $env:SMTP_HOST=""; npm run dev
   ```
   With `SMTP_HOST` empty, every email (welcome link, **6-digit sign-in codes**) is printed in this terminal. To test real emails instead, fill the SMTP settings in `server/.env`.
4. On the PC open `https://…trycloudflare.com/qr.html`. The big code on screen is the box QR for this test address. Scan it from the screen with the phones.

> A new tunnel address is a different website for the phone. Delete old Fidara icons before testing a new address.

**Testing on the live site instead** (`fidara-mu.vercel.app` or the final domain): same steps, but sign-in codes appear in the Vercel function logs (or real email once SMTP is set). While the app is on Vercel, accounts can disappear when the server restarts, so a "server does not know this account" result there is a hosting problem, not an app bug.

### The phone check page

Inside the app, **tap the Fidara logo (top left) 5 times**. You get a green/red list for this phone: installed or browser, registered, account known by the server, icon opens this account, offline support, camera. **Copy this report** and send it with a screenshot whenever something fails. **Reset this phone** clears everything so a test can start again (also delete the icon from the home screen). The page is also at `/check.html`.

### Reset a phone before each test

- **iPhone:** long-press the Fidara icon → Remove App → Delete. Then the phone check page → Reset, or Settings → Apps → Safari → Advanced → Website Data → find the test address → Delete.
- **Android:** long-press the icon → Uninstall (or App info → Uninstall). Then Chrome → ⋮ → Settings → Site settings → All sites → the test address → Delete data.

### Test plan

Write down for each test: phone model, iOS/Android version, browser, pass/fail, and a screenshot of anything odd.

**A. iPhone, Safari (the main path). Do it on iOS 26, and on an older iOS if you have one.**

| # | Do this | It should |
|---|---|---|
| A1 | Scan the QR with the iPhone **Camera** app, tap the yellow link | Open in Safari on “Step 1 of 2 · Registration” |
| A2 | Press Register with an empty form | Show a red message, stay on the form |
| A3 | Fill everything, tick the first box, Register | Show “Step 2 of 2 · Install the app”, “Registration complete”, and the **Add Fidara to your iPhone** guide. A yellow “Tap ••• here” arrow (iOS 26) or “Tap Share here” (older) points at the real Safari button |
| A4 | Check the guide matches your screen | If it doesn't, use “My screen looks different” and note which option matched |
| A5 | Follow the guide on the real phone: ••• → Share → Add to Home Screen → (Open as Web App on) → Add | Each drawn step matches what Safari shows. The Fidara icon (green, yellow paw) appears on the home screen |
| A6 | Go back to Safari | The guide has jumped to the last step; tap **I added Fidara**: it says to open Fidara from the home screen |
| A7 | Tap the **icon** | Opens full screen (no Safari address bar), **without asking to register again**, on “Hey ‹owner first name›! Meet Charlotte” (never the puppy's name in the heading) |
| A7b | Switch back to Safari (still on Step 2) | Within a few seconds it turns green: **Fidara is installed**, “Opened from the home screen on your iPhone” |
| A8 | Tap the big play button | Charlotte's video plays with sound. When it ends, **Course 1** opens (also try “Skip the welcome” on another run) |
| A9 | Play the Course 1 video | Plays inside the page |
| A10 | Tap “Mark Course 1 Complete” | “Course 1 complete. Opening Course 2…”, then Course 2 opens by itself |
| A11 | Go to the home page of the app and tap Course 4 | It is locked and you land on your next course |
| A12 | Close the app fully (swipe it away) and open the icon again | Opens on the welcome page again: “Welcome back, ‹owner›!” with **Continue Course N**; progress is still there |
| A13 | 5 taps on the logo | Phone check: everything green except info rows |
| A14 | Course page → video review → record ~30 s with the back camera → Send | Upload bar, success message; the review email appears in the terminal (or Charlotte's inbox) |

**B. iPhone, the icon does not carry the account (the backup path).** Do A first so the account exists. Then reset the phone (delete the icon, phone check → Reset), open the test address `/?source=pwa` in Safari and add **that** page to the home screen (this icon has no account in it). Open the icon.

| # | It should |
|---|---|
| B1 | Show the registration form **inside the app** (never send you to Safari) |
| B2 | Register again with the **same email**: “Check your email” with a code box |
| B3 | Type the 6-digit code from the terminal/email: your account and progress open in the app |
| B4 | A wrong code says “That code is not right”; “Send a new code” sends a new one |

**C. iPhone, scanned from another app.** Scan the QR with Instagram's camera (or open the link from Gmail/WhatsApp so it opens inside that app).

| # | It should |
|---|---|
| C1 | After registering, Step 2 says “Open this page in Safari first” with **Copy my Fidara link** |
| C2 | Copy, open Safari, paste, go | Step 2 opens in Safari with your registration (not an empty form); continue with A5 |

**D. Android, Chrome (and Samsung Internet if available).**

| # | Do this | It should |
|---|---|---|
| D1 | Scan the QR, register | Step 2 with a yellow **Download App Icon** button |
| D2 | Tap it → Install | The Fidara icon appears (on some phones in the app drawer first) |
| D3 | Open the icon | Full screen, Charlotte's welcome, then Course 1 (same as A7–A13) |
| D4 | If the button does nothing | Chrome ⋮ → “Install app” / “Add to Home screen” must still work; note the phone model |

**E. Robustness.**

| # | Do this | It should |
|---|---|---|
| E1 | Airplane mode on, then register on `/install` | “Saved on this phone”, continues to Step 2. Airplane mode off, open the app: the sign-up reaches the server (check `/admin` or the terminal) |
| E2 | Airplane mode on, open the installed icon | The app still opens (courses text; videos need internet) |
| E3 | Open the welcome email's “Open my Fidara courses” link on a second phone | Same account and progress there |
| E4 | Register a second, different email on the same phone (phone check → Reset first) | Clean start, no data from the first person |
| E5 | Rotate the phone, large text size (iPhone Settings → Display → Text Size) | Nothing overlaps or gets cut off |

### When something fails

Send: which test (e.g. A7), phone model + iOS/Android version, browser, a screenshot, and the **phone check report** (5 taps on the logo → Copy this report). If it is an install problem on iPhone, also say which option in “My screen looks different” matched your screen.

### Before printing the QR codes

All of A, B, C and D pass on the **final domain** (not a tunnel or `vercel.app` address), real emails arrive (welcome link and sign-in code), and the QR is downloaded from `/qr.html` on that domain.

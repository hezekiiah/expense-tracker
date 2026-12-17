# Budget Expense Tracker

A personal expense tracker for 15th and 30th cutoffs, in Philippine pesos. It is a web app you can add to your phone, iPad or laptop home screen (a PWA). No build step: plain HTML, CSS and JavaScript.

What it does: salary per cutoff, a tick-off Sheet, cards / PayLater / installments with due dates (a "Paid" tick lowers the card balance), category budgets with limits, the 50/20/20/10 split, charts, dark mode, a backup file, and optional due-date reminders.

## Use it right now (this device only)

Open the site. It starts with sample cards and numbers: replace them in Settings and the Debts tab. Choose "Use on this device only" if asked. Everything saves in your browser.

## Turn on sync across devices (Firebase, free)

1. Go to https://console.firebase.google.com and create a project.
2. Build > Authentication > Get started > Sign-in method > turn on **Google**.
3. Build > Firestore Database > Create database (production mode). Then open the **Rules** tab, paste the contents of `firestore.rules`, and Publish.
4. Project settings (gear) > Your apps > add a **Web app** (`</>`). Copy the `firebaseConfig` values.
5. Paste them into `firebase-config.js`, commit, and push.
6. Authentication > Settings > **Authorized domains** > add your GitHub Pages domain (`<your-github-name>.github.io`).

After that the app shows "Sign in with Google" and your data follows you. Changes made on one device appear on the others. If two devices change data while offline, the most recent save wins.

## Put it online (GitHub Pages)

Repository Settings > Pages > Build and deployment > Source: **Deploy from a branch**, Branch: `main`, folder `/ (root)`. The address will be `https://<your-github-name>.github.io/expense-tracker/`.

On iPad or iPhone: open it in Safari > Share > **Add to Home Screen**. On a laptop: Chrome or Edge > Install.

## Files

- `index.html`, `style.css`: page and look
- `app.js`: screens and actions
- `store.js`: data, cutoff dates, money math
- `sync.js`: Google sign-in and Firestore sync
- `sw.js`, `manifest.webmanifest`, `icons/`: offline and install support
- `firestore.rules`: makes each person's data private to their own login

## Try it locally

`python3 -m http.server 8000`, then open http://localhost:8000. Add `?today=2026-12-17` to the address to pretend it is another day.

# Shop Photo

For store owners: take a photo of a product, add its name, price and stock, then send the photo to a customer after typing just 1-2 characters.
Data stays on the phone only. Works without internet, no login.

## Features
- Photo from camera or gallery, name, price, stock, category, location
- Photos are compressed automatically on save (longest side 1600px) and stay sharp
- Suggestions from 1-2 characters, forgives one spelling mistake
- Share the photo only in one tap; price and stock are optional
- Send several photos at once, "Show to customer" (full screen, no price)
- Stock − / +, low stock list, total stock value
- Backup and restore
- Light and dark mode (follows the phone, or tap the button at the top)
- Android: long-press the app icon for "New product" and "Search" shortcuts
- Voice search: browser only, where supported (not in the APK)

## Web app
Live: https://dukaan-photo.has2356789.workers.dev (open in Chrome on the phone, then "Add to Home screen").

Deploy again (with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set):

```bash
npx wrangler deploy
```

Run on a computer:

```bash
npx serve www
```

## Android APK
Needs: Node 22+, JDK 21, Android SDK (platform 36).

```bash
npm install
```

```bash
npm run apk
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.
This is a debug APK for testing. The Play Store needs a signed release build.

## Test

```bash
npm test
```

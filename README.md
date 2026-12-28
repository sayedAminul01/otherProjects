# Dukaan Photo

Store owner ke liye: product ki photo khincho, naam / price / stock likho, aur 1-2 akshar type karke turant customer ko photo bhejo.
Data sirf phone me rehta hai, internet ke bina chalta hai, login nahi.

## Features
- Photo save hote waqt apne aap compress hoti hai (lambi side 1600px), saaf dikhti hai
- Camera ya gallery se photo, naam, price, stock, category, "kahan rakha hai"
- 1-2 akshar se suggestion, ek spelling galti maaf, Hindi naam bhi
- Ek tap me sirf photo share; price aur stock bhejna optional
- Kai photo ek saath bhejna, "Customer ko dikhao" (full screen, bina price)
- Stock − / +, kam stock list, total stock ki keemat
- Backup aur restore
- Android: app icon dabaye rakho to "Naya product" aur "Search" shortcut
- Voice search: sirf browser me, jahan supported ho (APK me nahi)

## Web app
Live: https://dukaan-photo.has2356789.workers.dev (phone me Chrome se kholo, phir "Add to Home screen").

Cloudflare par dobara deploy (`CLOUDFLARE_API_TOKEN` aur `CLOUDFLARE_ACCOUNT_ID` set karke):

```bash
npx wrangler deploy
```

Computer par chalane ke liye:

```bash
npx serve www
```

## Android APK
Chahiye: Node 22+, JDK 21, Android SDK (platform 36).

```bash
npm install
```

```bash
npm run apk
```

APK yahan banegi: `android/app/build/outputs/apk/debug/app-debug.apk`.
Ye debug APK testing ke liye hai. Play Store ke liye signed release build chahiye.

## Test

```bash
npm test
```

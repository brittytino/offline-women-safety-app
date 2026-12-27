<img src="public/icon-512.png" alt="Mini the firefly, SHE's logo" width="128">

# SHE: Secure in Her Environment

An Android safety app that works without internet, with a 3D website to show and download it.
No account, no server, no tracking: everything stays on the phone.
Open source under MIT, and built only from open source parts.

**[Download the latest APK](https://github.com/brittytino/offline-women-safety-app/raw/main/public/downloads/SHE.apk)** (Android 7 or newer)

<p>
<img src="public/screens/home.webp" width="19%" alt="Home screen with the SOS button">
<img src="public/screens/near.webp" width="19%" alt="Offline map with nearby police stations">
<img src="public/screens/train.webp" width="19%" alt="Training road">
<img src="public/screens/card.webp" width="19%" alt="Help cards in Tamil">
<img src="public/screens/guide.webp" width="19%" alt="Support guide">
</p>

## What it does

| | |
|---|---|
| **SOS** | Texts up to five contacts with a map link, by SMS. Retries every 30 seconds without signal, sends new positions, keeps going with the screen off. Also in the swipe-down panel and by long-pressing the icon. |
| **Check-in timer** | If she doesn't tap "I've arrived" in time, contacts get her trip details and location. Survives the app being closed and the phone restarting. |
| **Train** | A road of quizzes, real setup quests and an SOS drill, plus Night Walk, a 3D game. Light earned grows Mini, the firefly mascot. |
| **Help** | Offline guides for assault, abuse at home, leaked images, stalking, work, children, spiking and coping. Helplines for India, US, UK and Australia. |
| **Vault** | Notes, photos and voice recordings encrypted with AES-256-GCM behind a PIN. |
| **Map** | OpenStreetMap. Save your area once, then streets, police, hospitals, pharmacies and petrol stations work with no internet. Mark places as safe or to avoid. |
| **Show for help** | Full-screen sentences in English, Hindi, Tamil, Telugu, Kannada and Malayalam, plus a medical card. |
| **Complaint letter** | Answers become a letter for the police, a workplace committee or the cyber cell. |
| **Disguise** | Becomes a working calculator, icon and name included. PIN then `=` opens it; `112` then `=` sends a silent SOS. |

Also: shake for SOS, loud siren, fake call, breathing guide, quick exit.

### Limits worth knowing

- SMS and calls need **mobile signal** (not internet) and SMS balance.
- It does not contact the police by itself. The call button opens the dialer with the number filled in.
- Android can stop background apps on some brands. Turn off battery optimisation for SHE if alerts must run for hours.
- After a restart, the check-in backup starts once the phone has been unlocked, and may run a few minutes late.
- The map needs internet once per area, to save it. OpenStreetMap can miss places or be out of date.
- The link in an SOS text opens openstreetmap.org, so the person reading it needs internet. The coordinates are in the link either way.
- Shake for SOS works only while the app is open.
- A forgotten vault PIN cannot be recovered.

## Develop

```bash
npm install
npm run dev            # website at /, app at /#/app
npm test               # unit tests
npm run build && npx vite preview --port 4173 &
node scripts/e2e.cjs   # whole app, offline, in a browser (needs Playwright)
```

Android needs JDK 21 and the Android SDK (platform 35):

```bash
npm run build:native
cd android
./gradlew testDebugUnitTest          # native logic
./gradlew connectedDebugAndroidTest  # emulator only: sends real SMS
```

### Where things are

- `src/app` screens, `src/game` training and Night Walk, `src/landing` website, `src/lib` shared logic
- `src/lib/osm.ts` offline map tiles and nearby help, `src/app/MapView.tsx` the map itself
- `src/data` guides, helplines and help-card translations. **Review these at least twice a year**; numbers and laws change.
- `src/lib/mascot.ts` Mini's 3D model. After changing it, run `scripts/render-mini.cjs` and `scripts/render-logo.cjs`.
- `android/app/src/main/java/app/she/safety` SMS, GPS, timer and disguise

## Release

1. Put `she-release.jks` and `keystore.properties` in `android/`. Both are git-ignored. **Back them up**: without that key, installed apps can't be updated.
2. Raise `versionCode` and `versionName` in `android/app/build.gradle`.
3. Run `npm run apk`, then copy `android/app/build/outputs/apk/release/app-release.apk` to `public/downloads/SHE.apk`. The website serves it from there.

Or push a tag such as `v2.0.1` and GitHub Actions builds the release. It needs the secrets `SHE_KEYSTORE_BASE64`, `SHE_STORE_PASSWORD`, `SHE_KEY_ALIAS` and `SHE_KEY_PASSWORD`.

Google Play restricts `SEND_SMS`. Publishing there needs an approved permissions declaration for the physical-safety use case.

## Team

Tino Britty J (developer), Vergina Sharley MS (content), Udhaysankar (idea). 

## Licence

MIT, see [LICENSE](LICENSE). Everything that ships is open source; run `node scripts/licences.cjs` after changing dependencies, which refuses anything else and refreshes the list shown in the app.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Tiles by [OpenFreeMap](https://openfreemap.org), drawn with [MapLibre](https://maplibre.org).

Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md). Found a security problem? See [SECURITY.md](SECURITY.md).

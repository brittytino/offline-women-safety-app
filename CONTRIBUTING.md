# Contributing to SHE

People may open this app on the worst day of their life. Please keep that in mind in every change.

## Ground rules

- **SOS comes first.** Nothing may delay it, cover it or turn it into a game.
- **It must work offline.** If a feature needs internet even once, the screen has to say so.
- **No tracking, accounts or servers.** Data stays on the phone.
- **Never blame the survivor**, in guides, quizzes or error messages.
- **Open source only.** Run `node scripts/licences.cjs` after adding a package.
- **Facts need a source.** For helplines, laws and medical advice, link an official page in the pull request.

## Good places to start

- Check a helpline number, or add a country in `src/data/helplines.ts`
- Check or add a language in `src/data/phrases.ts` (native speakers, please)
- Try the app on your phone and report the model, Android version and what happened
- Add missing police stations or hospitals to [OpenStreetMap](https://www.openstreetmap.org); every app that uses it benefits

## Before you open a pull request

```bash
npm install
npm run lint && npm test
npm run build && npx vite preview --port 4173 &
node scripts/e2e.cjs
```

If you touched `android/`, also run `./gradlew testDebugUnitTest` there. Never commit a keystore or real phone numbers.

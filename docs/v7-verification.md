# V7 review candidate — 25 December 2026

This is an experimental branch; no production or store update.

- Retires the old 500–799 periodic notification range in native storage, alarm receiver, and boot restoration. V7 validates a single saved interval (Off, 5, 10, 15 or 30), generation and prayer priority again immediately before playback.
- Moves the free-trial label to the top safe area of the launch screen.
- Expands UI localization, including prayer/audio controls, benefit schedules, privacy, and explicit Hijri month names so ICU cannot return a Gregorian month.
- Islamic knowledge uses the public HadeethEnc API with the current in-app Hijri date and language. It fetches a date-selected entry, retains its attribution link and caches that day. A failed fetch is shown, not fabricated. Sources' own future publication schedule is not controlled by the app.
- Benefit enable confirmation is silent; scheduled reminders include locally stored name and gender when available. No name is transmitted to HadeethEnc.
- Optional Android accessibility key filtering remains disabled unless explicitly configured. It acts on app audio, not other apps. Device compatibility and Google Play review remain unverified.

Local tests: real Chromium (390×844 viewport), all 34 screens and 38 supplication categories on English UI; 12 locale switching and critical labels, date, information (mocked API in browser), splash position and personalized reminder generation. Live API list and detail responses and language list separately checked. Regression tests for periodic scheduling, benefits, native bridge, audio priority, prayer settings, GPS and scroll run against the actual HTML. Not every free-text religious supplication has a verified translation in every language. Physical Android keys, reboot and background alarms, notification display and widget pinning must be checked on an installed device.

Follow-up coverage pass: the first extended non-English audit revealed 133 old supplication headings still in Arabic. Localized those headings, including in Urdu, Persian/Dari, Kurdish, Russian, Indonesian/Malay, Hindi, Turkish and Pashto. The original Arabic supplications remain intact for recitation; their full human-validated meanings are not yet available across all languages.

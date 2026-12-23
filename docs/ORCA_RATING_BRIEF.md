# Task: add a rating and feedback prompt to my apps

Add the same "How do you like it?" prompt to each of my apps. Use each app's own design system, language setup and storage. Do not add a dependency or a server.

## Behaviour

1. Never ask on a new install. Ask for the first time 3 days after the first start.
2. Show a small card on the home screen, not a blocking dialog: "Enjoying APP_NAME? Please give us five stars and a star on GitHub." with five star buttons and "Later".
3. Five stars: open the app's GitHub repository page in the browser and show "Thank you! On the GitHub page, press the Star button." with "Open GitHub" and "Done". After that, never ask again.
4. One to four stars: ask "What should be better? Problems and ideas are welcome." with "Write to us", which opens `https://github.com/OWNER/REPO/issues/new`. Ask again after 90 days.
5. "Later": ask again after 30 days.
6. Settings has a permanent "Feedback and ideas" link to the same issues page, for everyone.

## Rules that must not be broken

- The app never stars a repository for the user. No GitHub sign-in, token or API call for starring. The user presses Star on GitHub.
- No reward, unlocked feature or other incentive for rating or starring. GitHub forbids incentivised and automated starring and can penalise the repository.
- Nothing is sent without the user's click. No analytics, no personal data in links.
- A dismissed prompt stays dismissed for the whole waiting time, also after a restart or update.

## Done when

- One small test covers the timing: new install, before the date, after the date, never.
- The prompt is checked on phone and desktop width, and on right-to-left layout where the app has it.
- Each repository has Issues turned on.

Reference implementation: `web/src/memora/rating.tsx` and `web/src/memora/ask.ts` in https://github.com/Yasora-Labs/YasMemora.

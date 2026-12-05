# What is left

Updated 6 December 2026. Every planned feature is built and on `master`, uploaded with `devvit upload` and installed as **version 0.0.34** on r/flip_and_fry_dev (public, under 200 members). Every multiplayer feature was played on Reddit with two accounts on 5 December, and a first visit was played as a new player on 6 December (both in the build log). Nothing is published, and nothing should be until the hackathon is over. What follows is the work the automated tests cannot prove (it needs your account, your phone or a second account), and the submission steps.

## 1. Tests only you can do

Open **r/flip_and_fry_dev** in the Reddit app on your phone and use the newest "Today on the roof" post. A pass or a problem (a screenshot helps) for each:

| | Test | What to look for |
|---|---|---|
| T1 | **Phone pass** (plan item H2) | Everything readable and easy to tap: Build, Garden, Team, Menu, Goals, the Kitchen, the camera button, help, settings. To see the guided first lunch again: How to play, then "Replay the tour on my next lunch". |
| T2 | **A real night** | Open for a lunch, then a dinner. The result card and the stars appear; the night's plate at the top stays readable during service. |
| T3 | **Daily Kitchen** | Kitchen, then Daily Kitchen; finish a run and find your rank on the board. The next day, race a ghost. |
| T4 | **Online co-op** (needs a friend or a second account on another device) | Kitchen, Couch co-op, Host online. The friend opens the same post, Kitchen, Couch co-op, types your username, Join. Cook a shift together: both screens stay in step. |
| T5 | **Share** | After a kitchen run, Share: a comment with the scorecard picture appears under the post. |
| T6 | **Garden timers on real Redis** | Plant something, use the moderator menu item "Playtest: skip 6 hours of my garden timers", reopen the post and harvest. |

While you test, Claude can stream the server's log (`npx devvit logs flip_and_fry_dev`) and read any errors.

## 2. The submission

Everything for the Devpost form is in [`submission.md`](submission.md): the text for every field, the thumbnail, thirteen gallery images and two videos in [`submission/`](submission/). Still to do, all yours:

- [ ] Upload `submission/flip-and-fry-demo.mp4` to YouTube as **Public** and paste the link into the form.
- [ ] Choose the test post (the newest daily post), and highlight it from the subreddit menu.
- [ ] Optional: the developer survey (the Feedback prize), from [`devvit-feedback.md`](devvit-feedback.md).
- [ ] Submit before **Tuesday 8 December, 6:00 pm PT**.

## 3. Notes that still matter

- **Push notifications** wait on Reddit's beta; the draft application is in [`push-beta-application.md`](push-beta-application.md). Until it is granted, the reminder switch says it is not available and nothing else depends on it.
- **The moderator item "Playtest: skip 6 hours of my garden timers"** is for testing. Remove it from `devvit.json` before the app is published after the hackathon, or any moderator could use it on their own garden.
- **Testing on Reddit from this machine** works without a browser tool. Claude opens a separate Chrome window with a throwaway profile. You sign in there yourself, and Claude never sees the password. Claude drives the window over Chrome's local debugging port, then closes it and deletes the profile. That is how the layout problems at Reddit's real window sizes were found on 1 December.
- **Remaking the media:** `node tools/submission-media.mjs` (the gallery, the thumbnail, the full tour and the game-only cut the demo takes its game shots from; the demo's Reddit footage was filmed by hand) and `node tools/look-shot.mjs docs docs/img` (the README screenshots).

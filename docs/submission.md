# Submission package

Everything the Devpost form asks for, in the form's order, ready to paste. Media is in [`docs/submission/`](submission/) and can be remade with `node tools/submission-media.mjs` (stills, thumbnail, the full tour and the game-only shots in the demo). The videos are not in git (35 MB). They are made locally into `docs/submission/`, and the YouTube upload is the copy to share.

Hackathon: Reddit's Game of the Day (redditgameofday2026.devpost.com). Deadline Tuesday 8 December 2026, 6:00 pm PT (02:00 UTC on the 9th). Judging runs 9 to 16 December, so the app must keep working that week. **Do not run `devvit publish`:** the rules ask entrants not to, and an uploaded (private) app qualifies.

---

## General info

**Project name**

```
Flip and Fry
```

**Elevator pitch** (185 of 200 characters)

```
Build a cozy rooftop restaurant inside a Reddit post. Each day a new headline sets the night: open the doors, cook at the pass, and earn stars that Reddit's server replays and verifies.
```

**Thumbnail** (3:2, under 5 MB): [`submission/thumbnail.png`](submission/thumbnail.png), 1500 × 1000.

---

## Project details

### About the project (paste as is)

```markdown
## Inspiration

Flip and Fry began as *Too Many Cooks*, a 3D restaurant tycoon we had built for the browser with React Three Fiber. Reddit's Game of the Day brief asked for something people come back to every day, and a restaurant already lives by a daily rhythm: you get ready in the morning and open the doors in the evening. So we asked what it would look like if a whole subreddit shared the same evening. Everyone reads the same neighborhood headline (rain on the roof, a critic in town, payday), everyone gets one service, and the street fills with neighbors who can drop by.

## What it does

- **A new headline every day.** The weekday picks the kind of night (a busy boulevard, rain, a critic, payday and more), each told three different ways so it never reads the same twice. It changes how guests walk, wait, tip and pay, and it sets the night's goal.
- **Plan in the morning.** Build your rooftop (tables, planters, lanterns, kitchen equipment), hire and train a crew of animals, set the menu and the prices. The restaurant grows through seven tiers, from a stall to a Legend: a bar with a bartender, a takeaway window, a second floor reached by a staircase and, on Sundays at the top tier, a five-course chef's table.
- **Run the pass at night.** Seat parties, take orders, cook by hand (flip, stir or toss when the marker is in the box, plate in the green zone), serve and clear. Keep a combo going for bigger tips, and handle one decision at a time: a complaint, an allergy, a supplier. Or let your crew carry the night.
- **A chef who teaches you.** On your first visit, Basil, your chef, walks you through a one-minute lunch one tap at a time, then your first table. After that, one new part of the game opens each night with a one-line introduction.
- **Stars that mean something.** When the night ends, Reddit's server replays your service with the same deterministic engine and locks the result. You get up to three stars (the headline's goal, the daily challenges, beating your last night), an award, a kitchen card and a place on today's board. Days with a star build a streak, with flair to match.
- **Between nights.** A rooftop garden on real timers, a workshop, a builder, an order board, the block's weekly party and a shared fridge, and three saved layouts of your room.
- **The Test Kitchen.** The original hands-on cooking arcade, now with nine shifts in three tiers (soups, flatbreads, fries and stir-fries), spills, flickering lights and VIP rushes. A coach can show you the next move, and you can play one chef or two, with touch controls. Every day there is a **Daily Kitchen**: one shared shift with a leaderboard, a streak, and other players' runs to watch and race as ghosts. Cook **online with a friend** on two devices, in lockstep, and share a scorecard picture to the thread.
- **The street is the subreddit.** Neighbors who have the post open come over as guests. Leave your door open for visits, read the bulletin, or help at a neighbor's pass for a night. The app creates each day's post, highlights it and writes a short report on the night before, and moderators name the neighborhood.

## How we built it

- **Devvit Web.** A Hono server runs the rules. Redis keeps each player's restaurant, which changes only through validated actions. Realtime carries the co-op lockstep, media uploads carry scorecards, and the scheduler rolls the day, writes the night report and sends streak reminders. The Reddit API posts, comments and sets flair, and menu actions, settings and triggers give moderators control.
- **The game:** React and React Three Fiber (Three.js) draw an orthographic 3D city. Tailwind and our own small UI kit (a native-dialog modal, switches, toasts) are drawn in the game's style, so the scene fills the screen with the interface on its edges. A Web Audio soundtrack is generated live and follows the weather.
- **A deterministic simulation at the core.** A fixed step, a seeded random source and an action log: the client plays it, the server replays it to score. The same state hash comes out in Chromium, Firefox and WebKit, held there by tests and 96 golden hashes. The kitchen uses its own deterministic trigonometry for the same reason.
- **Testing:**
  - 1,260 unit tests (Vitest).
  - About 270 browser tests (Playwright).
  - Engine-equivalence tests across three browsers.
  - Calibration bots that play many dates to keep the daily goals fair.
  - Playtests on Reddit itself with `devvit playtest`.

## Challenges we ran into

- **A score you can trust.** A browser can't be trusted to report its own night, so the whole simulation had to replay identically on the server. That meant no floating-point drift between browsers and no dependence on frame rate: the kitchen steps every 50 ms whatever the screen does.
- **Two players, two devices, one kitchen.** Online co-op runs in lockstep over Devvit realtime. The host stamps every input a few ticks ahead and sends heartbeats with state hashes, and the guest never steps past what it has been promised.
- **The sizes Reddit really gives a game.** Our first test inside Reddit showed the desktop window is about 724 × 596, and a laptop at 150% scaling gets about 1280 × 537. Our own screenshots had never used those sizes: a side rail covered the headline and buttons overlapped. That, plus honest feedback that the screen looked like a web app, led to the final HUD. The scene fills the screen, everything else sits on its edges, and only what matters right now is shown.
- **Daily without being punishing.** New owners get a gentler goal for their first three nights. Streak freezes cover a missed day, and the bank warns before it takes anything. An unlock ladder introduces each system on the night it becomes useful.

## Accomplishments that we're proud of

- Every official star is replayed and verified by Reddit's server.
- A cozy 3D city that runs inside a Reddit post, on a phone.
- Real-time co-op cooking between two Reddit users, in lockstep.
- A long game (seven tiers, a garden on real timers, a second floor) alongside a two-minute daily ritual.
- 84 planned features shipped, each with a dated decision in our build log.

## What we learned

- Test inside the real container early: Reddit's windows were not the sizes we had designed for.
- Determinism pays for itself. Once the engine was pure (a saved state plus a log gives a receipt), fair scores, replays, ghosts and co-op almost came for free.
- Less HUD is more. Show two tasks, not seven; put information where the eye already is; keep the middle of the screen for play.

## What's next for Flip and Fry

- Publish after the hackathon and open it to more communities, each with its own neighborhood name and board.
- Seasonal headlines and festivals, more dishes and decor sets, and themed weeks the subreddit votes on.
- Push reminders once Reddit enables them for the app, and more ways to visit and help neighbors.
```

### Built with

```
devvit, devvit-web, reddit, reddit-api, redis, typescript, react, three.js, react-three-fiber, drei, webgl, vite, tailwindcss, hono, node.js, zod, web-audio-api, react-hook-form, lucide, vitest, playwright, eslint
```

### "Try it out" links

- Play: `https://www.reddit.com/r/flip_and_fry_dev/` (open the newest "Today on the roof" post)
- App page: `https://developers.reddit.com/apps/flip-and-fry`
- Code: `https://github.com/hatif03/flip-and-fry`

---

## Project media

**Image gallery** (each 1500 × 1000, 3:2, under 5 MB), in this order, with a caption for each:

| File | Caption |
|---|---|
| [`01-the-rooftop.png`](submission/gallery/01-the-rooftop.png) | The rooftop on a rainy day: today's headline and goal, what wants you, and the doors ready to open. |
| [`02-build.png`](submission/gallery/02-build.png) | Build: place a table on the grid; you pay only when it fits. |
| [`03-garden.png`](submission/gallery/03-garden.png) | Between nights: a rooftop garden on real timers, a workshop and the order board. |
| [`04-team.png`](submission/gallery/04-team.png) | Hire, train and give each cook a station. |
| [`05-service.png`](submission/gallery/05-service.png) | The night: guests arrive, the pass fills, the bills are on the line. |
| [`06-result-card.png`](submission/gallery/06-result-card.png) | Reddit's server replays the night: stars, an award and today's board. |
| [`07-the-neighborhood.png`](submission/gallery/07-the-neighborhood.png) | The neighborhood: the whole city around your rooftop. |
| [`08-bar-and-takeaway.png`](submission/gallery/08-bar-and-takeaway.png) | Tier 4: a bar with a bartender and a takeaway window. |
| [`09-second-floor.png`](submission/gallery/09-second-floor.png) | Tier 6: a staircase opens a second floor. |
| [`10-test-kitchen.png`](submission/gallery/10-test-kitchen.png) | The Test Kitchen: cook by hand, alone, with a friend, or in the Daily Kitchen. |
| [`11-cooking.png`](submission/gallery/11-cooking.png) | Tickets, stations and a combo: the hands-on arcade. |
| [`12-last-call.png`](submission/gallery/12-last-call.png) | Last Call: spills, flickering lights and VIP rushes. |
| [`13-on-a-phone.png`](submission/gallery/13-on-a-phone.png) | On a phone: planning, a service and the result card. |

**Video demo link:** upload [`submission/flip-and-fry-demo.mp4`](submission/flip-and-fry-demo.mp4) (56 seconds, 1280 × 720, with a voiceover) to YouTube as **Public** (the rules say "publicly visible"; Unlisted is not enough), then paste its link. Judges are not required to watch past one minute, so this cut covers the whole game in under a minute.
[`submission/flip-and-fry-full-tour.mp4`](submission/flip-and-fry-full-tour.mp4) (1 minute 52 seconds) shows every feature at a slower pace. Put it in the README or a comment, not in the form.

The demo is cut from two sources. Half of it was filmed on Reddit itself (r/flip_and_fry_dev, version 0.0.33, 5 December) from two test accounts in desktop Chrome: today's post, a hosted dinner with both players side by side, the host's night card thanking the helper, a neighbor's kitchen post, the owner's bulletin note and the results thread. The rest (title, building, a solo service, the garden, the Test Kitchen, the tiers and the end card) comes from `tools/submission-media.mjs`, with the stand-in daily post the docs screenshots use; that tool now writes it to `flip-and-fry-game-cut.mp4`, so remaking the media never overwrites the demo. The full tour is all from the game. The rules ask for "footage that shows the Project functioning on the device for which it was built": the Reddit shots are that, on desktop. The demo has 3.5 seconds to spare, so a few seconds of a phone opening the post in the Reddit app would still fit under a minute.

The voiceover is Kokoro, an open-source voice model (Apache-2.0, the "Heart" voice), run offline on the author's machine. It reads one line per shot as its caption appears. [`submission/flip-and-fry-demo-silent.mp4`](submission/flip-and-fry-demo-silent.mp4) is the same cut without it, for recording a human voice over these lines:

| Starts | Line |
|---|---|
| 0:00 | This is Flip and Fry, a rooftop restaurant. |
| 0:03 | Every day brings a new post, and a new headline. |
| 0:07 | Build your rooftop: tables, planters, lanterns. |
| 0:11.5 | Then open the doors for one night. Seat, order, cook, serve, clear. |
| 0:17 | Or cook together. Here, two Redditors share one kitchen. The host runs the night, a neighbor helps at the pass, and both screens stay in step. |
| 0:27.5 | The night's card counts every dish the helper cooked. |
| 0:31.5 | Post your kitchen, and neighbors drop by as guests. |
| 0:35 | You get a note. |
| 0:37.5 | Every result lands under the day's post. |
| 0:40.5 | Between nights, a rooftop garden grows on real timers. |
| 0:45 | In the Test Kitchen, you cook every dish by hand, solo or with a friend. |
| 0:50.5 | Grow through seven tiers, to a chef's table. |
| 0:53.5 | Flip and Fry. Play today's post on Reddit. |

---

## Additional info (for judges, not public)

| Field | Answer |
|---|---|
| Sponsor / special prizes | **Feedback Awards** only if you complete the developer survey (notes for it are in [`devvit-feedback.md`](devvit-feedback.md)). **Devvit Helper Award** only if you helped other developers on r/Devvit or Discord. Otherwise leave both unticked. |
| Reddit username | `u/ho1505` (the account the game greets on the playtest; change it if you submit from another) |
| developers.reddit.com app page | `https://developers.reddit.com/apps/flip-and-fry` |
| Link to test post | The newest "Today on the roof" post on r/flip_and_fry_dev, for example `https://www.reddit.com/r/flip_and_fry_dev/comments/1yd3i45/today_on_the_roof_sat_5_dec/`. Every daily post opens the current day's game, so an older post keeps working through judging. Highlight it from the subreddit menu, **Highlight today's post**. The subreddit is public. A judge who has never played gets the guided one-minute lunch; Settings (top right) → **Show everything** opens every tab at once. |
| Nominate a most helpful user | Leave blank unless someone helped you. |
| Is this submission a ported game? | **Yes** (this also enters you for Best Ported Daily Game; "you must own the original app/IP", which you do). |
| Link to the original game | `https://github.com/hatif03/flip-and-fry/tree/pre-devvit` (the browser game *Too Many Cooks*, before the Reddit work began on 18 November 2026) |

### What was significantly updated during the hackathon (if asked)

The rules ask a port to explain what changed during the submission period. All of this was built between 18 November and 8 December 2026:

1. The restaurant is saved on Reddit (Redis) and changed only through validated actions.
2. The simulation became a deterministic action-log replay, and the server's replay is the only source of a score.
3. A daily headline, shared daily challenges, stars, a streak and flair.
4. Seven tiers, a garden on real timers, a workshop, a builder, a bar, a takeaway window, a second floor and a chef's table.
5. The Test Kitchen: nine shifts, events, a coach, a Daily Kitchen with a leaderboard and ghosts, online co-op over realtime, and shared scorecards.
6. Every neighborhood feature: visits, the bulletin, helping at a neighbor's pass, daily posts and reports.
7. A new game HUD over a full-screen scene, with its own UI parts.

Every decision, including the refused ones, is dated in [`build-log.md`](build-log.md).

---

## Checklist

- [x] App uploaded (private) and installed on r/flip_and_fry_dev, version 0.0.34 (6 December).
- [x] Subreddit public, with under 200 members.
- [x] Detailed README in the repository root: how to play, what is on Reddit, how it works.
- [x] Public repository with the MIT licence; the `pre-devvit` tag marks the original game.
- [ ] Upload the demo video to YouTube (Public) and paste the link.
- [ ] Pick the test post and highlight it.
- [ ] Optional: the developer survey before the deadline (Feedback Awards).
- [ ] Your own tests T1 to T6 on the review page (a phone pass, a real night, the Daily Kitchen, online co-op, sharing, garden timers).
- [ ] Do not run `devvit publish` until the hackathon is over.

# Build log

This is the running record for Flip and Fry (formerly Too Many Cooks) on Devvit. The plan lives in `docs/hackathon-plan.md`. This file says why each choice was made, including the ones made before the first line of the port.

New entries go at the top, under this introduction. Use the format at the bottom. Do not record secrets, access tokens, or private user data.

## 2026-12-06 — A first visit played as a new player, and five fixes to the guide

**Decision:** before submitting, the first session was played from the start as a player the server had never seen, at the sizes Reddit gives the game: 724 × 596 (the desktop modal) and 375 × 596 (the phone view). The play covered the guided lunch, the result card, buying the first table, a dinner and the second night's new tabs. Every step of the guided lunch worked. Five things confused the player or hid something, and they are changed:

1. **The first result card explained the wrong stars.** Its lesson listed dinner's stars (tonight's goal, two of three challenges, a better night) right under the three lunch stars it sits beneath (5 guests in profit, a 4.0 rating, a ×4 combo). It now says the stars are the lines above it, then what dinner adds. ([RedditLayer.tsx](../src/management/RedditLayer.tsx))
2. **The first table started on the first free tile, not a cosy one.** The guide said "tap a gold tile" while the placement bar said "gold rings need a clear aisle". Tapping the gold rings by the chairs pushed the table off the terrace, and it showed Blocked. A bought table now starts on a cosy spot that fits, when there is one. The guide then says "This spot is cosy ✦ … Tap Confirm"; anywhere else it asks for a gold-tinted tile. ([layout.ts](../src/management/layout.ts) `startSpot`, [tour.ts](../src/management/tour.ts))
3. **Lunch stayed selected after the guide said dinner was open**, so the next Open started a second lunch. Dismissing dinner's introduction card now selects dinner. ([Coach.tsx](../src/management/Coach.tsx))
4. **The cards after the first lunch came in a confusing order:** dinner is open, then Goals, then dinner explained, then a Goals tip. Dinner's card now follows the guide's last card, and the Goals card sits next to its tip. The guide's last card no longer repeats dinner's length and challenges. ([ladder.ts](../src/management/ladder.ts), [tour.ts](../src/management/tour.ts))
5. **The restaurant hid behind the night bar during service in the desktop modal.** The camera framed the room above the pass, but not below the bar across the top. Where that bar spans more than half the screen (the modal, a phone), the room is now framed between the bar and the pass. It is smaller there, but in view. Wider windows are unchanged. ([ManagementGame.tsx](../src/management/ManagementGame.tsx), [RestaurantScene.tsx](../src/management/RestaurantScene.tsx), [TonightBar.tsx](../src/management/TonightBar.tsx))

**Why:** a judge opens the post once. The guide has to work the first time, and what it says has to match what is on the screen.

**Refused:**

- **Greying out Cook while every station for the dish is busy.** With one grill, Cook on a burger is refused while the chef is using it. The note that appears ("Every charcoal grill is busy") says why, and the limit is part of the game.
- **A shorter pass on short screens, to make room for the scene.** The pass is how the night is played.
- **Framing the room below the bar on every screen.** In Fullscreen the room sits beside the bar, so it would have shrunk for nothing.

**How it was played:** Vite served the game in a headless Chrome. The server's own game code answered its requests from an in-memory store, so no Reddit account was used. The new tests cover the star lesson, the cosy start spot, the guide's text, the order of the cards, dinner being selected and the framing at 724 × 596 and 1280 × 537.

Devvit or third party: none added. Uploaded with `devvit upload` and installed on r/flip_and_fry_dev as version 0.0.34 (private, never `devvit publish`). Plan: [`plan-v5.md`](plan-v5.md), log, 6 Dec.

## 2026-12-05 — The voiceover is Kokoro, not a Windows voice

**Decision:** the author found the built-in Windows voice (below) too robotic and asked for one that sounds natural, is used professionally and is free. The demo's voiceover is now Kokoro, an open-source voice model with 82 million parameters, in its "Heart" voice, the highest-rated in its voice list. It reads the same 13 lines at their same times. Every line fits its shot at normal speed, and the mix is at -16.4 LUFS with peaks at -4.4 dB.

**Why:** Kokoro sounds close to a human narrator and is widely used for narration. Its model and voices are Apache-2.0, so commercial use is allowed. It runs offline on the CPU, so the script still never leaves the machine.

**Refused:**

- **Online neural voices** (Edge's read-aloud service through unofficial tools, or a cloud speech account), for the reason given below.
- **Models whose weights are for non-commercial use only**, such as XTTS-v2 and F5-TTS.
- **Larger models that want a GPU.**

Devvit or third party: `kokoro-js` 1.2.1 (Apache-2.0) and the `onnx-community/Kokoro-82M-v1.0-ONNX` model (Apache-2.0, full precision). Both were used once, from a scratch folder outside the project. Neither is a project dependency. Docs: `docs/submission.md`.

## 2026-12-05 — The demo has a voiceover in a voice built into Windows

*Replaced the same day: the author found this voice too robotic, so the demo uses Kokoro (above).*

**Decision:** at the author's request the demo has a voiceover. It is 13 lines (131 words), one per shot, each starting as its caption appears. The voice is Microsoft Zira, the text-to-speech voice built into Windows (`Windows.Media.SpeechSynthesis`). Each line was spoken on its own, trimmed and checked against its shot. Then the lines were mixed at their times with `ffmpeg-static`, at -16 LUFS with peaks at -4 dB. One line ran long and is spoken 6% faster. The silent cut stays beside the demo as `flip-and-fry-demo-silent.mp4`, so a human voice can replace this one; the lines and their start times are in `docs/submission.md`.

**Why:** a built-in voice needs no download, no account and no online service, and the script never leaves the machine.

**Refused:**

- **Online neural voices** (Edge's read-aloud service through unofficial tools, or a cloud speech account). They sound more natural, but they send the script to a third party, and their terms for this use are unclear.
- **An open-source speech engine and voice model downloaded for one video.** It would be a new third party, and each voice has its own license to check.

Devvit or third party: none added. Docs: `docs/submission.md`.

## 2026-12-05 — The demo video shows two Redditors on Reddit

**Decision:** the demo (`docs/submission/flip-and-fry-demo.mp4`, 56 seconds) was recut after the multiplayer testing below was finished, so that about half of it is filmed on Reddit itself: r/flip_and_fry_dev on version 0.0.33, two test accounts in desktop Chrome. The Reddit shots, in order:

- today's post opening the game
- a hosted dinner with the host and the helper side by side
- the host's night card ("A neighbor cooked 4 dishes at your pass, 3 perfect")
- a neighbor's kitchen post opening the game at their kitchen
- the owner's bulletin note from the other account's visit
- today's results thread

The game-only shots come from the earlier cut: title, building, a solo service, the garden, the Test Kitchen, the tiers and the end card.

**How:** two windows, signed in by the author and held at 1280 by 720, recorded with Chrome's own screencast over the DevTools protocol (the capture `tools/submission-media.mjs` uses). The clips were cut and captioned with `ffmpeg-static`, in the demo's caption style.

**Why:** the rules ask for footage of the project "functioning on the device for which it was built". The multiplayer features only show with two real people.

**Refused:**

- **Showing a visit's result screen.** Both accounts had already visited each other that day, and the once-a-day rule refused a second visit. The demo shows the kitchen post's card and the note the earlier visit left. Faking a visit, or adding a third account, was refused.
- **A filming script in `tools/`.** The footage depends on live Reddit state and two signed-in windows, so a script could not remake it anyway.

`tools/submission-media.mjs` now writes its own short cut to `flip-and-fry-game-cut.mp4`, so remaking the media never overwrites the demo.

**Platform:** for 15 to 20 minutes after 0.0.33 was uploaded, Reddit's webview host answered many of its files with 503 (`docs/devvit-feedback.md`, row 20). Filming waited until every file loaded.

Devvit or third party: none added. Code and docs: `tools/submission-media.mjs`, `docs/submission.md`, `README.md`.

## 2026-12-05 — A helper runs the night again when an action reaches it late

**Decision:** on a busy hosted night on Reddit (two accounts, a bot cooking on each side, a timing monitor in both games), the helper's screen kept saying "You drifted out of step" about every five seconds. The monitor showed why. The host's commit requests took 476 ms at the median, 1.26 s at the 90th percentile and up to 4 s, and each waited for the one before it. So 44 of 207 actions reached the helper after the 1.5 s they are stamped ahead, and each one put the helper out of step until the next checksum. Three changes, in version 0.0.33:

- **A late action.** The helper keeps the host's opening snapshot and every stamped action. When one arrives after its tick, it runs the night again from the opening to where it was, so it never drifts. A whole night runs in 55 to 75 ms in Node. `follow` and `replay` in `src/client/coop.ts`.
- **A resync.** It used to wipe whatever arrived while the server's answer was on its way, so the helper drifted again at the next checksum. Now the server's log comes first and what arrived meanwhile goes after it. Once the realtime channel connects (`onConnect`), a new helper also tops up its log quietly, so the gap between the snapshot and the channel no longer causes the first drift after joining.
- **The order of the log.** The server ranked each logged action by its tick alone, and Redis sorts equal ranks by their text. Actions on the same tick, which a busy pass makes often, came back in a different order than the host applied them, so every resync rebuilt a slightly different night. `rank` in `src/server/core/coop.ts` adds the order the host stamped them.

**Why:** the helper should see the host's night, every time, without a notice. The host's own screen and the night the server locks were never affected.

**Refused:** a longer input delay, because every tap in a hosted night would wait 3 s or more and the slowest requests took 4 s anyway. Keeping the helper a few seconds behind the host was also refused, because the helper's own taps would show 4 to 5 s late. So was a protocol where the helper never steps past what the host has confirmed, because it needs a heartbeat request every second.

Devvit or third party: realtime (`onConnect` is new), Redis. No new permission or library.
Code or plan: `src/client/coop.ts`, `src/server/core/coop.ts`, tests in `src/test/coop-client.test.ts` and `src/test/coop-server.test.ts`.

## 2026-12-05 — Two real accounts on Reddit: what broke, and how it was fixed

**Decision:** every multiplayer feature was played on Reddit itself with two real accounts, the app owner and a brand-new player, on private versions 0.0.26 to 0.0.32 (installed on r/flip_and_fry_dev with `devvit upload`, never `devvit publish`). Everything that broke was fixed in the same pass:

- **Shift keys.** Doors, reminders and result posting only looked for a dinner, so a lunch or banquet player was treated as having not played. `runOfDay` in `src/server/core/game.ts` checks dinner, banquet and lunch. Hosting a lunch was refused the same way; `liveOpen` finds whichever service is open.
- **Hosted service, lost taps.** Our own caps (60 helper taps and 90 commits a minute) were reached within a minute by two busy players, and every later tap was dropped without a word. The caps are now 300, the host sends its stamped actions in batches of up to 20 (`COMMIT_BATCH`), and both sides retry a busy server (`src/client/coop.ts`).
- **Hosted service, repeated taps.** Nothing shows for the 1.5 s co-op delay, so people tap again. The copies filled the night's 400-action log, every later commit was refused, and the helper drifted for the rest of the night. `CoopHost.stamp` (`src/management/coop.ts`) now drops a tap identical to that pair of hands' last one still on its way. On Reddit afterwards, a full dinner with both accounts logged 192 actions from 477 helper taps, with no failed request and both screens identical at the close.
- **Credit and labels.** The host's card now says how many dishes the neighbor cooked (`cooked.helped`), and an online Test Kitchen guest is labeled Chef 2, not Chef 1.
- **Posting as the player before approval.** Reddit quietly posts other players' comments as the app account, with no name on them. For the app owner it at first refused outright ("refresh token not found in cache"); a few hours later the owner's comments went through under their own name. `noUserToken` in `src/server/reddit.ts` posts through the app when the token is missing, and any comment that ends up under the app's name is edited to begin with `u/<player>:`. A kitchen post's title and card name its owner. Any other refusal, such as a ban, still stands.
- **Following.** `subscribeToCurrentSubreddit` is refused for everyone before approval. The error now points to Reddit's own Join button, which is the playtest path.
- **Looks.** The inline splash still used the pixel font and hat. It now matches the HUD: a cream plate, Fredoka, the chef's-hat badge and the orange button. The Test Kitchen pause dialog lost a sideways scrollbar.

**Why:** the judges play the private version, so anything that only works after approval needs a path that works now.

**Only after approval (publish):** comments and kitchen posts by the player's own account, and following from inside the game. Until then the app posts them with the player's name, and following is Reddit's Join button. Publishing to unblock them was refused: the hackathon rules ask entrants not to publish, and the private upload qualifies.

**Left as is:** the "Show everything" switch resets with each upload, because the webview origin, and so `localStorage`, changes with each version. (A helper who joined just before the realtime channel connected used to miss a tap or two and resync once; that is fixed in the entry above.)

Devvit or third party: realtime, Redis, Reddit API (`runAs` USER and APP, `Comment.edit`), media. No new library.
Code or plan: `src/management/coop.ts`, `src/server/core/coop.ts`, `src/client/coop.ts`, `src/server/reddit.ts`, `src/server/core/{game,doors,notify,social,kitchen-post}.ts`, `src/client/splash.*`, `src/components/KitchenUI.tsx`.

## 2026-12-01 — The submission package: every form field, media from the game, and the docs brought up to date

**Decision:** the Devpost form is answered field by field in [`docs/submission.md`](submission.md): the name, a 185-character pitch, the story in the form's seven sections, 22 built-with tags, the try-it-out links and the judges-only answers. The media comes from the running game, made by `tools/submission-media.mjs` with the same stand-in daily post as `tools/look-shot.mjs`:
- A thumbnail and thirteen gallery images, each 1500 by 1000 (3:2).
- A captioned demo cut under a minute, and a full tour of every feature.
- The kitchen clips show a real shift played by the pilot and replayed with `engine.watch`, stepped forward to the busy part.

The videos are filmed on the real GPU (Chrome's own headless mode, 59 frames a second) from Chrome's screencast, which starts when the scene is set and gives every frame its capture time. Two things failed first:
- **The software renderer** drew about 4 frames a second.
- **Playwright's built-in recorder** fell about five seconds behind while the dev build loaded, so the clicks showed up after their captions.

The videos are not in git (31 MB); the YouTube upload is the shared copy.

The `pre-devvit` tag (the original browser game) is now on GitHub, so the "ported game" link works. The README, `remaining-work.md`, `testing.md`, `architecture.md`, `design-decisions.md`, `how-it-was-built.md` and the docs index now describe the game as it is on 1 December.

**Checked against the rules** (`docs/devpost/`): "Please do not submit your app for publishing… Once uploaded to Devvit, the app can remain private to qualify." So the app stays uploaded and unpublished. The submission needs:
- The app listing link.
- A README in the root.
- A public test subreddit and post.
- A description.
- Optionally, a video under a minute, publicly visible on YouTube or similar.

**Refused:**
- A thumbnail drawn outside the game.
- A video over a minute for the form (judges stop at one minute; the longer tour is for the README).

Recording on the Reddit post itself needs a signed-in browser, so it is offered to the author: the rules ask for footage of the game "on the device for which it was built", and a few seconds of the phone opening the post would add that.

Devvit or third party: none added. `ffmpeg-static` (already a dev dependency) cuts the video. Code: `tools/submission-media.mjs`; docs: `docs/submission.md`, `docs/submission/`, `docs/remaining-work.md`.

## 2026-12-01 — A game HUD over a full-screen scene, and our own UI parts instead of shadcn

**Why:** the author found the screen cluttered, and the nav and buttons too much like a web app ("SaaS-like"). They asked for the scene to take the whole screen with everything on top, and for slightly smaller buttons. They also asked for the shadcn components to be replaced with our own, in the game's style. Last year's Daily Games winners point the same way. The best game was a cozy 3D builder praised for "thoughtful user experience… ease AND intricacy", and the mobile award went to "simple tapping".

**Decisions:**
- **The scene fills the screen.** The restaurant no longer sits between a header bar and a dock. Everything floats on the edges and the centre stays for play.
- **Top left:** a slim name plate (the name, the day and the time).
- **Top right:** the resources as game counters (cash, then reputation in a gold coin), and round help and settings buttons.
- **The left column:** the day's headline plate (the night's status and the speed pill while the doors are open). Below it, what wants you as chips: two at a time, the ready ones first, the rest behind a "+N" chip. The challenges and the latest receipt are two chips, not a card.
- **Removed from the screen:** the milestone card (it is in Goals), the seats and cosiness line, and the event line. The save state and the weather are one tiny line at the bottom edge.
- **Bottom left:** the five tabs as round icon buttons with outlined labels.
- **Bottom right:** the shift picker, a round Kitchen button and the one big Open button.
- **The camera:** a small round cluster at the right edge.
- **Panels:** a plate on the right on a desktop, a sheet above the Open button on a phone.
- **One UI kit in `src/index.css`:** a 3 px ink outline, cream plates and a hard ink drop instead of soft shadows. Controls press down when tapped. `.paper` and `.game-button` moved to the same look, so every panel follows.
- **Sizes:** on a phone every control is still at least 44 px. From 640 px wide the round buttons are 36–40 px, which is the "slightly smaller" asked for. The tests check this through one rule in `src/test/targets.ts`.

**Our own parts (`src/components/game/`):**
- A dialog on the native `<dialog>`: focus stays inside, and Escape or the backdrop closes it.
- A switch, a radio group with arrow keys, and a collapsible.
- Toasts in a popover, so a toast shows above an open dialog.

They keep the names the screens already used, so only the imports changed.

**Removed:** `src/components/ui` (the shadcn kit) with its scaffold test and the unused `use-mobile` hook. Also 116 packages: every `@radix-ui` package, `sonner`, `cmdk`, `vaul`, `embla-carousel-react`, `input-otp`, `react-day-picker`, `date-fns`, `recharts`, `react-resizable-panels`, `next-themes` and `class-variance-authority`.

**Refused:**
- Hiding the reputation and the save state entirely (players should see them).
- A collapsible "tasks" drawer (the chips already fold to two).
- 36 px buttons on phones (below the 44 px touch target).

**Tests changed on purpose:**
- The capital warning now floats on the scene, so its test checks that no panel covers the alert or Pause.
- The garden strip test taps "+N" for the rest.
- The stand-in scenes in two tests put their tile buttons mid-screen.
- One new test checks the scene fills the screen and the HUD's corners never overlap. It runs at 1280×537, 724×596, 660×596, 375×596 and 1440×900.

Devvit or third party: none added; the packages above dropped. Code: `src/management/ManagementGame.tsx`, `TasksStrip.tsx`, `BusinessUpdates.tsx`, `RedditLayer.tsx` (the headline and the shift picker), `TonightBar.tsx`, `CashRegister.tsx`, `NoticeBanner.tsx`, `KitchenPostCard.tsx`, `CoopPanel.tsx`, `CapitalWarningBanner.tsx`, `BulletinReader.tsx`, `Coach.tsx`, `Panels.tsx`, `src/components/game/*`, `src/index.css`, `src/App.tsx`.

## 2026-12-01 — Fitting the sizes Reddit really gives the game (found in a playtest)

**How it was found:** the first test on Reddit itself (a playtest build on r/flip_and_fry_dev, opened in a signed-in browser). Reddit gives the game three shapes that local screenshots never used:
- **The desktop modal:** about 724 by 596.
- **Fullscreen on a laptop at 150% scaling:** about 1280 by 537.
- **The phone view:** 375 by 596 in the owner's Mobile preview.

**Decisions:**
- **The nav rail only where it fits.** The left rail needs about 382 px of height, but it was centred at any desktop width, so on short windows it covered the evening banner, the task chips, the updates card and the dock. It now appears only from 1024 px wide **and** 640 px tall (a `rail:` variant). Shorter windows keep the nav in the bottom dock, as on a tablet.
- **Everything on the left stays beside the rail.** Where the rail shows, the header strips, the milestone card and the updates card start to its right.
- **The milestone card moves into the header's flow.** On Reddit it sat under the task chips at every height. It now follows below whatever the header holds, and hides on windows under 640 px tall.
- **Below 1024 px wide, the dock uses the compact stacked tabs.** The row tabs ran into the Test Kitchen button in the desktop modal.
- **The updates card sits above the shift picker below 1280 px wide.** It covered Lunch.
- **The task chips stop before the camera buttons.**
- **The Test Kitchen menu:**
  - The day's card (the catering gig, or today's shift) is now in the menu column above the headline. As a fixed card it covered the top of KITCHEN RUSH and its hat at every size.
  - Short windows get a smaller headline and no tagline, so Let's cook stays on screen.
  - The scores line says "saved on Reddit" on Reddit, where `arcade-sync` keeps them, and "on this browser" elsewhere.

**Platform limit and the way around it:** Tailwind 3 turns off `max-sm:` and `min-[420px]:` across the whole app as soon as `screens` holds a raw media query (the cash register test caught it). So `rail:` and `short:` are plugin variants instead. They are scoped under `html` because Tailwind writes plugin variants before its breakpoints, so `sm:` to `xl:` would otherwise win.

**Refused:**
- A rail that shrinks on short windows (it still collides at about 540 px).
- Measuring the header in JavaScript.
- Raw `screens` entries.

**Checks:** two browser tests in `reddit-layer.browser.test.tsx` and one in `test-kitchen.browser.test.tsx`. Each fails on the old layout. They cover:
- The rail clears the strips and the card at 1280 by 800.
- At 1280 by 537 the nav is docked and nothing overlaps.
- Every dock button has its own room at 724 and 660 wide.
- The day's card is clear of the headline's hat, and Let's cook is on screen, at 1280 by 537, 724 by 596 and 375 by 596.

Devvit or third party: a playtest upload only, no publish and no new permission. Code: `tailwind.config.ts`, `src/management/ManagementGame.tsx`, `BusinessUpdates.tsx`, `TasksStrip.tsx`, `src/components/KitchenUI.tsx`, `src/arcade/TestKitchen.tsx`, `src/arcade/DailyShiftCard.tsx`, `src/index.css`.

## 2026-12-01 — The second floor (plan v5, P13)

**Decision:** at tier 6 a **staircase** ($900, one tile) opens a second floor, a 10 by 10 room above the terrace.
- **The grid:** the engine keeps its one grid; the second floor is ten more columns (x 14 to 23) that exist only once there is a staircase. They never touch the ground floor side by side; the only way up is the staircase tile. The path search links the staircase to its landing, the same place one floor up.
- **Climbing:** a walker who reaches the stairs steps straight up, so nobody ever stands between the floors.
- **Walking farther:** guests and servers walk to the stairs and on from the landing, so a table upstairs is a longer walk and layout matters again.
- **Placement rules:** one staircase, on the ground floor, in the first ten columns (the floor above is ten wide), with its landing kept clear. The stairs cannot be sold while the second floor is furnished. Cosiness counts only on a piece's own floor.

**Camera and Build on both floors:** an F1 / F2 button (shown once there is a staircase) switches the scene between floors. The second floor is drawn over the terrace's first ten columns as a raised cream deck with rails and the top of the stairs, and the ground floor's furniture, guests, staff and labels are hidden. Build works on either floor: the grid, the preview and the shop place on the floor in view.

**Checks:** paths reach an upstairs table only through the staircase, and the floors touch nowhere else. The placement rules hold. The tier gate works. A night with only upstairs tables serves its guests, with nobody standing between floors. An upstairs night replays to one hash. The 96 golden hashes are unchanged, since no saved park has a staircase.

**Frame time:** showing one floor at a time keeps the draw calls near one room's worth (the deck is one instanced batch). As with X8, it was measured only on a software renderer, so the real phone check belongs to H2.

**Refused:** drawing both floors stacked (the upper deck would hide the room below from the camera). A second floor wider than ten (it would overhang the building). An elevator.

Devvit or third party: none. Code: `src/management/types.ts` (`UPSTAIRS_X`, the staircase, furniture x up to 23), `layout.ts` (bounds, the staircase link, the rules), `engine.ts` (the climb, one staircase, no selling it under a furnished floor), `actions.ts`, `decor-sets.ts`, `scene-floor.ts`, `RestaurantScene.tsx` (`UpperDeck`, the floor filter), `Agents.tsx`, `RestaurantLabels.tsx`, `ManagementGame.tsx` (the F1 / F2 button), `FurnitureView.tsx`, `Panels.tsx`, `InteriorsPanel.tsx`, `help-content.ts`; tests `second-floor.test.ts`, `restaurant-grid.test.ts`.

## 2026-12-01 — Online kitchen co-op in lockstep (plan v5, V4)

**Decision:** two friends can cook one Test Kitchen shift on two devices. In co-op mode, "Host online" opens a room for the chosen shift; the friend types the host's username and taps Join. The host plays chef 1 and the friend chef 2, each with their own keyboard or touch controls. Two chefs on one keyboard is unchanged.

**How it works:** the hosted-service pattern of the restaurant (`src/management/coop.ts`), at the kitchen's 20 steps a second (`src/game/kitchen-coop.ts`).
- **Only inputs cross the wire.** The host stamps every change of either chef's stick or buttons six ticks (0.3 s) ahead of its own clock: its own at once, the friend's when the request arrives. Every device applies a stamp on its tick.
- **The heartbeat.** Every ten ticks the host promises that every stamp up to a tick has been sent, with a hash of its kitchen.
- **The friend never steps past that promise.** A slow message makes the friend's kitchen wait, never drift, and a differing hash ends the shift with a message to start again.
- **Both start alike.** Both kitchens start from the same plain shift (no restaurant bonuses) and use the deterministic core (V1).
- **The server only relays** (`src/server/core/kitchen-coop.ts`): the friend's requests to the host, and the host's stamps and heartbeats to everyone, on one realtime channel per room. It checks who may send what: only the room's friend may request, only the host may stamp, the input bits must be valid, and there is one friend per room.

**Checks:** the lockstep rig runs two kitchens through a pretend network with lag, random hands on both sides, on a quick network, an uneven one, and one that pauses now and then. Both end as one kitchen (same hash, same score); the friend waits rather than running ahead, and a drifted kitchen is caught by the heartbeat. A two-account test cooks 30 seconds as alice and bob through the server's relay functions and a captured channel, ending identical, and checks the refusals.

**Platform:** realtime only works on Reddit, so playing it for real on two accounts is a playtest step for the author. Nothing was published.

**Refused:** each device simulating its own chef ahead of the other (rollback); the stamp delay is simpler and 0.3 s is below what a kitchen needs. Scoring online co-op on the server (the kitchen is not replayed outside the Daily Kitchen; this is for fun).

Devvit or third party: Devvit realtime (already used by the restaurant's hosted service). Redis: `kcoop:<uid>` rooms and `kcoop:names`, one-hour expiry. Code: `src/game/kitchen-coop.ts`, `engine.ts` (`net`, `localChef`), `src/server/core/kitchen-coop.ts`, `src/server/routes/api.ts`, `src/client/kitchen-online.ts`, `src/client/game.tsx`, `src/arcade/OnlineCoop.tsx`, `TestKitchen.tsx`, `TouchControls.tsx`, `src/scene/KitchenScene.tsx`, `src/components/KitchenUI.tsx`; tests `kitchen-coop.test.ts`, `kitchen-coop-server.test.ts`.

## 2026-12-01 — The chef's table: a weekly banquet (plan v5, P14)

**Decision:** a third shift, the **Chef's table** (240 s), sits beside lunch and dinner in the shift picker on Sundays (UTC) for a restaurant at tier 7 (`src/management/banquet.ts`).
- **The courses:** five, one at a time, at the chef's table (the VIP table if there is one, otherwise the first table). Each is the next enabled dish the kitchen can cook, at three times its fair price.
- **Cooking:** the chef team does not cook during a banquet, so every course is cooked by the owner at the pass. Servers still carry the courses and clear the table.
- **Ending:** the shift ends once the fifth course is done.
- **What a banquet skips:** no share of the day's bills (dinner pays them), no incidents, no daily challenges, no takeaway passers-by.
- **Stars:** serve all five courses for the first, finish at a rating of 4.0 or better for the second, reach a ×5 combo for the third.
- **Its own records:** a `banquet` mark on its receipt, and its own server keys and board (`runs:<date>:banquet`), like lunch; the last-dinner profit skips it.

The guest's bubble no longer calls a banquet course "Too pricey".

**How it stays safe:** the server opens a banquet only on a Sunday and only at tier 7, checked against the date and the park inside the open. The replay's tick limit now covers the longest shift (240 s plus 90 s to tidy up); shorter shifts close well before it, so no recorded night changes. A banquet with the owner's cooking replays to one hash; the 96 golden hashes are unchanged.

**Refused:** a fixed menu chosen by the player (the courses follow the enabled dishes, so a bigger kitchen gives a richer banquet). A weekly banquet board across days (the board is per date, like lunch, and Sunday is the only date with one).

Devvit or third party: none. Redis: new keys under the existing pattern, `opens:<date>:banquet` and `runs:<date>:banquet`. Code: `src/management/banquet.ts`, `types.ts` (`SHIFTS`, `billsShare`, the receipt's `banquet` mark), `engine.ts`, `stars.ts`, `actions.ts` (tick limit), `satisfaction.ts`, `RestaurantLabels.tsx`, `RedditLayer.tsx` (the picker), `src/client/session.ts`, `src/server/core/game.ts`, `src/server/routes/api.ts`, `help-content.ts`; tests `banquet.test.ts`, `shifts.test.ts`.

## 2026-12-01 — The takeaway window (plan v5, P11)

**Decision:** a takeaway window ($520, one tile, Dining) opens at tier 4. With a window in the room, a passer-by steps up to it every 24 seconds of service and orders one of the enabled dishes the kitchen can cook. The order is cooked like any other, by a chef or by you at the pass. When it is ready, the pass shows "Takeaway: sunset burger to box" with a **Box it** button (the menu price, no tip, a link in the hustle chain), and the team boxes it after five seconds if you don't. Servers never carry a takeaway, the passer-by stands at the window rather than sitting, and Serve on a takeaway order boxes it. The window is a teal kiosk with a red awning and two boxes on the counter.

**Why:** plan v5 R1 and tier 4: revenue without a seat, and a second new job at the pass.

**How it stays safe:** a takeaway order is a guest with table id -2 (`TAKEAWAY_TABLE`), created only when a window exists, and its arrival roll uses the random stream only then. Every park without a window, the replay fixtures and the bots hash exactly as before; the 96 golden hashes are unchanged. Box it is a recorded service action (`box`), replayed by the server, and a night with a Box it replays to one hash.

**Refused:** a queue of passers-by in the street below the roof (the window is on the terrace, where the camera is). Tips on takeaway (no table service).

Devvit or third party: none. Code: `src/management/types.ts`, `actions.ts`, `replay.ts`, `engine.ts` (`box`, `takeawayArrives`), `decor-sets.ts`, `Pass.tsx`, `Agents.tsx`, `Panels.tsx`, `InteriorsPanel.tsx`, `FurnitureView.tsx`, `help-content.ts`; test `takeaway.test.ts`.

## 2026-11-30 — The drinks bar and the bartender (plan v5, P10)

**Decision:** a drinks bar ($480, one tile, Dining) opens at tier 4. With a bar in the room, two seated guests in five ask for a drink as they sit. A drink is $6 with no cooking. The pass shows "Table 2: a drink" with a **Pour** button; pouring adds to the hustle chain. A new staff role, the **bartender** (hired only once there is a bar; the usual $150 and a server's wage), stands at the bar and pours any waiting drink after three seconds. A guest who leaves takes the unpoured drink with them; there is no penalty. The bar is a counter with three bottles and two glasses; the bartender wears a gold apron and no hat.

**Why:** plan v5 R1 and tier 4: a new job at the pass that needs no cooking, and a reason for a fourth kind of staff.

**How it stays safe:** the waiting drinks live in one optional key (`drinks`, guest id to seconds waited), present only while someone is waiting, and the drink roll happens only when a bar exists. So every park without a bar, the replay fixtures and the bots hash exactly as before (the 96 golden hashes are unchanged). Pour is a recorded service action (`pour`), replayed by the server like Serve, and a night with a Pour replays to one hash. The staff loop now names servers explicitly, so a bartender never carries plates; the last bartender can be let go.

**Refused:** the bartender walking to tables (the bar is where the work is; walking adds pathing for no decision). A drink order on the ticket rail (it is a pass job, not cooking).

Devvit or third party: none. Redis: none new (the park's state gains the optional `drinks` key mid-service only). Code: `src/management/types.ts`, `actions.ts`, `replay.ts`, `engine.ts`, `decor-sets.ts` (`pieceTier` for the bar), `Pass.tsx`, `Panels.tsx`, `InteriorsPanel.tsx`, `FurnitureView.tsx`, `Agents.tsx`, `help-content.ts`; test `drinks-bar.test.ts`.

## 2026-11-30 — The kitchen cook-off: Daily Kitchen stars for the block party (plan v5, V5)

**Decision:** the stars a replayed Daily Kitchen run earns count for the week's block party, through the same `addPartyStars` the verified restaurant nights use, so they also raise the block level when a party tier is reached. Only the stars above your best today count, so a day adds at most three per player (`KITCHEN_PARTY_MAX`), and sending the same run again adds nothing. The results card says "+2 stars for the block party".

**Why:** plan v5 V5: the kitchen and the restaurant should feed one community goal, and V2 made kitchen stars verifiable, so they can.

**Refused:** counting unverified Test Kitchen stars (any shift outside the Daily Kitchen): the server cannot replay them.

Devvit or third party: none. Redis: the existing `party:<week>` counters. Code: `src/server/core/kitchen-daily.ts`, `src/arcade/DailyKitchen.tsx`; test `kitchen-daily-server.test.ts`.

## 2026-11-30 — Ghost runs in the Daily Kitchen (plan v5, V3)

**Decision:** the server keeps the log behind each player's best Daily Kitchen run, and serves it as a ghost: the day's top run, or a named player's (`GET /api/kitchen/daily/ghost`). After a daily run there are two buttons. "Watch the best run" plays the ghost's log in your own kitchen from the start; a banner says whose run it is, and nothing is saved. "Race it" starts a new daily run with the ghost replayed beside you in lockstep, and its score shown next to yours. Off Reddit, both use your own last run.

**Check:** a ghost replays to the score the server stored, as a full replay and stepped as a race. Watching a run gives the same score and leaves your bests and today's record untouched (`kitchen-daily.test.ts`, `kitchen-daily-server.test.ts`).

**Refused:** a see-through ghost chef walking your kitchen (the race shows the ghost's score; drawing a second chef from a second engine is a later polish). Ghosts from earlier days (the logs expire with the day's board after three days).

Devvit or third party: none new. Redis: `kdaily:logs:<date>` (the log behind each best), 3-day expiry. Code: `src/game/kitchen-replay.ts` (`LogPlayer`, `prepareReplay`, `GhostRace`), `engine.ts` (`watch`, `race`), `src/server/core/kitchen-daily.ts` (`dailyGhost`), `src/server/routes/api.ts`, `src/arcade/DailyKitchen.tsx`, `src/components/KitchenUI.tsx`.

## 2026-11-30 — The Daily Kitchen, replayed on the server (plan v5, V2)

**Decision:** a "Daily Kitchen" button on the kitchen menu starts today's daily run:
- **Today's shift:** one of the first tier's three, chosen by the date, the same for everyone whether or not they have unlocked it.
- **The same conditions for everyone:** solo, under the day's headline, with the restaurant's bonuses (station levels, tier plates, tools, garden, sous-chef) set aside for the run and restored after it.

The run is recorded as an input log (V1). At the end, the server replays the log (`src/server/core/kitchen-daily.ts`):
- **Only the replayed score counts:** a number sent by the client is ignored.
- **Wrong logs are refused:** a malformed log, another day's, another shift's or another headline's.
- **The board and the streak:** the day's board keeps each player's best replayed run, and a streak counts the days in a row with a replayed run.

The results card shows "Checked by the server: 640 points · #3 today · 4-day streak" and the day's top five.

**Live = replay:** the live kitchen now steps at the replay's fixed 50 ms (an accumulator; a tap between steps waits for the next one), uses the camera's fixed ground basis, and stores the stick in eighths while recording. A live run with analog input replays to the same score and the same final-state hash (`kitchen-daily.test.ts`).

**Rewards:** unchanged and bounded. The catering gig and the research bonus still read the kitchen save; the Daily Kitchen adds a board and a streak, not cash.

**Platform:** the routes (`GET` and `POST /api/kitchen/daily`) need Reddit sign-in, so the board is a playtest step for the author. Locally the card says the run is recorded. Nothing was published.

**On the way:** the shop shows decor-set progress on the Decor tab only; on the All tab it pushed the first card off short screens. A floor test no longer assumes table 1 is offered first, since the door table is cosy after L6.

**Refused:** trusting the client's score with a signature (the replay is the proof). Letting restaurant bonuses into the daily run (it would make the board about upgrades, not cooking).

Devvit or third party: Redis keys `kdaily:<date>` (bests), `kdaily:names:<date>`, `kboard:<date>` (sorted set), 3-day expiry; `kstreak:<uid>`. Code: `src/server/core/kitchen-daily.ts`, `src/server/routes/api.ts`, `src/game/engine.ts` (`startDaily`, recording), `kitchen-replay.ts` (`dailyLevel`), `src/scene/KitchenScene.tsx` (fixed step), `src/arcade/DailyKitchen.tsx`, `TestKitchen.tsx`; tests `kitchen-daily.test.ts`, `kitchen-daily-server.test.ts`, `service-pace.browser.test.tsx`.

## 2026-11-30 — A deterministic kitchen core (plan v5, V1)

**Decision:** a Test Kitchen shift can be stored as an input log (what the player pressed, tick by tick, at 20 steps a second) and replayed from a fresh kitchen to the same score and the same state hash in every JavaScript engine (`src/game/kitchen-replay.ts`).
- **Inputs:** the stick is stored in eighths, and Pick and Dash are taps on their tick.
- **Exact maths:** the simulation's `Math.sin`, `cos`, `atan2` and `hypot` are replaced by `dmath.ts`, which uses only arithmetic that IEEE 754 fixes exactly. It is accurate to about 1e-7.
- **A replay writes nothing:** no best and no day record.
- **Bad logs are refused:** a malformed log (out of order, a second chef in solo, unknown bits) is rejected.

**Check:** seven scripted shifts have golden hashes, held in Node and in Chromium, Firefox and WebKit (`kitchen-replay.engines.test.ts`; all six engine runs pass):
- an idle shift;
- four seeded wanderers across Golden Hour, Last Call, Banquet and co-op Wok Night;
- two "pilot" shifts, played through the stick and buttons alone by a chef that follows the practice coach (`kitchen-pilot.ts`), which serve real dishes.

A pilot's recorded log replays to exactly the score it played.

**On the way:** the sous-chef's and pilot's path grid now keeps a little clearance from counters, so a walker never grazes an edge and stops.

**Refused:** sending the live game's variable frame times in the log (the replay would depend on frame rate). The live kitchen still steps by frame; recording a live shift at the fixed step is V2's job, with the server replay.

Devvit or third party: none. Code: `src/game/dmath.ts`, `kitchen-replay.ts`, `kitchen-pilot.ts`, `engine.ts`, `sous-chef.ts`; tests `dmath.test.ts`, `kitchen-golden.test.ts`, `kitchen-replay.engines.test.ts`; fixtures `src/test/kitchen-replay-fixtures.ts`, `src/test/fixtures/kitchen-golden.json`.

## 2026-11-30 — Share a kitchen shift with its scorecard picture (plan v5, V6)

**Decision:** the Test Kitchen's "post this result" dialog now draws the scorecard at half size (540 by 675) and shows it under the exact comment text. It is posted only after "Post as me", and only if "Include my scorecard picture" stays ticked. The server checks that the picture is a genuine PNG under 300 KB, uploads it through Devvit's media capability (`media.upload`, the same path kitchen posts already use), and adds a "[My scorecard](…)" link under the result line. A bad picture or a failed upload posts the line alone; the picture is never needed.

**Why:** plan v5 V6: a shift worth sharing should show its card, with the same explicit confirm step as every other post.

**Platform:** the media upload and the comment only work on Reddit. Tests cover the server path with a fake uploader, and a browser test checks the half-size card passes the server's PNG and size checks. Posting one real image is a playtest step for the author (`devvit playtest`, open the Test Kitchen, finish a shift, "Post this result"). Nothing was published.

**Refused:** embedding the image in the comment body as rich text (a link to the uploaded image is simpler and works in every client). Posting without the confirm step.

Devvit or third party: Devvit media upload (already enabled for kitchen posts). Code: `src/server/core/social.ts` (`postArcadeResult`), `src/server/routes/api.ts`, `src/game/scorecard.ts` (`scorecardDataUri`), `src/arcade/ArcadeShare.tsx`; tests `arcade-comment.test.ts`, `scorecard.browser.test.tsx`.

## 2026-11-30 — Hat pins unlocked by kitchen stars (plan v5, X7)

**Decision:** four hat pins, a gold star, a heart, a leaf and a crown, unlock at 3, 9, 18 and 30 stars across every kitchen shift and both modes (54 in all). They are chosen in the kitchen wardrobe (locked ones show their star line) and worn by your kitchen chef and by the restaurant's head chef on the rooftop (`src/game/chef-outfit.ts`, `chef-model.ts`, `Agents.tsx`).

**Server-checked:** the kitchen save's merge (`mergeArcade`, which the server runs on every save) keeps a pin only if the merged stored scores have earned it, and the save schema refuses an unknown pin. The engine also refuses a locked pin, so the wardrobe never offers one. The rooftop reads the pin from the kitchen save, which on Reddit is the server's copy.

**Refused:** new outfit colours (the restaurant's replayed state validates colours, and it cannot see kitchen stars). Season cosmetics (seasons live on the server's world, not in the kitchen save; a later item).

Devvit or third party: none. Redis: the existing kitchen save's outfits gain an optional `pin`. Code: `src/game/chef-outfit.ts`, `arcade-save.ts`, `engine.ts` (`setOutfitPin`), `src/scene/chef-model.ts`, `src/components/OutfitPicker.tsx`, `ChefWardrobe.tsx`, `src/management/Agents.tsx`; test `hat-pins.test.ts`.

## 2026-11-30 — Your restaurant in the Test Kitchen (plan v5, K7)

**Decision:** the kitchen takes four things from the restaurant.
- **Station levels:** the restaurant's best grill and prep counter make the kitchen's grill and chopping 10% quicker a level above 1, to 20% at level 3. The grill countdown follows.
- **Tier:** a clean plate more at tier 3 and another at tier 5.
- **A hired second chef** washes up as an AI sous-chef in the solo kitchen: carries dirty plates to the sink, washes them and stacks them clean. They walk a grid path around the counters and never touch the food (`src/game/sous-chef.ts`).
- **Staff cloth:** once researched, the restaurant's staff cloth is your kitchen chef's outfit, and a change in the kitchen wardrobe is a change on the rooftop.

The briefing says all of it in one line ("Your restaurant in the kitchen: grill level 3 (patties 20% quicker), …, Sage washes up as your sous-chef").

**Why:** plan v5 K7: the kitchen should feel like your restaurant's kitchen, and upgrades should show in both games.

**How it stays fair:** level 1, tier 1 and no second chef are the kitchen exactly as it was, which is what the star-line bot and every existing test play. The kitchen is not replayed on the server, so these are small, bounded bonuses on its own score. The outfit goes through the restaurant's own `setOutfit`, which still checks the research and the planning phase.

**Refused:** a sous-chef who cooks (it would play the shift for you). Sharing the outfit before the cloth research (the restaurant has no outfit to share until then). "Season cosmetics" here: that is X7.

Devvit or third party: none. Code: `src/game/sous-chef.ts`, `kitchen-twist.ts` (`House`), `engine.ts`, `kitchen-bot.ts`, `src/components/GrillProgress.tsx`, `KitchenUI.tsx`, `src/scene/KitchenScene.tsx`, `src/arcade/TestKitchen.tsx`, `src/pages/Index.tsx`; test `kitchen-house.test.ts`.

## 2026-11-30 — A practice coach and "Show me" in the Test Kitchen (plan v5, X6)

**Decision:** in practice, a coach reads the kitchen as it is (what the chef holds, what sits on the boards, cookers and counters, how many plates are clean) and says the next step for the oldest order, for every recipe (`src/game/coach.ts`). The food comes first, the plate last; a cooked dish is taken out before it burns; a wrong ingredient goes in the bin. The practice panel shows the coach's line on tier 2 and 3 shifts; tier 1 keeps its eight-step guided practice. A "Show me" button on every practice panel says the step and floats a ghost chef's hat, with a gold ring, over the station to use, for four seconds.

**Check:** a scripted new player who does only what the coach says (walking at walking speed, tapping or holding Work as told) serves the first dish of each of the six recipes within 60 seconds (`kitchen-coach.test.ts`). It runs against the engine rather than in a browser; the browser shot shows the panel and the marker.

**Refused:** a ghost chef that walks the route (the marker on the station says the same thing with no pathing). Replacing tier 1's guided steps (they are tested and they work).

Devvit or third party: none. Code: `src/game/coach.ts`, `engine.ts` (`showMe`, `ghost`), `kitchen-bot.ts` (`spotBeside`, shared with the test), `src/components/KitchenUI.tsx`, `src/scene/KitchenScene.tsx` (`CoachGhost`); test `kitchen-coach.test.ts`.

## 2026-11-30 — The polished look is the default again, in the whole game

**Decision:** the pixel look (the palette-snap pass on the rooftop scene, and the square corners and pixel typeface it put on every card, button and heading) is off by default. The game is the polished, smooth-shaded look everywhere, the rooftop and the Test Kitchen alike. `?pixel=1` still turns the pixel look on for comparison (`src/scene/pixel/pixel-settings.ts`); the code and its tests stay.

**Why:** the author compared the Test Kitchen (never pixelated in 3D) with the rooftop and preferred the polished look for the entire game.

**Refused:** deleting the pixel pass and its shaders (they cost nothing when off, and the comparison stays one URL away). The small pixel-art portraits of regulars and neighbours stay: they are pictures in frames, not the rendering style.

Devvit or third party: none.

## 2026-11-30 — Phone controls and a phone camera for the Test Kitchen (plan v5, X8)

**Decision:**
- **One action button** replaces Pick and Work. It reads the chef's prompt: held for a Work job (chop, wash, stir, toss, mop, put out a fire), tapped for everything else, and labelled with the job ("Chop", "Place", "Serve"). Dash stays.
- **The phone camera:** on a phone held upright or on its side, a timed shift zooms in (about twice as close upright) and follows the chef left and right, so food, hazards and labels are big enough to read (`src/scene/kitchen-view.ts`).
- **Landscape:** the stick and buttons move down on a short screen.
- **Quality tiers:** touch screens, and machines with four cores or 4 GB or less, draw at up to 1.25x pixel ratio with a 1024 shadow map (high: 1.5x and 2048). `?quality=low|high` overrides it.

**Frame-time check:** measured on a 360 by 760 phone viewport in headless Chromium, which draws in software with no GPU: about 360 ms a frame in both tiers. That measures the software renderer, not a phone. The real frame-time check goes with the real-phone pass (H2) on the author's device.

**Refused:** a separate landscape HUD (the existing panels fit once the controls move down). Hiding the station labels on phones (with the zoom they no longer cover the spill).

Devvit or third party: none. Code: `src/arcade/TouchControls.tsx`, `src/scene/kitchen-view.ts`, `src/scene/KitchenScene.tsx`, `src/game/engine.ts` (the "Mop" prompt); tests `kitchen-phone.test.ts`, `test-kitchen.browser.test.tsx`; `tools/review-shot.mjs` (phone shots and the frame timer).

## 2026-11-30 — Four new recipes and nine shifts in the Test Kitchen (plan v5, X1 and X2)

**Decision (X1):** four recipes, each with its own station and rule.
- **Tomato soup** (60 points): a chopped tomato in the stock pot, stirred by holding Work for 3 s.
- **Rooftop flatbread** (70): dough bakes in the oven by itself in 6 s and burns at 16 s; plated with chopped tomato.
- **Hot fries** (50): a potato in the fryer beeps at 4 s and burns at 9 s.
- **Wok noodles** (90): noodles cook only while a chef holds Work at the wok (3 s); plated with chopped lettuce.

A cooker takes only its own ingredient and says so. A plate accepts only parts of a real recipe. The briefing shows each recipe's ingredients, its "prep → plate → serve" line and a one-line how-to; that line is the per-recipe practice step for now (X6 adds a coach). Ramen and dumplings are left for later.

**Decision (X2):** nine shifts in three tiers of three.
- **Tier 1:** the original Golden Hour, Dinner Rush and Last Call, unchanged. A fixture test holds their layouts to the old ones.
- **Tier 2:** Garden Party (salad, soup), Rain Rush (fries, burger; wet floor and faster arrivals) and Critic's Night (flatbread, soup, salad; a missed order costs 40).
- **Tier 3:** Wok Night (noodles, salad, soup), Fry-Up (burger, fries, flatbread) and Banquet (five dishes, every station).

Each layout is built from its recipes: cookers along the back row, supply crates along the front. A shift's theme stacks on the day's headline. The menu has a tier picker; the menu board and briefing show the shift's own dishes. Hazards (X4) follow the shift's position in its tier.

**Star lines:** set by a scripted kitchen bot (`src/game/kitchen-bot.ts`): one chef, one order at a time, paying walking time. On the original shifts it reaches three, two and one stars, so each new shift's lines are the same fractions of the bot's score as the original shift in the same tier position. A test plays every shift on three dates and fails if the bot's best day misses one star, or if three stars is more than 1.7 times its best (a player who cooks two things at once does far better).

**Saves:** a kitchen save now holds nine scores per mode; an older save of three is padded with zeros, on the server (`arcade-save.ts`) and in the browser (`storage.ts`). The daily shift and the catering gig still rotate through the first tier, so the gig's targets and payouts are unchanged. The recipe book's kitchen shortcut (K4) now covers soup, fries, flatbread and stir-fry from their tier-2 and tier-3 shifts.

**Fixed on the way:** the kitchen's menu and briefing could not scroll, so on a short window the shift cards and the Start button sat below the fold. On a phone, "Back to your restaurant" overlapped the speaker and help buttons; it now reads "Back" there.

**Refused:** new 3D models for the four stations (built from boxes and cylinders like the rest of the kitchen; no new asset or licence). Random order mixes (orders stay date-seeded, so a date's shift is the same for everyone).

Devvit or third party: none. Redis: the existing kitchen save holds nine scores instead of three. Code: `src/game/config.ts`, `engine.ts`, `types.ts`, `kitchen-bot.ts`, `arcade-save.ts`, `storage.ts`, `src/arcade/daily-shift.ts`, `gig.ts`, `src/management/mastery.ts`, `src/components/KitchenUI.tsx`, `MenuBoard.tsx`, `GameBits.tsx`, `RecipeIngredients.tsx`, `src/scene/Stations.tsx`, `Food.tsx`, `Diners.tsx`, `src/arcade/TestKitchen.tsx`; tests `kitchen-recipes.test.ts` and the save tests (scores padded); fixture `src/test/fixtures/kitchen-layouts.json`.

## 2026-11-30 — Hazards and events in the Test Kitchen (plan v5, X4)

**Decision:** five kitchen events on a fixed timetable per shift (`src/game/hazards.ts`): Golden Hour has a delivery and a VIP; Dinner Rush adds a spill and a rush; Last Call has all five, power flicker included.
- **Spill** by the serving hatch: walking through it is half speed. It dries in 15 s, or a chef holds Work in it for 1.2 s to mop it.
- **Power flicker:** the lights dim and the grills stop heating for 6 s, so a patty neither cooks nor burns.
- **VIP order:** a gold-ringed ticket with 70% of the usual patience, worth half again in points, and served first when two tickets match.
- **Delivery crate:** lands on the empty front counter nearest the plates; carried to the plate stack it adds two clean plates, and it goes back after 25 s.
- **Rush:** three tickets at once.

Each event plays a mixer cue and a line in the message bar. The results card counts what was handled ("1 spill mopped · 1 crate stocked · 1 VIP served · 1 rush · 1 power flicker").

**Why:** plan v5 X4. Three shifts of the same two recipes had no surprises; these add a decision without adding a recipe.

**How it stays fair:** fixed times, never random, so everyone playing a date's shift meets the same kitchen (the shared daily challenge holds). None in practice or endless. A VIP or a rush may pass the usual four-ticket cap by two (the dining room seats six and has a lobby). The base pacing tests switch the timetable off and still pass unchanged.

**Refused:** a crate dropped in the middle aisle (first try): the front row of counters hides it from the camera, and it could land on a chef. Random event times (they would break the shared daily). A hazard in endless (its own rule set; later).

**Fixed on the way:** in the joined game the kitchen's menu, briefing and results screens rendered below the 3D canvas, off screen (the canvas took the container's full height). The canvas now sits behind them. Fixed on `plan-v5` too.

**Review:** the author approved the hazards and the kitchen screens from screenshots on 2026-11-30 (review items R10 and R11).

Devvit or third party: none. Code: `src/game/hazards.ts`, `engine.ts`, `types.ts`, `config.ts`, `audio.ts`, `src/scene/KitchenScene.tsx` (puddle, dimmed lights), `Food.tsx` (crate), `src/components/KitchenUI.tsx` (VIP ticket, results line), `src/arcade/TestKitchen.tsx` (layering); tests `hazards.test.ts`, `service-pace.test.ts`.

## 2026-11-30 — The Test Kitchen plays through the restaurant's mixer (plan v5, X9)

**Decision:** the Test Kitchen's music and effects now come from the same generated mixer as the rooftop (`src/audio/mixer.ts`). Five new synthesised cues (chop, wash, fire, miss, dash) join the existing ones; picking up uses the pop and serving the bell. The kitchen's speaker button is the rooftop's soundtrack switch: the kitchen opens with the rooftop's setting and writes a change back, so one switch silences both games. `music.mp3`, `served.mp3` and `chop.mp3` are deleted (327 KB); the audio in the build falls from 356 KB to 29 KB (the two city traffic files stay).

**Why:** plan v5 X9. Two audio systems with two switches meant muting the rooftop did not mute the kitchen, and the files were the largest assets after the models.

**Refused:** keeping the recorded chop as a sample (the synthesised click and thud is close enough, and the file meant a fetch, a decode and a second code path). A separate effects switch (the rooftop has one switch; effects already follow it).

Devvit or third party: none. Code: `src/game/audio.ts`, `src/audio/mixer.ts`, `src/audio/cues.ts`, `src/arcade/TestKitchen.tsx`, `src/pages/Index.tsx`; tests `chopping-audio.test.ts`, `audio.test.ts`.

## 2026-11-30 — Trophies on an open door (plan v5, P19 on visits)

**Decision:** when a player leaves their door open, the door keeps their trophy shelf as it stood then (labels only), and the neighbours' list of kitchens to visit shows it under the kitchen's line ("3 trophies: Season 1 finished, Tier 3, Best food").

**Why:** P19 asks for the shelf in the room and on visits. A visit is played on the server from the stored door, so the door is where a neighbour meets your restaurant.

**How it stays safe:** the shelf is computed on the server from the verified world (`world.awards`, season trophies, festivals) and the stored park (signatures, tier), the same `trophyShelf` the room uses. A door is refreshed each time it is opened and expires in 7 days, so a stale shelf lasts a week at most. Sample kitchens show none.

**Refused:** drawing the host's 3D shelf during a visit: a visit is a result card, not a walk-through of the host's room, and building that would be a new feature.

Devvit or third party: none. Redis: the existing `door:<uid>` value gains an optional `trophies` list. Code: `src/server/core/doors.ts`, `src/management/social.ts`, `Neighborhood.tsx`; test `doors.test.ts`.

## 2026-11-30 — A slower team on a new player's first nights, and a cosy table by the door (plan v5, G5, L6)

**Decision:** (G5) On a new player's first three services the team waits 7 seconds before seating a party (usually 4) and 5 seconds before taking an order (usually 3), so the player has time to do those jobs first. The pass's "team in Ns" countdown shows the longer wait. (L6) The starter's second planter moves from the far corner (9,7) to (4,3), beside the table nearest the door, so the first cosy table a new player sees is the one guests reach first (the far table stays cosy from the lantern).

**How it stays safe:** G5 applies only to a park the server opens for a new player: `game.ts` sets an optional `rookie` key on the fresh park, and `hostDelay`/`orderDelay` (`types.ts`) use the longer waits only while `rookie` is set and the history has fewer than three nights. Existing parks, the replay fixtures and the bots have no `rookie`, so their nights are as they were; the server replays a rookie night from the same stored state, so client and server agree. L6 changes only `createRestaurant()`, which only new parks start from; saved parks keep their furniture.

**Numbers:** with the team alone, the planter at (4,3) serves the same as the old layout: 118 guests over the eight judging-week dates (9 to 16 Dec) and 189 over 14 dates from 19 Nov. The station-level tip and visitor checks are unchanged. The calibration bots pass every gate unchanged. The judging-week server test (which opens real rookie parks) still has the decorated room out-earning the bare one in stars. The 96 golden replay hashes were refreshed because the fixtures start from the starter park.

**Refused:** the first spot tried for the planter, (7,6), sits in the server's walking path: 113 guests against 118 on the judging week. A history-only rule for G5 (every park with fewer than three nights) was refused because it would also slow the bots and fixtures, which measure the regular game, and would change nights for players already part-way through their first three.

Devvit or third party: none. Redis: a new park's stored state gains `rookie: true`. Code: `src/management/types.ts` (`hostDelay`, `orderDelay`, starter planter), `engine.ts`, `Pass.tsx`, `src/server/core/game.ts`; tests `floor.test.ts`; fixture `src/test/fixtures/replay-golden.json`.

## 2026-11-30 — Portraits, trophies, festival pennants, street decorations, the garden crate and decor sets (plan v5, P17, P19, P20, P22, K6, P18)

**Decision:** (1) A finished regular's pixel portrait hangs on the left wall (the +2 atmosphere was already in the album). (2) A trophy shelf on the back wall: a cup per finished season, a cup from tier 3, a medal per good night award (Best food, Warmest room, Sharp prices), a star per signature dish, a plate per festival week, eight at most (`trophies.ts`). (3) Pennants on the string lights once a festival week is finished, a colour per festival up to four. (4) The street dresses up with the block level: lamp banners from level 2, flower pots from 3, bunting between lamps from 4. (5) A crate of your lettuce and tomatoes in the Test Kitchen's front corner when the pantry has them. (6) Decor sets: Garden (open from the start: planter, screen, bench and a new rose trellis), Lantern (tier 3), Retro (tier 5) and Seaside (tier 6), four pieces each, twelve new pieces in all; a complete set adds 10 atmosphere (`decor-sets.ts`). The shop shows set progress and lists a set's pieces only when it is open or one tier away.

**Why:** plan v5 5.5 and 5.8: things to collect and things to show off, visible in the room.

**How it stays safe:** trophies read only verified data: the lock records each good award type the first time a verified night earns it (`world.awards`, written only by the lock); seasons, festivals and the block level were already server-written. Decor sets change the night only through atmosphere, and no saved park can hold a complete set before the new pieces exist, so old nights, goldens and bots replay unchanged. A set piece is refused below its tier by the engine, so the server's replay refuses it too.

**Refused:** sets opened by seasons (the plan mentions it): a season lives on the server, not in the replayed park, so the engine could not check it; tiers do the same job. Awards like an untidy close or a confusing layout as trophies (they are warnings, not prizes).

**Review:** the author approved all six from screenshots on 2026-11-30 (review page items R5 to R9).

Devvit or third party: none. Redis: the existing `world:<uid>` value gains an optional `awards` list. Code: `src/management/RoomDressing.tsx`, `trophies.ts`, `decor-sets.ts`, `FurnitureView.tsx` (set pieces), `InteriorsPanel.tsx`, `src/scene/KitchenScene.tsx` (garden crate), `src/server/core/game.ts` and `worldstore.ts` (`withAward`); tests `room-dressing.test.ts`, `decor-sets.test.ts`.

## 2026-11-30 — Host stand, the pass and the growing building (plan v5, F1, F2, P26)

**Decision:** three scene-only pieces, drawn by `src/management/RoomDressing.tsx`. (1) A host stand and a door mat at the entrance, beside the walkway where the queue forms. (2) Every cooking station has a steel shelf and a bell on its cook's side; a finished dish (guest stage `ready`) waits there until a server picks it up. Before, a ready dish was invisible until it was carried. (3) The restaurant's own building rises behind the terrace, one storey per tier (Café to Legend), stepping back above the second storey; an awning, lanterns, a rooftop sign, lit windows, a water tower and a lit crown arrive with the tiers. It hides while the camera looks from behind.

**Why:** plan v5 4.11 (L1, L3) signposts the room for new players; 5.8 "show it off": the tier should be visible from the street.

**Refused:** a single pass counter in the kitchen corner (players move stations anywhere, so a fixed counter would collide with their layout); a furniture item for the host stand (it would cost a tile and change saved parks). Nothing here is state, so the goldens, bots and replays are unchanged.

**Review:** the author approves scene pieces from screenshots (`tools/review-shot.mjs`, published to a private review page). The author approved all three on 2026-11-30.

**Also fixed:** `npm run dev` rendered a blank page on Vite 8 ("Invalid hook call": the optimizer split React into two chunks). `vite.config.ts` now pre-bundles React and dedupes it, the same settings the browser tests already used.

Devvit or third party: none. Code: `src/management/RoomDressing.tsx`, `RestaurantScene.tsx`, `vite.config.ts`, `tools/review-shot.mjs`; test `src/test/room-dressing.test.ts`.

## 2026-11-29 — Daily kitchen orders and an endless mode (plan v5, X3)

**Decision:** (1) On a set date the Test Kitchen's orders follow the date, so every player gets the same orders that day: a shared daily challenge on top of the day's shift and headline. (2) **Endless**, a third button on the briefing: no clock, orders come a little faster with every one served (down to half the gap), and the run ends when three orders have timed out. It keeps only a best ("Best run"), in the same kitchen save as the shift bests.

**Why:** plan v5 X3: a reason to replay the kitchen that is not the same three shifts.

**How it stays safe:** an endless run earns no stars, skill points, research, gig or round progress; it is not a shift score (decision 12 still holds: no kitchen result reaches the restaurant's stars, streak or boards). Its best is bounded by the save schema and only goes up.

Devvit or third party: none. Redis: the existing `arcade:<uid>` value gains an optional `endless` best. Code: `src/game/engine.ts` (`orderSeed`, endless), `arcade-save.ts`, `storage.ts`, `client/arcade-sync.ts`, `KitchenUI.tsx`; tests in `kitchen-joined.test.ts`.

## 2026-11-29 — A hands-on batch for the workshop (plan v5, K5)

**Decision:** a workshop batch that is cooking offers "Lend a hand": each star in today's solo Test Kitchen record (the best on any one shift, at most three) takes 30 minutes off it, once a day for each good.

**Why:** plan v5 6.4: the kitchen feeds the restaurant's morning routine, not only its nights.

**Changed from the plan:** no separate 60-second mini-shift. Today's ordinary kitchen record counts, so there is one kitchen mode to learn and the server already stores that record for the catering gig.

**How it stays safe:** checked against the stored kitchen save for today only, once a day for each good (`world.hands`), through the world routes (refused with the doors open), and it only shortens a timer.

Devvit or third party: none. Route `POST /api/world/hands`. Code: `src/arcade/gig.ts` (`handsStars`), `src/server/core/world.ts` (`handsOn`), `Garden.tsx`; tests in `kitchen-joined.test.ts`, `economy.test.ts`.

## 2026-11-29 — The chef skills work in the Test Kitchen too (plan v5, X5)

**Decision:** the four skill ranks the owner buys with kitchen stars are also tools in the kitchen: Knife makes chopping 8% quicker a rank, Fire is a pair of tongs (a cooked patty burns 2 s later a rank, and the fire waits as long), Rhythm adds 1 to each combo step's tip a rank, Charm makes tips 5% bigger a rank. The briefing lists them.

**Why:** plan v5 X5: the skill points loop both ways, so the kitchen rewards the restaurant and the restaurant rewards the kitchen.

**How it stays safe:** the kitchen is not replayed and never reaches a board, star or streak (decision 12); rank 0 is exactly the kitchen as it was.

**Changed from the plan:** "a timer ring on every order" is not added: the order cards already carry a patience bar.

Devvit or third party: none. Code: `src/game/kitchen-twist.ts` (`Tools`), `src/game/engine.ts`, `TestKitchen.tsx`, `Index.tsx`, `KitchenUI.tsx`; test in `kitchen-joined.test.ts`.

## 2026-11-29 — Your garden in the Test Kitchen (plan v5, K6)

**Decision:** when the restaurant's pantry holds lettuce and tomatoes, every dish served in a timed Test Kitchen shift scores 10% more, and the briefing says so. The pantry is read, never used up. Practice is unchanged.

**Why:** plan v5 6.4: the kitchen and the restaurant are one game; what you grow upstairs matters downstairs.

**Changed from the plan:** no crates of produce drawn in the kitchen yet (3D placement that needs a visual check); the bonus and the briefing line carry it.

Devvit or third party: none. Code: `src/game/kitchen-twist.ts` (`gardenBonus`), `src/game/engine.ts`, `src/arcade/TestKitchen.tsx`, `src/pages/Index.tsx`, `KitchenUI.tsx`; test in `kitchen-joined.test.ts`.

## 2026-11-29 — The guide's funnel in the journeys (plan v5, H1)

**Decision:** each guide step a player reaches is sent once as a journeys interaction (`tour`, with the step's allowlisted id). Read in order (welcome, lunch, card, build, done, and skip) it shows where new owners stop. `docs/testing.md` says how to read it in a playtest.

**Refused:** sending every frozen beat of the first lunch (they advance on state many times a minute; the five marks are enough for a funnel); any free text or username in an event (the journeys rule).

Devvit or third party: Devvit journeys (already used for the service), no new permission. Code: `src/client/session.ts` (`tour.mark`); test `journeys.test.ts`.

## 2026-11-29 — The private room and the regulars' album (plan v5, P12 and P17)

**Decision:** (1) **The private room** (P12) comes with Fine dining: the owner marks up to two tables as VIP tables (select a table in Build, tap ♛). A VIP seated at one tips 50% more and waits 50% longer. The team seats VIPs there first and everyone else elsewhere first; the pass's seat buttons put a VIP table first for a VIP and mark it ♛, as does the table's plate. (2) **The regulars' album** (P17): each regular has a five-visit story, one line a visit, shown in Goals under Your regulars. At the closing after a happy fifth visit (or the first happy one after it) their portrait goes on the wall ("On your wall" in Goals): +2 atmosphere for good, and their seat frees up for a new regular. Twelve names, twelve portraits.

**Why:** plan v5 5.3 and 5.5: a room that changes how the night is played, and a collection that comes from coming back.

**How it stays safe:** both are optional keys (`privateTables`, `album`), absent in every save that has neither, and every rule is multiplied in only when they are present, so the goldens and the bots are unchanged. Portraits are hung at closing, never mid-night, so the regulars' fixed arrival slots do not shift during a service. The VIP tables are a planning action (`private`), replayed like any other; a sold table leaves the list.

**Changed from the plan:** the portrait is a +2 atmosphere bonus and a picture in Goals, not a decor piece placed in the room (a placed portrait needs a model and a visual check).

Devvit or third party: none. Code: `src/management/tiers.ts` (`ROOMS.private`), `album.ts`, `engine.ts` (`setPrivate`, `inPrivate`, seating, closing), `types.ts` (`comfort`), `actions.ts`, `replay.ts`, `Pass.tsx`, `RestaurantLabels.tsx`, `ManagementGame.tsx`, `Panels.tsx`; tests in `collections.test.ts`.

## 2026-11-29 — The food festival and the block level (plan v5, P20 and P22)

**Decision:** (1) **The food festival** (P20): each week features one dish every new restaurant can cook (burger, salad, bruschetta, skewers, steak in turn). Serving 15 of it from your nights that week pays 25 XP once and adds a festival badge to your card; Goals shows a festival card with your serves and the block's total, and says when the dish is not on your menu. (2) **The block level** (P22): one counter for the community, raised by one for every weekly party tier the block reaches; every three is a level, and each level adds 10% to the party gifts, up to +50%. The Garden's block section shows it.

**Why:** plan v5 5.6 and 5.7: a weekly theme for the whole street and a shared level that grows week after week, like a clan's.

**How it stays safe:** the replay counts every dish served outside the hashed state; the lock adds the featured dish's count from the **first** result of a service only, so replaying a night adds nothing. Block XP is raised only inside `addPartyStars`, which only the lock calls with a verified gain, and it only goes up. The bigger gift is computed on the server at the claim.

**Changed from the plan:** the festival reward is XP and a badge, not a festival decor piece (new decor needs models and a visual check); the block level's street decorations in the city view are left for the same reason.

Devvit or third party: none. Redis: `festival:<week>` (21 days), `block` (block XP). `world:<uid>` gains `festivals`.
Code: `src/management/festival.ts`, `src/server/core/festival.ts`, `block.ts` (`blockLevel`, `partyReward`), `world.ts`, `game.ts`, `engine.ts` (served by dish), `replay.ts`, `SeasonCard.tsx` (`FestivalCard`), `Garden.tsx`; tests `festival.test.ts`, `economy.test.ts`.

## 2026-11-24 — The street showcase and your card (plan v5, P23 and P25)

**Decision:** (1) **The street showcase** at the top of the Street panel: the block's ten restaurants ranked by tier, then this season's points. A restaurant is named (its kitchen name) only while its door is open; otherwise it reads "A Bistro on the block". Your own row says "You". (2) **Your card** above it: tier, lifetime stars from your nights, best dinner, signature dishes, this season's step and title, and trophies.

**Why:** plan v5 5.7 and 5.8: something to show for weeks of play, and a reason to look at the rest of the block.

**How it stays safe:** the showcase is a sorted set written only by the lock, from the replayed night's tier and the server's own season record. No usernames appear (the kitchen name shows only for an open door, the street's existing rule). The card shows no cash and no name beyond the kitchen's own.

**Changed from the plan:** the card shows in the Street panel, not yet on visits or kitchen posts (a visit shows the host's kitchen; adding their card needs the door to carry it, a later step).

Devvit or third party: none. Redis: `showcase` (sorted set, 30 days). Route `GET /api/showcase`.
Code: `src/server/core/showcase.ts`, `doors.ts` (`listShowcase`), `game.ts` (the lock), `src/management/StreetCard.tsx`, `client/session.ts`; test `showcase.test.ts`.

## 2026-11-24 — Help requests on the block (plan v5, P24)

**Decision:** a player can ask the block for one crop a day. Other players see "A neighbor needs tomatoes" in the Garden's block section and can send one from their own pantry, once a day, for 10 XP. The asker collects it into their pantry. This is the kind version of Clash of Clans' donations and sits next to the shared fridge.

**How it stays safe:** requests are shown by an opaque token, never by who asked (the same no-names rule as the fridge). Each step is once a day (`hSetNX`), a request is filled once, a refused send is undone, nothing is taken from anyone who did not choose to give, and every step goes through the world routes, so it is refused with the doors open.

**Refused:** names on requests (the street shows names only for open doors); more than one ask or send a day (it would become a trading channel).

Devvit or third party: none. Redis: `help:<date>`, `help:<date>:filled`, `help:<date>:gave`, `help:<date>:got` (3 days). Routes `POST /api/world/ask`, `/give`, `/helped`.
Code: `src/server/core/block.ts` (help functions), `world.ts` (`askHelp`, `giveHelp`, `collectHelp`), `Garden.tsx`; test `help-requests.test.ts`.

## 2026-11-24 — A four-week season track (plan v5, P21)

**Decision:** seasons of four weeks from Monday 30 November 2026, each a track of 30 steps. Every star a verified result adds is a point (the same gain rule as lifetime stars: a replay adds only what it beat), every full daily round is two, and six points make a step. Titles at steps 10, 20 and 30 ("Season regular", "Season favorite", "Season legend") and a season trophy at 30. A Season card in Goals shows the step, the days left and the next title. A daily player who plays both services finishes the track in about three and a half weeks.

**Why:** plan v5 5.6: a monthly reason to return, alongside the daily round and the weekly crate and block party.

**Refused:** money, XP or anything that changes a night as a season reward (decision 11: cosmetics only); a paid track; a scheduler reset (a record from an earlier season simply reads as zero when the date has moved on, so nothing has to run at midnight).

Devvit or third party: none. Redis: `world:<uid>` gains `season` and `trophies`. Code: `src/management/season.ts`, `SeasonCard.tsx`, `src/server/core/worldstore.ts` (`withSeason`), `world.ts` (round points, `seasonView`), `game.ts` (the lock's gain); test `season.test.ts`.

## 2026-11-24 — Staff who grow (plan v5, P15)

**Decision:** teammates train past level 3, up to a cap set by the tier (3 on the roof and terrace, 4 at the Bistro, 6, 7, 9 and 10 at Legend). Levels 1 to 3 are still bought with cash. Past 3, every six verified nights a teammate works is a free level (cash training still speeds it up). At levels 4, 7 and 10 the owner picks one of two traits: a chef takes **Quick hands** (cooks 8% faster) or **Light feet** (walks 15% faster); a server takes **Charming** (tables they serve tip 5% more) or **Tidy** (clears 25% faster). Picks stack. Wages keep rising $12 a level, so a strong team is also a cost. In Team, each teammate shows their level stars to the cap, nights toward the next level and the trait choice when one is owed.

**Why:** plan v5 5.4: people who grow, like RollerCoaster Tycoon's staff and Clash of Clans' troops, so the team is something built over weeks.

**How it stays safe:** every speed curve is the original formula for levels 1 to 3, so a restaurant with nobody past 3 plays and replays exactly as before (goldens and bots unchanged). The nights are counted by the lock from the **first** result of a date and shift, written into the saved restaurant as an optional key, never by the client. Traits are a planning action (`trait`), validated and replayed like any other.

**Refused:** auto-levelling below level 3 (it would raise wages on a new owner without asking); a trait that lowers wages (the wage is the counterweight).

Devvit or third party: none. Code: `src/management/staff.ts`, `engine.ts` (`chooseTrait`, curves, Charming tip), `actions.ts`, `replay.ts`, `Panels.tsx` (`StaffGrowth`), `src/server/core/game.ts` (`growStaff`); test `staff-growth.test.ts`.

## 2026-11-24 — The Lounge, the recipe book and signature dishes (plan v5, milestone L2, first part)

**Decision:** (1) **The Lounge** (P9) comes with the Bistro tier: the door holds six parties, not four, and a party waiting there loses patience half as fast. (2) **The recipe book** (P16): each dish has mastery 0 to 3 from the owner's perfect plates at the pass (10, 30 and 75). Mastery 3 makes it a **signature dish**, which tips 5% more. It is a section of the Menu tab with each dish's stars and the next line. (3) **The kitchen's shortcut** (K4): two stars in solo on Golden Hour give the garden salad its first mastery star, on Dinner Rush the burger's; only real plates take a dish further.

**Why:** plan v5 5.3 and 5.5: rooms change the night in one clear way, and a collection is a reason to play a dish well every night.

**How it stays safe:** the perfect plates are counted by the replay outside the hashed state (`runService` returns them) and added by the lock to `mastery:<uid>` only from the **first** result of a date and shift, so replaying a service cannot farm them. Signatures are copied into the saved restaurant at the lock as an optional key, so the next night replays with them and a restaurant without signatures (every golden) is unchanged. The kitchen shortcut is computed from the stored kitchen save when the view is built; nothing extra is written.

**Refused:** the private room (P12) in this pass (it needs a way to mark tables as VIP tables in Build; next); a decor-set bonus from the four existing decor pieces (P18 asks for themed sets with their own models, which need a visual check).

Devvit or third party: none new. Redis: `mastery:<uid>` (new hash, 400 days). No new permission.
Code: `src/management/tiers.ts` (`ROOMS`, `queueMax`), `mastery.ts`, `RecipeBook.tsx`, `engine.ts` (queue, patience, signature tip, per-dish perfect plates), `replay.ts` (`perfect`), `src/server/core/game.ts` (`loadMastery`, the lock), `world.ts`; tests `collections.test.ts`.

## 2026-11-24 — Seven restaurant tiers, measured by a simulator (plan v5, milestone L1, engine v3)

**Decision:** the restaurant grows through seven tiers, the spine of the long game: Rooftop stall, Café, Bistro, Restaurant, Fine dining, Landmark, Legend. Tier 1 is the starter roof and tier 2 is the east terrace, both exactly the game as it was. Tiers 3 to 7 are builder projects on the server clock ($1,800 and 6 h up to $16,000 and 48 h) that need a player level (6, 9, 12, 15, 18) and lifetime verified stars (25, 60, 110, 180, 260). Each tier raises the staff cap (6 → 7 → 8 → 10) and the station cap (level 4 at the Bistro, 5 at Fine dining), brings guests faster (the arrival gap × 0.92 down to × 0.7), and scales the headline goal's counts and profits and the daily challenges' targets and rewards (× 1.5 at the Bistro up to × 1.85 at Legend; rating lines never scale). Player levels go to 20. A "Your restaurant" card at the top of Goals shows the next tier's needs and starts the project; Road ahead lists it; the builder list shows it.

**Why:** plan v5 findings R1 to R4: nothing big to build toward after the first week. Tiers order every later unlock the way a Town Hall does.

**How it was set:** `src/test/progression.test.ts` plays 70 dates with a scripted daily player (lunch and dinner with the hands-on floor bot through the real engine and replay, a garden routine, one order, the daily round and the gig, a greedy build order, a project as soon as the server would allow). With the final numbers: tiers on days 6, 8, 16, 25, 39 and 60 (each inside the plan's window), a level or a tier at least every six days until day 64, and 1.6 to 2.1 stars per dinner at every tier from the Bistro. The first runs found levels 11 to 20 far too fast (level 20 by day 27) and the Bistro too easy (2.7 stars a dinner); both were fixed in the tables, not the engine.

**How it stays safe:** `tier` is an optional key (absent below 3) and tiers 1 and 2 multiply by exactly 1, so every saved park, the golden hashes, the bot calibration and the three-engine replay test are unchanged. Lifetime stars (`stars:<uid>`, 400 days) are written only by the lock, with the same gain rule as the block party (a replaced result adds only what it beat). The project is written into the saved park at the next planning after it is done, never during a live service, like station upgrades. A project must leave a full night's wages and rent in the register (the simulated player found that spending everything left the doors unable to open).

**Changed from the plan:** tier 2 stays the terrace purchase ($900 after three services, instant) rather than a new 2-hour project, so nothing in today's game changes. The "something new every four days" gate is six days for now: levels and tiers alone reach six; rooms, collections and the season track (L2, L3) are what close it to four. The plan's cash gate (never above ten nights of bills) was not added: saving for a tier is the sink.

**Refused:** rushing a tier project with overtime (a 48-hour project would cost thousands and turn the timer into a price); taking anything back from an old save.

Devvit or third party: none new. Redis: `stars:<uid>` (new), `world:<uid>` gains `project`; route `POST /api/world/tier`. No new permission.
Code: `src/management/tiers.ts`, `TierCard.tsx`, `stars.ts` (goal scale), `daily-challenges.ts`, `engine.ts` (staff cap, arrival gap), `crops.ts` (`LEVEL_XP` to 20, station steps 4 and 5), `road-ahead.ts`, `src/server/core/game.ts` (`lifetimeStars`, project settling), `world.ts` (`startTier`, `tierView`); tests `tiers.test.ts`, `tiers.browser.test.tsx`, `progression.test.ts`.

## 2026-11-24 — A dinner's third star beats the last dinner, not the lunch

**Decision:** dinner's third star ("a better night than your last one") is measured against the last **dinner's** profit. Before, the server compared with the previous service, which for anyone who played lunch was that day's one-minute lunch, so dinner's third star was almost free (the progression simulator showed it on every dinner). A lunch's receipt now carries a `lunch` mark; a dinner's receipt has no new key, so dinner replays and the golden hashes are unchanged. The night bar's live tracker uses the same rule (`lastDinnerProfit` in `stars.ts`).

**Refused:** comparing with the previous lunch at lunch (lunch's third star is the combo, unchanged). Old lunch receipts saved before this change carry no mark and count as dinners until they leave the last-20 history. Devvit or third party: none.

## 2026-11-24 — Lunch's third star now counts on the server

**Decision:** the server passes the night's best combo to the star rules when it closes a lunch. Before, it left the combo out, so on Reddit a lunch could never earn its third star ("Reach a ×4 combo at the pass"), even though the night bar and the help promised it. Found while adding restaurant tiers. Dinner is unchanged (its stars never read the combo).

**Refused:** none. Devvit or third party: none. Code: `src/server/core/game.ts` (`lockService`); test in `shifts.test.ts`.

## 2026-11-24 — The Test Kitchen feeds the restaurant (plan v5, milestone K-M1)

**Decision:** the hands-on kitchen and the restaurant become one game in four ways. (1) **Chef skills** (K1): each Test Kitchen star is a skill point; a point buys one rank (up to three) in **Knife** (a hand prep counts as perfect up to 25% from the ideal, not 20%), **Fire** (the perfect box for a flip, stir or toss grows from ±15% to ±18%), **Rhythm** (the combo lapses after up to 10 s, not 8) or **Charm** (a party seated at a ✦ table tips up to 15%, not 10%). They are set in Team under "Your hands at the pass", between nights only, and can be moved freely. (2) **The catering gig** (K2): the date's kitchen shift is a neighbor's order; reaching its first star line in solo once a day pays $60, $100 or $150 by shift, 15 XP and two of a crop. (3) **Today's headline in the kitchen** (K3): one visible change per headline in a timed shift, said on the briefing (quiet: orders wait 15% longer; rush: they arrive a fifth sooner; rain: a wet floor slows walking; supplier: a burger earns 60, not 80; critic: a missed order costs 40, not 20; payday: tips half again as big; inspection: dirty plates left at the hatch cost 10 each). (4) **What a shift gave** (K8): the kitchen's receipt says "+1 skill point: spend it in Team" and offers the gig's Collect button; a "Gig" chip on the between-nights strip opens the kitchen.

**Why:** plan v5 Part 3 (plan v4 road 1): the kitchen was a separate arcade with a small research bonus. Now its stars change how the owner plays the pass, and it has a daily reason to visit.

**How it stays safe:** the kitchen is not replayed on the server, so everything it gives is small and bounded. Skill ranks sit in the saved restaurant (a replay input like the furniture); the server's `setSkills` route checks the ranks against the stars in the **stored** kitchen save and refuses with the doors open. The ranks are an optional key: a restaurant without skills carries none, so the replay hash, the goldens and the bot calibration are unchanged. The gig is paid through the world routes, once a UTC day (`gigDate` in the world), only when the stored kitchen save holds **today's** record for today's shift at or above the target; the save keeps that record only for the server's own date. A kitchen result still never reaches the daily stars, the streak, a board, a tier or a season (decision 12).

**Changed from the plan:** the critic's kitchen twist is "a missed order costs double", not "a VIP who wants a perfect plate" (one rule, no new order type). The gig is not a daily-round task: a round's three tasks must be doable by everyone at that level, and the kitchen arrives by the unlock ladder, not by level.

**Refused:** paying the gig automatically when a save arrives (the cash goes into the restaurant, which needs its revision, so it is an explicit Collect); skills in the browser game (the server checks the points); a reset fee for moving points (it would punish trying the perks).

Devvit or third party: none new. Redis: the existing `arcade:<uid>` value gains an optional `day` record; `world:<uid>` gains `gigDate`. Routes `POST /api/world/skills` and `POST /api/world/gig`. No new permission.
Code: `src/management/skills.ts`, `ChefSkills.tsx`, `src/arcade/gig.ts`, `src/game/kitchen-twist.ts`, `src/game/engine.ts`, `src/game/arcade-save.ts`, `src/server/core/world.ts` (`setSkills`, `claimGig`, `kitchenView`), `TasksStrip.tsx`, `src/pages/Index.tsx`; tests `kitchen-joined.test.ts`, `kitchen-joined.browser.test.tsx`.

## 2026-11-24 — The headline and the result point to the next move (plan v5, milestone M4)

**Decision:** four small guides around the night. (1) **Tonight's tip**: from the second night, a line under the goal says what to do about today's headline, read from the room as it stands, with a button to the panel ("Comfort counts more for tips tonight: add a plant or a lantern" → Build). (2) **A live star tracker**: during service the goal's star fills when it is met so far, and two chips show the second star (challenges, or the rating at lunch) and the third (the profit to beat, or the combo at lunch). (3) **Try next** on the result card: one line from the receipt (seats, layout, prices, tidiness, the second star, money), with a button to the panel. (4) On the pass, a **Next** tag on the most urgent row, and for the first three nights the five jobs in one line with the current one lit.

**Why:** plan v5 findings D5, D10 and D11: the star rules were invisible during the night, the headline never said what to do about it, and the card said what happened but not what to change.

**How it stays honest:** the tracker is labelled as the night "so far"; the server's replay still decides. The closing rating formula moved, unchanged, into `nightRating` (`rating.ts`), which the engine calls at closing and the tracker calls during the night, so the two cannot drift. The golden hashes and the bot calibration are unchanged. Checked on 14 dates: at the last tick the preview's challenge count always matches the receipt, and its goal matches on at least 85% (a goal settled at closing, such as the inspection's dirty seats, can still flip in the last second).

**Refused:** a "cook it yourself" line in Try next (the card's "Your hands" line already says it); a fourth line in the night bar (the tracker shares the goal's line on a phone).

Devvit or third party: none. Code: `headline-tips.ts`, `rating.ts`, `stars.ts` (`previewStars`), `awards.ts` (`tryNext`), `TonightBar.tsx`, `RedditLayer.tsx`, `Pass.tsx`, `engine.ts` (`nightRating`, `nextPanel`); tests `star-preview.test.ts`, `coach.browser.test.tsx`.

## 2026-11-24 — The interface grows with the player (plan v5, milestone M3)

**Decision:** on Reddit a new owner sees one system at a time. Night 0: only Open and the pass (the guide teaches them). From night 1: Build, Goals, and Rush and Free on tickets. From night 2: Menu, the Garden and the Test Kitchen. From night 3: Team, 2× and 3× speed, and Hold to prep. From night 5: the Street. Each arrives with one introduction card from the chef, pointing at its tab. On the fourth night a card says the headline now sets the first star's goal. One-time tips explain a decision card, a VIP, the bank's notice, a milestone ready to collect and a crop ready to pick. A dot on Goals or Garden says something there is ready.

**Why:** plan v5 finding D8: about fifty named ideas were reachable before the first service. Hiding a system changes nothing in the engine: it runs with its defaults, as it did for a player who never opened its tab.

**Who sees it:** only Reddit players whose session tracks the tour. A player who skipped the tour is taken to know the game and sees everything. Settings → "Show everything" turns the ladder off on that device (browser storage, wrapped so a blocked storage simply leaves the ladder on). The browser game keeps everything visible.

**Refused:** a toast when a milestone becomes ready (on a phone it covered the Lunch/Dinner picker and blocked the next tap; the dot and the one-time tip say the same without covering anything); hiding systems by changing the engine (it would move calibration).

Devvit or third party: none new (the tour's Redis hash holds the introduction and tip ids). No new permission.
Code: `src/management/ladder.ts`, `badges.ts`, `tour.ts` (`tipStep`), `Coach.tsx` (`ladderCtx`, `prefs`), `ManagementGame.tsx`, `Pass.tsx`, `RedditLayer.tsx`; tests `ladder.test.ts`, `coach.browser.test.tsx`.

## 2026-11-24 — Goals, the books and the street; Road ahead; a daily round (plan v5, milestone L0)

**Decision:** the Ledger tab, which held a dozen unrelated things, is split by job. **Goals** (a dock tab) is what to aim for: Road ahead, today's round, the daily challenges, milestones (ready ones on top), research and the regulars. **Money** opens from the cash in the header: the week, the register, tonight's totals, the loan and the last 20 receipts. **Street** holds the neighbors (open doors, visits, cooking together, reminders) and opens from Goals or the neighborhood view. **Road ahead** names the next three goals with progress: a milestone ready to collect, what the next player level opens, the east terrace, research, the nearest milestone. A **daily round** of three small tasks (one in the garden, one at the pass, one more) pays XP once each, and five full rounds in a week open a **weekly crate** ($150 and 30 XP). The Test Kitchen button sits beside Open on phones from the third night, not inside the Ledger.

**Why:** plan v5 findings D8 and D9 (everything at once, rewards nobody finds) and R4 and R6 (no visible long arc, day 30 the same as day 3). The round gives every day a short reason to visit the garden and play a service, without a timer that blocks anything.

**How it stays honest:** the round lives in the world (`world:<uid>`, the same 30-day key) and moves only from server routes (plant, water, harvest, deliver, start a batch) and from the lock's replayed receipt (guests served, stars, best combo). The day's tasks are fixed by the date and the level the day began at, so a level-up does not swap them. The crate is claimed through the world's revision-checked change, refused while a service is open.

**Refused or changed:** seven rounds for the crate (five of seven, so one busy weekend does not lose a week); a round task that needs a purchase; tasks that count anything a client reports. **Deferred:** the skyline growing with the player level (P2), because it is 3D placement that needs a visual check.

Devvit or third party: Redis only (a `round` field in the existing world value). No new permission. New route `POST /api/world/crate`.
Code: `src/management/round.ts`, `road-ahead.ts`, `RoadAhead.tsx`, `DailyRound.tsx`, `Panels.tsx` (`GoalsPanel`, `MoneyPanel`, `StreetPanel`), `ManagementGame.tsx`, `TasksStrip.tsx`, `help-content.ts`, `src/server/core/world.ts` (`onRound`, `awardXp`, `claimCrate`), `worldstore.ts`, `src/server/routes/api.ts`, `src/shared/api.ts`; tests `round.test.ts`, `road-ahead.test.ts`, and the Ledger tests moved to Goals and Money.

## 2026-11-24 — A guided first lunch (plan v5, milestone M2)

**Decision:** a new owner's first lunch is taught in the game itself. Basil the chef welcomes them, points at Open, and then **freezes the night** at each job until the player does it: seat (with what ✦ cosy means), take the order, cook, serve, clear. Before the first dish he explains the bar, then runs the cooking at **½×** with live cues ("In the box: Flip now!", "Green: Plate it!"). Then he hands the rest of lunch over with the whole job in one line. The first result card explains the three stars inside it. After that card the guide walks through buying a table on a **gold (cosy) tile** in Build, and ends with what dinner and tomorrow are for. Skip is on every step and Escape skips; Help offers "Replay the tour on my next lunch".

**Why it is the real, verified lunch:** freezing uses the engine's pause and slowing uses its speed. Both only change how fast the frame clock feeds the fixed 0.1 s steps; pass actions are accepted while paused and stamped with the current tick; the server's lock replays the log with no wall-clock check. `guided-replay.test.ts` plays lunches exactly that way through the real frame clock and gets the server's hash on three dates. While the night is frozen the team's 3 to 4 second fallbacks cannot fire, so a new player always gets to make the move.

**Also:** a ½× speed (presentation only). On Reddit a new owner sees ½× and 1× for the first three nights, and "Hold to prep" joins the cook card from the fourth: two taps to learn first, not three. The Build grid tints the tiles where a table would be cosy, from `cozyTiles`, tested tile for tile against the engine's `isCozy`.

**Refused:** a separate tutorial level (a second engine and a fake server, and the real first night would still be unexplained); a tour library (plain React and an SVG mask with a hole that lets taps through); pointing into the result card from the overlay (the card is a modal, so its lesson lives inside it); hiding the floor jobs on night one (the team would do them and the player would learn less).

Devvit or third party: a Redis hash `tour:<uid>` (TTL 90 days) of what the guide has shown, from a fixed allowlist of ids (`TOUR_IDS` in `src/shared/api.ts`), written by `POST /api/tour` (60 a minute) and returned with `/api/today`. No new permission.
Code: `src/management/tour.ts`, `Coach.tsx`, `cook-zone.ts`, `layout.ts` (`cozyTiles`), `BuildGrid.tsx`, `engine.ts` (`Speed`, `RemoteSession.tour`), `ManagementGame.tsx`, `Pass.tsx`, `RedditLayer.tsx`, `InteriorsPanel.tsx`, `src/server/core/tour.ts`, `src/server/routes/api.ts`, `src/client/session.ts`; tests `tour.test.ts`, `guided-replay.test.ts`, `tour-server.test.ts`, `coach.browser.test.tsx`, `pass.browser.test.tsx`, `table-number.test.ts`.

## 2026-11-24 — Clear symbols, true help, numbered tables (plan v5, milestone M1)

**Decision:** every symbol now means one thing. Stars are only the night's score; reputation is a thumbs-up out of 5; a "star guest" is a **VIP** with a crown; the hustle chain is shown as **Combo** with a lightning icon (the flame is the streak's alone). Rush and Comp are text buttons ("Rush", "Free · 2 left"). The seat buttons show the two best tables as "Table 3 ✦", and every table has a number plate in the room during service and in Build, from one `tableNumber` helper, so "Table 2: order" points at something you can see. The night bar's money reads "$24 to break even" or "Profit so far +$12" instead of a bare "−$48". The ? button shows at every width and opens a *How to play* written for the Reddit game (`src/management/help-content.ts`); the old one described the browser game (offline days, renovation). The splash says what the game is in one sentence and its button reads "Play today's service". In portrait, service frames the room edge to edge.

**Why:** plan v5 findings D1 to D7 and D12: the author found the game hard to understand at first; the code showed one star icon with four meanings, numbers in the pass with nothing to match in the room, and help text from the browser version hidden on phones.

**Refused:** three seat buttons (they did not fit "Table n" on a 360 px phone; the team seats anyone you skip); showing the capital-warning banner on Reddit (its only action, closing for renovation, is refused there by design: the daily service runs its full length).

No engine rule changed: no new state field, no golden refresh. Also fixed: the journeys test's fake server now answers the garden's GET, which had left five unhandled rejections in every run. Devvit or third party: none.
Code: `Pass.tsx`, `TonightBar.tsx`, `bills.ts`, `RestaurantLabels.tsx`, `FurnitureView.tsx`, `layout.ts`, `ManagementGame.tsx`, `help-content.ts`, `Panels.tsx`, `InteriorsPanel.tsx`, `DailyChallenges.tsx`, `GuestSatisfactionBar.tsx`, `daily-challenges.ts`, `stars.ts`, `RestaurantScene.tsx`, `src/client/splash*`; tests `bills.test.ts`, `table-number.test.ts`.

## 2026-11-24 — Plan v5 grows: the long game, and plan v4 merged into it

**Decision:** the author wants the game to be something people return to every day and build something substantial in, like RollerCoaster Tycoon or Clash of Clans, and asked for plan v4 (the Test Kitchen, never started) to be brought into plan v5. [`plan-v5.md`](plan-v5.md) now has three parts: learn it, the long game, and the Test Kitchen. Its tracker is the live one; `plan-v4-kitchen.md` stays for history, and its "E" items are renamed "X" in the new tracker so they do not clash. Nothing is built.

**Why:** the code shows the restaurant runs out of things to become in about two weeks of daily play. The roof grows once (10 to 14 tiles wide), staff stop at 6 and at level 3, stations at level 3, player levels at 10 (about day 10 to 12 at 120 to 150 XP a day), research after 3 items and milestones after 10. The headline goals are fixed numbers, so a grown restaurant meets them without trying.

**What was chosen:** a spine of seven restaurant tiers (stall to legend, about ten weeks for a daily player). Each tier is a builder project that opens room, a new kind of room (lounge, drinks bar, takeaway window, private room, second floor, chef's table) and more staff, and scales the goals so stars stay earned. Around it come staff who grow with traits, collections (recipe book, regulars' album, decor sets, trophies), a daily round of tasks, a weekly food festival, a free cosmetic season track, a block level for the subreddit, and a skyline that grows. Pacing is set by a 70-day progression simulator, not guessed. All night-rule changes land once as engine version 3, after the submission. Before the freeze, only pieces that change no night rule: Road ahead, the daily round and the skyline.

**Refused:** idle income across days (the earlier refusal stands: it spends the headline without the player); payments or a paid season track; raids, stealing or any loss to another player; votes or comments as game inputs; an unverified kitchen score reaching stars, streak, tier or season (plan v4's trust rule kept).

Devvit or third party: planned Redis state for the daily round, seasons, festivals and the block level (each with a TTL), the scheduler for the season reset with a lazy twin, the media capability for a scorecard image later. No new permission. Plan: `docs/plan-v5.md`.

## 2026-11-24 — Plan v5: easy to learn, clear to play

**Decision:** the author said the game is hard to understand at first and asked for a plan to teach it from the ground up. [`plan-v5.md`](plan-v5.md) holds the diagnosis (twelve findings, each with the file behind it), the design and a tracker. Nothing is built.

**Why:** reading the code and the phone screenshots found that nothing names the loop (set up, serve, stars), the first lunch is unguided while the team takes every job within 3 to 4 seconds, the pass says "Table 2" while no table in the scene has a number, the star icon means four things, the star rules are hidden during the night, and the *How to play* dialog still describes the browser game and is hidden on phones.

**What was chosen:** a guided first lunch that is the player's real, verified lunch. It freezes the night at each beat with `pause` and slows the cooking step to ½×. Both are presentation only: the server replays tick-stamped actions with no wall-clock check, and pass actions are accepted while paused. Then an unlock ladder by nights played (Reddit only, with "Show everything"), one meaning per symbol, a live star tracker, a tip for each headline, a "Try next" line on the card, a Goals tab in place of the Ledger, and signposts in the room (table numbers, a host stand, a pass counter, a cosy aura).

**Refused:** a separate tutorial level (a second engine instance and a fake server, and the real night would still be unexplained); a tour library (plain React and CSS are enough); any engine or starter-layout change before the 5 December freeze (longer team fallbacks for new players and a new starter layout wait, because they move the calibration and the golden hashes).

Devvit or third party: a planned Redis set `tour:<uid>` (TTL 90 days) for what the guide has shown; no new permission. Plan: `docs/plan-v5.md`.

## 2026-11-19 — Plan v4: the Test Kitchen stays and gets a plan

**Decision:** the author wants the Test Kitchen kept, joined to the restaurant's gameplay and expanded. [`plan-v4-kitchen.md`](plan-v4-kitchen.md) holds the plan and a tracker (every item has an id, a size, what it needs, a status and a "done when"). Nothing is built.

**The rule that orders it:** the restaurant's score is verified because the server replays it; the kitchen is real-time and is not replayable, so it stays **bounded** (small, capped, never reaching the daily stars, the streak or a board) until a deterministic kitchen core can be replayed. Road 1 (skills, a daily catering gig, the headline in the kitchen, a signature dish, a faster workshop) comes first; road 2 (a verified Daily Kitchen, ghosts, online co-op) last.

**Refused:** an unverified kitchen result affecting the boards, stars or streak; running the kitchen inside a restaurant night (it would break the night's pacing and cannot be replayed).

Devvit or third party: none yet (later: realtime for online co-op, media for a result image). Plan: `docs/plan-v4-kitchen.md`.

## 2026-11-19 — Fix: a service left open no longer locks the garden for days

**What the author saw:** planting always answered "Finish tonight's service first". The garden refused to change while any service was open, and looked at yesterday's key as well. A service that was opened and never closed (leaving the post or reloading mid-service) cannot be seen or closed by the game, so it blocked the garden until the entry expired.

**Fix:** only a service opened in the last 12 minutes counts (`hasLiveOpen` in `game.ts`, used by the garden's guard and by the builder's settling). A real service lasts under five minutes. The lock still works for a service that really is running; an abandoned one simply stops holding the restaurant. Tests: a fresh open still blocks, one 20 minutes old does not, and a builder job due during a live service still waits. Found from the author's phone test; the automated tests had not covered a stale open entry.

Devvit or third party: none. Code: `src/server/core/game.ts`, `src/server/core/world.ts`, `src/test/world.test.ts`. Also written: [`remaining-work.md`](remaining-work.md).

## 2026-11-19 — The farm: a real garden view, and a playtest aid for the timers

**Why:** the author asked for a garden "like FarmVille" so the screen is not always the restaurant, and for a way to see the real timers on a real device without waiting hours.

**What was built:** (1) **The farm view.** A fenced yard with four raised beds (six crop tiles each), a shed, a well, a scarecrow, flowers and three hens, standing far from the city in the same scene (`GardenYard`, `garden-yard.ts`). The Garden tab takes the camera there; so does a new camera button ("Farm view") on the camera cluster, and the doors opening brings it home. The camera cuts to the farm and frames it above the panel like any other view. (2) **Tap a bed.** Ready: harvest it. Growing and not watered: water it. Growing and watered: it says how long is left. Empty: the seed choice opens. A locked bed waits under a cover until its level. (3) The roof's planter boxes and the farm share one plant model (`CropMesh.tsx`: sprout, stems, fruit, wilted; mushrooms are caps). The Garden panel follows the shared garden view, so a tap on a bed and a tap in the panel agree. (4) **Playtest aid.** A moderator-only subreddit menu item, "Playtest: skip 6 hours of my garden timers", moves the asker's own crop, builder and workshop timers back six hours (`fastForward`), so a tester sees ready crops and finished jobs on a real device in a minute. It touches no one else's world and nothing in a night.

**Refused:** a farm with more than four beds (the plots are a level reward, not a grid to fill), animals that do anything (the hens only wander), and a farm during service (the restaurant needs the screen then).

Devvit or third party: one more moderator menu item in `devvit.json` (`/internal/menu/skip-timers`); Redis as before. No new permission.
Code: `src/management/GardenYard.tsx`, `CropMesh.tsx`, `garden-yard.ts`, `RestaurantScene.tsx` (`garden`, `onBed`), `ManagementGame.tsx` (`tapBed`, the Farm view button), `src/server/core/worldstore.ts` (`fastForward`), `src/server/routes/menu.ts`, tests `garden.browser.test.tsx`, `world.test.ts`.

## 2026-11-19 — Plan v3, the rest: workshop, saved layouts, chef specialisation, the garden on the roof

**What was built:** (1) **Workshop.** Stock (2 h), dough (1 h) and pickles (8 h), made from garden produce on server timers (levels 2, 3 and 4); the produce goes in when a batch starts and the goods come out when you collect. A dish that uses one (`goodFor`) takes one from the pantry, is cooked 30% faster by the team and tips 10% more (`guest.prepped`). (2) **Saved layouts.** Three slots in the Build panel remember where every piece stands; Use puts the room back for free. A slot is "out of date" once something was bought or sold since, and a layout that no longer works (`layoutError`) is refused. The pieces move in the saved restaurant on the server and the client adopts it; there is no new planning action. (3) **Chef specialisation.** A chef can be given a station (planning action `assign`, state `assignments` by staff id): it takes that station's tickets first and cooks them 20% faster. (4) **The garden is on the roof.** A planter box per plot on the left parapet, drawn from the server's last report: sprouts, taller stems, then fruit when ready, brown when wilted. Code-built from boxes and cylinders, so no new model. (5) The tasks strip also shows finished batches.

**Calibration:** unchanged. Every bot has an empty pantry, no levels and no assignments, so the 21-date and judging-week gates pass without touching a number. The golden hashes were refreshed once more for the new state fields (`assignments`, guest `prepped`); the reports did not change.

**Refused:** a saved layout that could place a piece on top of another (it is checked by the same `layoutError` the engine uses); a second currency for prepared goods.

Devvit or third party: Redis (the world key grew by `crafts` and `layouts`; same TTL).
Code: `src/management/crops.ts` (`RECIPES`, `goodFor`), `src/server/core/world.ts` (`startCraft`, `collectCraft`, `saveLayout`, `useLayout`), `src/management/useLayouts.ts`, `src/management/InteriorsPanel.tsx` (`LayoutSlots`), `src/management/Panels.tsx` (the station chips), `src/management/RestaurantScene.tsx` (`RoofGarden`), `src/management/engine.ts` (`assign`, `spendPrepared`), tests `world.test.ts`, `roster.test.ts`, `garden.browser.test.tsx`.

## 2026-11-19 — Plan v3, phase 3: the block (party, shared fridge), the tasks strip and sound

**What was built:** (1) **Block party.** A weekly counter per community (Monday to Sunday UTC) of every verified star: the lock adds the stars a result gained over what that player already had for that shift, and nothing else writes it. Three tiers (12, 40 and 100 stars) release a cash gift ($100, $200, $300) to anyone who earned a star that week, once per tier per player. (2) **Shared fridge.** One crop a day left for a neighbor and one a day taken, from a counter hash that never goes below zero; a refused change puts things back (`pre` and `undo` hooks in the world routes). Ids and counts only, no names. (3) **A tasks strip** under the daily bar between nights: crops ready or the next harvest time, the builder, and orders to fill; each chip opens the Garden. (4) **Sound for what you do**, made by the same mixer with no files: a chain chime that rises with the chain, a coin when a table pays, a bell when a party arrives, a ding when a dish is ready, a flip, a plop, a pop and a hammer. Cues follow the one soundtrack switch, only after the first tap, and nothing listens on the server, in the bots or in a replay.

**Refused or left out:** raiding or taking from another player (the fridge is a gift, not a trade), chat, a leaderboard of donors. The party counts up only: a result that is later replaced by a worse one is not subtracted. The workshop, saved layouts and the staff roster remain on the cut list.

Devvit or third party: Redis (counters and hashes with TTLs of 2 to 21 days). No new permission, no Reddit API call.
Code: `src/server/core/block.ts`, `src/server/core/world.ts` (`claimParty`, `leaveInFridge`, `takeFromFridge`), `src/server/core/game.ts` (the lock adds stars), `src/management/Garden.tsx` (the block), `src/management/TasksStrip.tsx`, `src/audio/cues.ts`, `src/audio/mixer.ts` (`cue`).

## 2026-11-19 — Plan v3, phase 2: the world between nights (garden, pantry, order board, builder, experience)

**What was built:** (1) **The rooftop garden.** Two plots (three at level 3, four at level 5) and six crops with real timers: tomatoes 20 min, basil 40 min, lettuce 1 h, chilies 3 h, scallions 6 h, mushrooms 12 h, unlocked by level. Plant (a few dollars of seed), water once (25% off what is left), harvest into the **pantry**. A crop left a day after it is ready gives half; the plot is never lost. (2) **The pantry in the night.** A dish whose ingredients are all in stock spends one of each, costs nothing for ingredients and tips 15% more (`guest.grown`). An empty pantry, which is every bot and every browser game, changes nothing. (3) **The order board.** Three neighbors a day, from the date and the level, ask for produce; delivering pays cash and XP. (4) **Experience and levels.** XP from harvests, orders and every verified service (stars, guests served, best hustle chain); ten levels gate plots, seeds, upgrades and the second builder. The card shows "+N XP · Level L". (5) **The builder.** One builder (two from level 4) upgrades a kitchen station to level 2 (30 minutes, half its price, needs level 2) or level 3 (3 hours, 90% of its price, needs level 4). A level 2 station is 15% faster for the team and tips 5% more; level 3, 30% and 10%. One overtime a day finishes a job at once for $2 a minute left. (6) A **Garden** tab (the fifth tab; it fits a 320 px phone, and only appears on Reddit).

**How it stays honest:** the world is in Redis (`world:<uid>`) on the server clock and is never replayed; it reaches a night only as inputs copied into the opening snapshot (the pantry and the station levels in the saved restaurant). Every change goes through `/api/world/*`, checks the restaurant's revision, is refused while a service is open, and is rate-limited. A finished builder job is written into the saved restaurant without a new revision and never while a service is open, because that service's close would overwrite it; it waits for the next planning. XP is added by the route after a lock, from the replayed receipt, never from a client claim. A phone's clock changes nothing (tested).

**Bug found by a test and fixed:** the wilting time was compared in seconds against millisecond timestamps, so every crop wilted five minutes after it was ready. A test now picks a crop six hours late and expects the full yield.

**Deferred or refused:** the workshop (stock, dough), layout slots and the staff roster stay on the plan's cut list; the garden and builder are the part that changes what a player does between nights. Golden hashes were refreshed (new state fields: `pantry`, `levels`, guest `grown`); the reports are unchanged.

Devvit or third party: Redis (a new key per player, 30-day TTL). No scheduler or notification is used yet, so a ready crop is only seen on the next visit.
Code: `src/management/crops.ts`, `src/server/core/world.ts`, `src/server/core/worldstore.ts`, `src/server/core/game.ts` (`settleUpgrades`), `src/server/routes/api.ts` (`/api/world/*`), `src/client/session.ts` (`world`), `src/management/Garden.tsx`, tests `world.test.ts`, `garden.browser.test.tsx`.

## 2026-11-19 — Plan v3, phase 1b: the night you play (floor, hustle, moves, decisions) and the bank

**What was built:** (1) **The door.** A guest now arrives at the door (`queued`, up to four) and waits to be seated; you tap a table, or the team seats them at the first free seat after 4 s. A table with a plant, lantern, bench or screen within two tiles is *cosy*: a party you seat there tips 10% more. (2) **Orders.** A seated guest (`seated`) is taken an order by you, or by a server after 3 s. (3) **Serve and clear.** Carry a finished dish yourself, or wipe a dirty seat, instead of waiting for the team. (4) **Hustle.** A quick seating (within 3 s), a quick order (within 2 s), a perfect plate, a well-timed move, a hand-off and a cleared table each add one to a chain; the chain lapses after 8 idle seconds; a live chain raises tips by 5% a step up to 50%. It is computed only from the tick-stamped actions. (5) **The station move.** Flip, stir, toss, turn or chop: one tap while a dish cooks, best at about half its time; a well-timed one forgives a late plate and adds to the chain. (6) **Decisions.** One at a time, from the date: a complaint (comp, apologise, ignore), an allergy (swap for $4, or hope) or a supplier (a $40 crate takes 25% off ingredients tonight); ignoring one takes the default after 12 s. (7) **The bank.** Two loss-making nights in a row, or cash below zero, put a veteran (seven or more services) on *final notice*; a further loss under notice lets the bank sell up to three of the most valuable removable pieces at half price into storage, lets the crew above the starter two go, clears the debt and takes 0.6 off reputation (not below 2.0). It never takes the last table or the last piece of a station the menu needs, never happens twice in a week, and the bank will not lend in the week after. A piece in storage costs 60% to put back. Name, stars, streak, records, regulars, research, outfits and history are never touched.

**Calibration (one pass, as planned):** the team alone is slower than before, on purpose (host delay 4 s, order delay 3 s). Measured over the next 21 dates: a decorated room left alone clears the headline goal on 13 of 21; the same room with the floor played clears 21 of 21 and earns about $80 to $250 more profit; a plain room left alone clears 3 of 21. The gates in `bots.test.ts` were rewritten for two kinds of player (`auto` and `floor`, a scripted owner who reacts one second after each job appears) and a new lunch gate; the first-three-nights goal became "serve 8 guests" because a restaurant that changes nothing could lose money on a rush dinner. A regular's happy visit now allows 75% of the patience, not 60%. Golden hashes were refreshed; the reports of nights that touch no new rule are unchanged.

**Deferred to phase 2, on purpose:** the furniture `level` and the `pantry` fields. They have no use until builders and the garden exist, and adding a field costs another golden refresh, so they arrive with the code that uses them.

**Refused:** a bankruptcy that deletes progress; a bank that takes from a player in their first seven nights.

Devvit or third party: none.
Code: `src/management/engine.ts` (`seat`, `order`, `serve`, `clear`, `move`, `decide`, `stepIncident`, `settleBank`, `foreclose`), `src/management/types.ts` (the constants), `src/management/Pass.tsx` (`Floor`, `IncidentCard`, `MoveButton`), `src/management/NoticeBanner.tsx`, `src/management/bots.ts` (`floorPolicy`), tests `floor.test.ts`, `floor.browser.test.tsx`, `bots.test.ts`.

## 2026-11-19 — Plan v3, phase 1a: lunch is a shorter night (the short first service, built)

**What:** the service length is now a property of the saved state: `shift` is `lunch` (60 s) or `dinner` (150 s, the default, so every existing night is unchanged). `shiftLength(state)` replaced the constant in the engine, the screens, the bills bar, the session and the replay limit. A new planning action `shift` chooses it; it is replayed like every other action. Wages, rent and the loan instalment are charged by the share of the day (a lunch pays 36 of 90), and a lunch has no daily challenges.

**Server:** a lunch has its own keys (`opens:<date>:lunch`, `runs:<date>:lunch`, `lb:<date>:lunch`), so the two services of a day never touch each other. A star in either keeps the streak and both count in the week. `getToday` returns `lunchRun`, `lockService` and `GET /api/board` take the shift. Posting, flair and the kitchen post stay dinner-only (they read the dinner result), so the lunch card does not offer them.

**Screens:** the first service is always lunch (the screen chooses it; the server does not enforce it, so a scripted client can still open a dinner). After that a Lunch / Dinner picker shows each service's stars for the day. The lunch card has its own three star lines: serve 5 and finish in profit; a rating of 4.0; a chain of 4 good moves at the pass (the hustle meter, built next).

**Golden hashes refreshed** because the saved state gained a field. The reports did not change (the same tests pass).

Devvit or third party: none (Redis keys only).
Code: `src/management/types.ts` (`SHIFT_SECONDS`, `shiftLength`, `billsShare`), `src/management/engine.ts` (`setShift`, `len`), `src/management/stars.ts`, `src/server/core/game.ts`, `src/management/RedditLayer.tsx` (`ShiftPicker`), `src/test/shifts.test.ts`.

## 2026-11-19 — Plan v3: more to play, and two refusals turned into designs

**Why:** after the 0.0.19 phone test the author said much of the game is still simulated and asked for the activity loops of Clash of Clans and FarmVille 2, plus the two items refused earlier.

**What was decided (design only, nothing built yet):** [`plan-v3.md`](plan-v3.md). (1) The night keeps its rules but gets more player steps (seat, order, station moves, clear, events, a hustle chain), each with a slower automatic fallback. (2) A second timescale lives in a server-clock "world" (garden, workshop, builders, order board, XP) that is not replayed and reaches the night only as inputs in the opening snapshot. (3) **A shorter first service** is now a design: the service length becomes a property of the night (a `shift`: lunch 60 s, dinner 150 s, banquet 240 s), the first night is lunch, and lunch is a second official service with its own board. (4) **A bankruptcy rule** is now a design that never deletes progress: final notice, then foreclosure takes the three most valuable removable pieces into buy-back storage, lets extra crew go, clears the debt and lowers reputation, with a seven-night grace and a once-a-week limit. (5) All rule changes land in one engine version bump and one recalibration. (6) New assets are mostly code-built primitives and synthesised sound, with at most two small models.

**Refused:** raiding or stealing from other players, payments, a timer that blocks a night, wilting that kills a plot.

Devvit or third party: Redis, scheduler and journeys, all already in use; push notifications only if the beta is granted.
Code or plan: `docs/plan-v3.md`.

## 2026-11-19 — You run the pass: orders always on screen, take a dish from a chef

**Why:** the author played on a phone and could not tell what the game was ("a strategy game or an action game?"), and the night "happened without me doing anything". The measurement behind it: a player who only taps Open earns a star on **4 of the next 21 nights** (`src/test/bots.test.ts`, first-week block), while the replay tests already show that cooking at the pass raises served guests and rating. So hands matter, but the screen said "Your team has it" and showed a ticket only when every chef was busy. Nothing told the player the game was theirs to play.

**What:** (1) The pass lists every new order, so there is always a ticket to act on; the Cook button pulses (not under reduced motion). (2) `RestaurantEngine.canTakeOver` and `claimTicket` now also take a dish a chef has just started (walking to the stove, or under half cooked): the chef is freed for the next ticket, the ingredients stay paid once, and the dish starts over in your hands. It changes nothing unless someone taps, so a night with no taps and every golden hash are unchanged (all 988 existing unit tests still pass); a night with take-overs replays to the same hash on the server (`src/test/take-over.test.ts`). (3) The first hint says what the job is ("You are the head chef. Tap Open, then cook the orders yourself."), the doors-open event no longer says "Your team has it from here", and the result card opens with **Your hands**: how many dishes you cooked and how many were perfect, or a plain line that a night with no cooking was run by the team alone. The counts are in memory on the engine (`cooked`), not in the saved state or the replay.

**Refused:** making chefs wait before they take a ticket (every bot night and the 21-date calibration would shift); cash for a perfect plate (it would add fields to the state and refresh every golden); a bankruptcy rule (still refused, it deletes progress).

Devvit or third party: none; no new permission.
Code: `src/management/engine.ts` (`canTakeOver`, `claimTicket`, `cooked`), `src/management/Pass.tsx`, `src/management/RedditLayer.tsx` (`handsLine`, `YourHands`, `hintLine`).

## 2026-11-19 — The first three nights have a gentler goal

**Why:** plan v2 phase D asked for a first-week curve and a new-player bot that must earn a star on days 1 to 3. The measurement above shows the starter restaurant clears the headline goal on 4 of 21 nights, so a new player who only taps Open saw 0 stars and no streak on most first nights.

**What:** on a player's nights 1 to 3 the goal is "Serve 8 guests" (or the headline's own goal, whichever is met). From the fourth night the headline's goal is the one that counts. `evaluateStars` takes the night number (the server passes `history.length`); `goalText` gives the line shown in the bars. A new calibration block in `bots.test.ts` runs a "coach" bot (the starter restaurant, no changes) over the next 21 dates and the judging week and fails if any of nights 1 to 3 has no star, and checks that doing nothing is **not** enough from night 4. The existing 21-date gates are untouched.

**Also built:** after the first night the result card's button reads "Spend your $X" and opens Build; the table carries a "Best first buy" badge for the first three nights.

**Refused:** a shorter first service. The service length is shared by every replay, bot and board, and the board compares like with like. The first night is instead made short in effort: one hint, one tap to open, orders on the pass, a goal that is met.

Devvit or third party: none.
Code: `src/management/stars.ts`, `src/server/core/game.ts` (the `lockService` call), `src/management/InteriorsPanel.tsx`, `src/management/RedditLayer.tsx`, `src/management/ManagementGame.tsx` (`nextPanel`).

## 2026-11-19 — The camera glides when a panel opens

**Why:** the author noticed that opening Build, Team, Menu or Ledger made the whole restaurant and city jump and rescale, because the canvas itself was resized and the camera refitted in one frame.

**What:** the scene's canvas now keeps one size. A panel or the placement bar covers part of it; `ManagementGame` measures that cover (`data-cover`) and passes it as `cover`, and `SceneClock` frames the room in what is left and moves there over about a third of a second (zoom and offset by `setViewOffset`). Rotating or switching to the neighborhood view still cuts, and a reduced-motion setting cuts everything. A hidden `scene-frame` element marks the area the camera frames, so tests can say "the room is above the panel" (two layout tests now read it instead of the canvas box).

**Refused:** keeping the resize and only easing the zoom (the centre would still jump), and a slide animation on the panels themselves.

Devvit or third party: none.
Code: `src/management/RestaurantScene.tsx` (`SceneClock`, `Cover`), `src/management/ManagementGame.tsx`.

## 2026-11-19 — Numbers use a plain face

**Why:** the pixel typeface made digits hard to read at small sizes (3, 8 and 0 run together), and cash, bills and ratings are what a player reads most.

**What:** the `Pixel Five` face that already supplied the digit 5 from Fredoka now supplies every digit and the signs that go with them ($ + , - . / : × and the minus sign). Letters stay in Pixelify Sans. One stylesheet rule, no new file.

**Refused:** dropping the pixel typeface altogether (the headings are the identity of the screen); a second numeric face (extra weight for no gain).

Devvit or third party: none (the Fredoka file was already bundled).
Code: `src/index.css`.

## 2026-11-19 — The second and third tellings lean the night a little

**Why:** plan v2 phase D wanted variants that are more than new words. The 21 titles were text only.

**What:** `headlineEffects` reads the date and moves one weight a few percent for tellings 1 and 2 (rush and quiet: arrival gap by 0.15 s; rain: tip comfort by 0.1; payday: price roll by 0.05; inspection: dirt penalty by 0.05). Telling 0, the one the judging week shows, is exactly the original, and a call with no date is the original too. All 21-date and judging-week calibration gates still pass without changing a number in them, and no golden hash moved.

**Refused:** variants that change the star lines (the gates are set from the bots) or add a new effect (it would need a new field in the saved state).

Devvit or third party: none.
Code: `src/management/daily-headline.ts` (`tellingOf`, `headlineEffects`), `src/test/daily-headline.test.ts`.

## 2026-11-19 — A rail of tabs on desktop

**Why:** plan v2 phase A asked for a left rail above 900 px, and the author asked for the unbuilt items to be built. From 1024 px the Build, Team, Menu and Ledger tabs sit in a vertical rail on the left, the bottom bar keeps seats, cosiness, Test Kitchen and Open, and the room is framed to the right of the rail. Phones are unchanged.

Devvit or third party: none.
Code: `src/management/ManagementGame.tsx` (the `nav`, `cover.left`).

## 2026-11-20 — Weekly rank; the challenge pips stay on one line

**Why:** plan v2 phase C listed a weekly arc as the reason to come back on day 3, 5 and 7. It was the first cut if time ran short; it was small enough to build.

**What:** `weekStars` in `server/core/game.ts` adds the stars of the player's official results from Monday to the current day (UTC), read from the `runs:<date>` hashes the lock already writes (nothing new is stored, so it cannot be forged). Tiers: Bronze at 1 star, Silver at 6, Gold at 12 (the most a week can give is 21). `today` and `lock` responses carry `week`; the card says "This week: 4 ★ · Bronze · 2 more for Silver". The three challenge pips in the pass are one row that scrolls sideways instead of wrapping to two lines on a phone.

**Tests:** `week-rank.test.ts` (Monday reset, Sunday belongs to the week before, tiers, one player's data only) and a browser test for the card line.

**Refused:** a weekly board across players (more names, more data, little extra value over today's board).

**Devvit pieces:** Redis reads only; no new permission. **Code or plan:** `docs/plan-v2.md` phase C.

## 2026-11-20 — Plan v2, phases D, E, F: tellings, one card, retention report; screenshots in the docs

**D (daily content):** each weekday's headline has three tellings (title and blurb) chosen by the week, so there are 21 distinct titles; the offset makes the judging week open on the original tellings (9 Dec is *Rain on the roof*). The numbers behind a headline are unchanged, so the bot calibration, the goals and the golden hashes are untouched. **Refused for now:** new mechanical variants and a new-player bot gate (the first-night calibration would need rewriting; see `plan-status.md`).

**E (one card):** the card now leads with stars, a large profit or loss figure, the award, the three goals, today's board and the neighbors; the kitchen card, stats and the till are under "The night in detail", flair and follow under "More", and Continue is pinned to the bottom. Two bugs found on the way: the pixel font's "fi" ligature drew "Profit" as "ProAt" (ligatures are off for the pixel interface), and the toasts covered the dock (they now sit above it).

**F (measurement):** `core/retention.ts` and a moderator-only menu item, *Retention report*, return totals (players, active today, active in 30 days, D1, D7, D30, lapsed share) as a toast. They are built from two things the game now records as players play: the day each player was first seen (`cohort:first`, 150-day expiry) and the set of players active each day (`active:<date>`, 40-day expiry), both ids only. Rates count only players old enough to have had day N. The privacy page says so. No new Devvit permission; one new menu entry in `devvit.json`. Journeys already covered the funnel (open, first guest, midway, receipt, official end, and each action), so no new events were added.

**Screenshots:** `tools/look-shot.mjs` takes phone and desktop screens from the running game with a stand-in daily post; `tools/shrink-img.mjs` makes them small palette PNGs in `docs/img/`. They are embedded in the README and in the how-it-was-built, design-decisions, devvit-and-reddit, submission and plan-v2 pages.

**Checks:** 981 unit, 231 browser and 3 engine tests, lint, both typechecks and the size budgets pass.

## 2026-11-20 — Plan v2, phase C: visible stakes (night bar, the till, today's board, streak freezes)

**Why:** the author could not see anything at stake ("no real stakes, no penalty that makes the grind worth it"). Rent, wages and loan instalments already existed in the engine, and reputation already set how often guests arrive (`9.5 - reputation * .6` seconds between arrivals), but none of it was on the screen. Phase C makes the existing stakes visible and adds two server-side ones, without ever deleting a player's restaurant (the earlier rule that a missed star never resets a park stands).

**What:**
- **Night bar** (`TonightBar.tsx`, `bills.ts`): during service the header shows how far through the night it is, **Bills $X** (wages + rent + loan instalment, exactly what `closeService` takes; a unit test compares it with the closing report), a bar for how much of the bills the till covers, the running net in green or red, and the headline's goal. The bills line is read from state; the simulation is untouched.
- **The till on the result card:** sales and tips, ingredients, wages and rent, loan instalment, profit or loss, and one sentence on reputation (`reputationLine`: more guests tomorrow, fewer, or the same), which is the stake of a bad night.
- **Today's board** (`server/core/board.ts`, `GET /api/board`): the night's official results, best first by stars then rating, from the sorted set the lock already wrote. Only the server's lock writes it; the route is read-only and rate limited, reads only today and yesterday, and names appear only for neighbors who left their door open (and for the viewer). Everyone else is "a neighbor". The card shows your place and the top three; it says nothing if the board is empty or the call fails.
- **Streak freezes** (`streakState` in `server/core/game.ts`): every 7 played days in a row earns a freeze (at most 2); a missed day spends one instead of ending the streak. It is a pure reading of the per-day bits, so there is nothing to store, forge or lose. Today does not count as missed until it is over. The card says how many are saved, or how many days to the next.

**Refused:** resetting or fining the restaurant for a bad night; showing every player's name on the board; a client-reported score; weekly arc and bankruptcy (kept for later; the plan lists weekly arc as the first cut if time runs short).

**Tests:** `bills.test.ts`, `board.test.ts` (ranking, privacy of names, today and yesterday only, rate limit, read-only), `streak-freeze.test.ts` (six cases), browser tests for the night bar, the till and the board on the card, and the board through the full-loop test's network. 975 unit and 231 browser tests pass.

**Devvit pieces:** Redis (the existing `lb:<date>` sorted set and `runs:<date>` hash); no new permission.

**Code or plan:** `docs/plan-v2.md` phase C.

## 2026-11-20 — Plan v2, phase A: a screen that reads as a game

**Why:** the author's phone and desktop screenshots showed a header card, a banner with a paragraph of instructions, a welcome card, five camera buttons, a status line, a challenges card and a two-row dock all on one 360 px screen ("so cluttered", "not a game, a SaaS app").

**What changed (`ManagementGame.tsx`, `RedditLayer.tsx`, `BusinessUpdates.tsx`, `CashRegister.tsx`):**
- The header is one row on every width: name, day, cash, reputation, settings. Captions and the clock only appear from the `sm` breakpoint up.
- The daily bar is two lines (neighborhood and date, headline, streak; the goal). The coach paragraph is gone; `hintLine` gives one short sentence at the bottom, only while planning ("Tap Open to run your first night."), and the pass explains service itself.
- The welcome card is gone. The milestone card stays on wide screens only.
- Camera: one button on a phone that opens zoom, rotate, reset and neighborhood; the full column on wider screens.
- The dock is one row on a phone (four icon tabs and a large Open button). The Test Kitchen moved into the Ledger panel on a phone and stays beside Open on wider screens.
- The weather and event text in the status line are wide-screen only; "Saved on Reddit" stays.
- Toasts are lifted above the dock (`offset` and `mobileOffset` in the Toaster).
- Panels, the placement bar and the scene use new offsets for the one-row dock; a wrapped dock (the plain browser game during service) pushes panels up.

**Kept:** every accessible name the tests use ("Open restaurant" is now an `aria-label` over the visible word "Open").

**Refused:** rewriting every panel's insides in this phase (the Build and Menu panels keep their contents; the sheet container comes first), a new component library.

**Tests:** 230 browser tests and 960 unit tests pass; six browser tests were updated for the new structure (camera toggle, the hint line instead of the coach paragraph, the Test Kitchen reached through the Ledger on a phone, the cash register as the stats anchor).

**Code or plan:** `docs/plan-v2.md` phase A; `tools/look-shot.mjs` takes the screenshots.

## 2026-11-19 — Scene pixel size is always 1; plan v2 written

**Why:** the author's desktop and phone screenshots showed the scene drawn in 3-pixel blocks ("too pixelated"), a crowded interface that did not read as a game, and no visible stakes. They asked for a fix (or a return to the non-pixel view if it could not be fixed) and for a new plan covering onboarding, visual craft, daily content, focus, end states, Journeys and the retention and engagement metrics.

**Decision:** `autoPixelSize` now returns 1 for every width (it was 1 on a phone, 2 on a tablet, 3 on a desktop). The per-weather 24-colour palette and the hard-edged interface keep the pixel identity; compared side by side at 1600 px (`tools/look-shot.mjs`), size 1 reads clearly and size 2 or 3 does not. `?k=2` and `?pixel=0` remain for comparison. The test that pinned sizes 2 and 3 now pins 1.

**Plan:** `docs/plan-v2.md`: six phases (a game-like screen, the first sixty seconds, a service screen with visible bills and stakes, a bigger headline pool and a first-week curve, one card with one next step, measurement), a timeline with a feature freeze on 5 December, and the risks. The stakes are designed to keep the earlier rule that a missed star never deletes a park: reputation, a visible bills line, a streak freeze, a daily board checked by the server's replay. Monetization metrics were considered and refused: payments stay off. The research was thin (vendor blogs, one Devvit page on an unofficial mirror); the plan says so.

**Not done yet:** none of phases A to F is built; they are the plan.

**Devvit pieces:** none turned on or off. **Code or plan:** `src/scene/pixel/pixel-settings.ts`, `src/test/pixel-settings.test.ts`, `tools/look-shot.mjs`, `docs/plan-v2.md`.

## 2026-11-19 — Repository renamed to flip-and-fry; listing text no longer leads with Reddit

**Why:** the author asked that the GitHub repository carry the same name as the game and the app (`too-many-cooks` was taken on Reddit, see the earlier entry), and that the store description sell the game itself, not the platform it happens to run on.

**What:** the GitHub repository is now `hatif03/flip-and-fry` (GitHub redirects the old address; the local folder and the `pre-devvit` tag are unchanged, and the local `origin` points at the new address). The listing description in `docs/listing.md` no longer says "in a Reddit post", and the policy pages link to the new address and name the author's Reddit account for contact. The privacy policy still says Reddit where it is describing where data lives, because that is true.

**Refused:** rewriting history entries that mention the old name; they record what was true then. No new Devvit permission.

**Code or plan:** `docs/listing.md`, `docs/privacy.md`, `docs/terms.md`.

## 2026-11-19 — Listing for the developer portal, privacy and terms, provenance answered

**Why:** the author sent the developer-portal screens (Developer Settings, In-app catalog) and asked exactly what to do while staying unpublished, as the organisers prefer. Filling the listing fields does not publish the app; they were blank.

**What:** `docs/listing.md` holds the value for every field (display name, 15 to 200 character description, terms and privacy URLs, NSFW off, category, tile tagline, featuring description). `docs/listing/` holds the images, composed from this game's own screenshots and icon by `tools/art/catalog-images.mjs` (tile 560 by 256, fallback 1500 by 1000, the 1024 icon) and a 12 second placeholder MP4 from `tools/art/catalog-video.mjs` (ffmpeg-static, already a dev dependency); every file is under the portal's 800 KB limit. `docs/privacy.md` and `docs/terms.md` say only what the code does (Redis only, no outside requests, user actions only on a button press, TTLs as in the code); they link from GitHub, so the repository must be public and pushed. Provenance: the author states the props, audio and original icon were made by them with free, partly AI-assisted tools; recorded as the author's statement in `docs/assets-provenance.md` and the README credits (no tool names were given, none invented).

**Refused:** `devvit publish`; an invented list of tool names; a video made to look like real gameplay (the placeholder is stills and is labelled as such).

**Devvit pieces:** none added; no new permission. **Third party:** none new.

**Code or plan:** `docs/listing.md`, `docs/privacy.md`, `docs/terms.md`, `tools/art/catalog-*.mjs`.

## 2026-11-19 — Documentation for the whole project

**Why:** the author asked for documentation that covers everything: how the game was built from the ground up, every design and engineering decision and why, how problems were solved, and how Reddit and Devvit are used.

**What:** `docs/README.md` is the index. New: `how-it-was-built.md` (the story in twelve steps, with a problems-and-solutions table), `architecture.md` (the pure-engine idea, layers, the life of a night, Redis keys, routes, rendering, hosted service), `design-decisions.md` (game, look and sound, Reddit, engineering and process decisions, each with what was refused), `devvit-and-reddit.md` (every capability used, the limits, what is unconfirmed on a device and how it fails), `testing.md`, and `plan-status.md` (the hackathon plan section by section against what exists). The README links to all of it. `submission.md`'s checklist was rewritten into what only the author can do (including how to test hosted service with two Reddit accounts), and `assets-provenance.md` records what the files' metadata does and does not say.

**Note on this log:** entries are history. Early entries describe intentions that later changed (for example the 18 November note that the pass would mount `KitchenEngine` per ticket; it became a deterministic timing bar with optional hold-to-prep, see the 19 November entry). The documents above describe the final state.

**Code or plan:** `docs/*`, `README.md`.

## 2026-11-19 — Hosted service: a neighbor helps at your pass (lockstep over realtime)

**The author's question:** can two phones be provided, or can I configure it myself? Everything that can be proven without phones is built and tested here with two simulated devices, a pretend network and the real server rules; what remains for real hardware is the latency feel and Reddit's realtime delivery (see the checklist). To try it for real you need **two Reddit accounts**, for example the owner account on a phone and a second account on a laptop or another phone, both in the demo subreddit.

**Design (plan section 12, built as written).** Each device runs the same deterministic engine; only actions cross the wire.
1. **Two pairs of hands.** The pass used to allow one dish at a time. State now holds `hands` (a list of up to two), each with `by` 0 (the owner) or 1 (a neighbor), and the pass actions carry an optional `by`. A solo log is unchanged (no `by` field), so every calibrated night, bot and golden receipt is as before. Each person cooks one dish at a time, cannot touch the other's dish, and a forged action for hands that are not there is ignored by the replay.
2. **Stamped inputs** (`src/management/coop.ts`, transport-free). In a hosted service a tap becomes an action that the **host** stamps 15 ticks (1.5 s) ahead of its own clock and announces; every device applies it on that tick, before that tick's step. The helper's tap goes to the host first. The host's own taps take the same path, so the host sees the same 1.5 s delay while sharing a night. The host's log of stamped actions is exactly what the server replays at the lock, helper actions included.
3. **Staying in step.** Every 5 seconds the host publishes a checksum of its state; the helper compares it with its own at that tick. A mismatch (a message that arrived too late) makes the helper start over from a fresh snapshot and the committed log, and say so. A helper that joins late takes the opening snapshot, the committed log and the host's last tick, then runs on to the present at the next checksum.
4. **The server relays and checks, and simulates nothing** (`src/server/core/coop.ts`). It keeps the opening snapshot and the committed actions for late joiners, allows **one helper a night**, accepts a helper's request only from that helper and only if it is a pass action (never a planning change), drops any tick the helper claims (the host decides), accepts commits and checksums only from the host, caps the log at 140 actions, rate limits everything, and treats a host silent for 60 seconds as gone. Realtime channel `coop_<hostId>` (no colon, as required); messages are a few per minute.
5. **Pause and speed are locked** while hosted, because one side pausing would let the other run on without it. A helper waits ("The host is away") if no checksum arrives for 20 seconds.

**Screens.** Ledger, "Cook together": a switch to invite a neighbor (takes effect when you open the doors), and the kitchens open for help with a **Help** button. While helping, a banner says so and has **Leave**; the restaurant on screen is the host's and none of it is saved or locked as the helper's (`Session.beginGuest`), and Leave reloads their own park.

**Tested:** the lockstep core with two engines and a pretend network (latency, lag, out-of-order messages, a deliberately late message caught by the checksum, late joining), the server rules (who may say what), and a whole hosted night end to end through the real server: both people cook, and the server's lock of the host's log gives the host's hash. 40-odd new tests; the cross-engine hash test still passes.

**Honest limits:** a helper whose connection is slower than about a second behind the host will drift and resync; nothing here measures real realtime latency (spike S7). The helper's score does not count (they get no stars); only the host's night is locked. There is one helper, not two.

**Code:** `src/management/{coop,CoopPanel,engine,types,actions,replay,Pass}`, `src/server/core/coop.ts`, `src/server/routes/api.ts`, `src/client/{coop,coop-controls,session,game}`; tests `coop.test.ts`, `coop-hands.test.ts`, `coop-server.test.ts`, `coop-client.test.ts`, `coop-panel.browser.test.tsx`.

## 2026-11-19 — Hands-on cooking inside the night: prep by hand (the author's approval used, and not needed)

**The author's question:** "I can approve whatever is needed, just tell me how to." The hands-on kitchen inside the night would normally mean letting the browser report a result ("I cooked it perfectly") and having the server accept it within bounds. That is the trade the author offered to approve.

**What I built instead, and why it is better.** I made the hands-on part **send inputs, not results**, so nothing needs to be trusted and nothing needs approving. While cooking a ticket the owner can **hold a Prep button** (chopping, trimming, seasoning) and let go when the bar sits in the green. Only two things are sent, a `hold` and a `release`, each stamped with the tick it happened on. The engine counts the held simulated seconds and judges them against the dish's ideal (`idealPrep`: 40% of its cooking time, at least two seconds): within a fifth of it is a clean prep, within half is decent, otherwise rough. The plate's quality then combines prep and cooking (`plateQuality`): a clean prep forgives a slightly late plate, a rough one costs the perfect plate, and a dish never prepped by hand is judged on cooking alone, so every calibrated night and every bot is exactly as before. Because the result is a pure function of tick-stamped inputs, the server's replay lands on the same night as the phone (tested), and a forged `hold` or `release` is simply ignored (counted in `rejected`, no effect on the receipt).

**Why not the 3D station.** The Test Kitchen's `KitchenEngine` station is a separate 3D game with its own simulation, so using it inside the night would need either a second WebGL scene on top of the restaurant (heavy on a phone, and the restaurant's own loop would have to be kept running underneath) or trusting a reported quality. The hold-and-release prep is hands-on, touch-friendly (a 44 px button, also Space or Enter), optional, and keeps the one property the port is built on. If the author still wants the 3D station inside the night, the cost is a server rule accepting a reported quality inside bounds; that is the approval they offered, and it is not needed for this.

**Limits:** `MAX_SERVICE_ACTIONS` rose from 80 to 140 (a prepped dish is four actions: claim, hold, release, plate). The pass shows the prep meter with its green window and says how the prep went. State gained `hands` (the dish in the owner's hands and its prep), so the golden replay hashes were refreshed once more.

**Code:** `src/management/{types,engine,actions,replay,Pass,RedditLayer}.ts(x)`; tests in `prep.test.ts` (11) and `pass.browser.test.tsx`.

## 2026-11-19 — The icon is redrawn, and the animals get portraits (drawn pixel art, no asset files)

**What "hand-drawn" meant and what I did about it.** The plan's UI kit calls for drawn pixel art (icon, portraits) approved by the author before it ships. The earlier icon was a mechanical reduction of a photo-like image, which left stray specks. The author asked me to just do it, so the art is now drawn deliberately, as code that places pixels, which is how it can be reviewed, changed and reproduced:
- **App icon** (`tools/art/draw-icon.mjs` writes `public/icon-pixel.png`, 1024 px, 6 KB): a chef hat built from three puffs and a band, lit from the upper left with shade only on the lower-right edges, and a flame drawn row by row beneath it, on the game's teal with one-pixel ink outlines. The old reduction script is deleted.
- **Species portraits** (`src/management/portraits.ts`): mouse, rabbit, bear and crocodile as 16 by 16 pixel faces built from ears, head, muzzle, eyes and a shaded edge, returned as SVG data URIs (so no files to ship). They sit beside each regular's name in the ledger. `tools/art/portraits-sheet.ts` writes a contact sheet to look at them.
- Not drawn: 9-slice frames from art (the interface frames are done in CSS: square corners, hard 3 px edges, hard shadows), and a thought-bubble sprite (the bubbles are CSS too). Those read as pixel art without image files.

**Why code and not an image editor:** nothing to host, nothing whose origin needs explaining (the provenance gap is only for the earlier AI-made files), tiny size, and the pictures stay in the game's palette by construction.

**Note:** `tools/art/portraits-sheet.ts` is run with `npx vite-node`, which `npx` fetched on first use. It is an authoring helper, not part of the game or its dependencies.

**Code:** `tools/art/`, `public/icon-pixel.png`, `src/management/portraits.ts`, `Panels.tsx`; test `portraits.test.ts`.

## 2026-11-19 — Push reminders, the game badge, a picture on kitchen posts, and real avatars (all with fallbacks)

**Why:** the three remaining Reddit features from plan section 3 (push notifications, media upload, snoovatars). The author asked for them to be completed. Each one is built so that Reddit saying "no" (a gated beta, an unapproved permission, a blocked image host) changes nothing the player sees except that the extra is missing. None of them can be proven from here; each is tested against a fake of the Reddit call, and the live behaviour is on the phone-check list.

**Push reminders (`src/server/core/notify.ts`).**
- A switch in the Ledger ("Remind me about my streak") asks Reddit to opt the player in or out (`notifications.optInCurrentUser`). Its own action, off by default, with a one-line explanation.
- A scheduler job `streak-reminders` (17:00) enqueues one notification, once a day, to opted-in players who have a streak and have not played today, linking to today's post ("Keep your {{days}}-day streak going"). The day's claim is taken first (so the job and a manual run cannot both send) and released if Reddit fails. At most 1000 recipients per call, the platform limit. No message ever goes to someone who did not opt in.
- **Game badge:** when the daily post is made, the app asks Reddit to show the game badge linking to it until the end of the UTC day (`requestShowGameBadge`), best effort like the highlight.

**A picture on a kitchen post (`media.ts`, `kitchen-card.ts`).** "Post my kitchen" now draws a 512 by 256 card in the game's colours (name, style, reputation stars, a pixel face) on a canvas and sends it as a PNG data URI. The server accepts it only if it is a genuine PNG under 300 KB, uploads it with `media.upload` (`permissions.media` is now `true`) and attaches the hosted URL to the post's user-generated content. If the picture is missing, invalid, or Reddit refuses the upload, the post is made without it. Assumption to confirm on Reddit: that `media.upload` accepts a data URI as its fetchable URL.

**Real avatars (`avatar.ts`, `NeighborAvatar.tsx`).** A neighbor's tag shows their pixel face at once and swaps in their Reddit avatar if Reddit has one and the image actually loads in the webview (a load error keeps the pixel face). The server looks a name up once a day and caches the answer, only for names that pass the Reddit-name check, and only passes on URLs on Reddit's own image hosts (`redd.it`, `redditmedia.com`, `redditstatic.com`), so a lookup can never point the page elsewhere.

**Refused:** notifying anyone who has not opted in, a reminder more than once a day, and a comment image (comments do not take one; the picture goes on the kitchen post, which does).

**Code:** `src/server/core/{notify,media,avatar}.ts`, `src/server/reddit.ts`, `src/server/routes/{api,scheduler}.ts`, `devvit.json` (`media`, the `streak-reminders` task), `src/management/{kitchen-card,NeighborAvatar,Reminder}.ts(x)`; tests in `reddit-extras.test.ts` (16) and `reddit-extras.browser.test.tsx`.

## 2026-11-19 — Models and audio compressed, MIT licence, provenance evidence

**Compression (author approved installing the tools).** Dev dependencies added: `@gltf-transform/cli`, `core`, `functions`, `extensions`, `sharp`, `meshoptimizer` and `ffmpeg-static`. None is in the Reddit build. `tools/compress-models.mjs` and `tools/compress-audio.mjs` turn the originals (kept in `tools/source/`, not shipped) into the files in `public/assets/`: the nine models went from 4343 KB to 731 KB (the largest from 608 KB to 101 KB) and the audio from 808 KB to 347 KB. Textures are cut to 256 px because the pixel look hides the detail; geometry is quantized and meshopt-compressed, and the decoder is bundled with three and drei, so no decoder is fetched. The perf budgets in `scripts/perf-check.mjs` were tightened to match. Checked with the real-model scene test, the pixel pass tests and a phone screenshot. Details: `docs/perf-log.md`.

**Licence.** The code is under the MIT licence (`LICENSE`, and `package.json` now says `MIT`, replacing the template's `BSD-3-Clause`). Chosen because it is short, permissive and the usual choice for a hackathon game. The README says the grant covers the code, and that the props, audio and icon are covered by the provenance notes, not the MIT grant.

**Provenance evidence.** The files' own metadata was inspected: the GLBs carry only `generator: glTF-Transform v4.4.0` (they were post-processed, so the original tool is not recorded), the MP3s carry only an ffmpeg (`Lavf60`) encoder tag, and the icon PNG has no text chunks. Git shows the files first entered the repository in commits `b454cef` and `3a84ec0` on 16 November. So the origin cannot be recovered from the files; `docs/assets-provenance.md` states exactly that and asks the author for one sentence of confirmation.

**Demo subreddit.** `devvit list installs` shows `r/flip_and_fry_dev` already has the Devvit Admin Helper App installed alongside Flip and Fry, so `dr-admin-approve` does not need installing. (Installing it again is refused: "You do not have permission to install this app version".)

**Code:** `tools/compress-models.mjs`, `tools/compress-audio.mjs`, `tools/source/`, `public/assets/`, `scripts/perf-check.mjs`, `LICENSE`, `package.json`, `README.md`, `docs/perf-log.md`.

## 2026-11-19 — Award stamps, and what stays open from section 7 and section 12

**Added:** each of the seven end-of-night awards has its own small stamp icon beside the banner (`AwardStamp` in `RedditLayer.tsx`), so the banner reads at a glance. Drawn art for stamps and portraits is still the preview-first step with the author.

**Decision: the pass keeps its deterministic timing bar, and the hands-on station is not wired into it (plan 7.1).** The plan's "ticket mode" would open a reduced `KitchenEngine` station for one dish and report `{seconds, quality, burnt}` back, which the server could only bound, not replay. The bar I built instead computes quality in the engine from simulated time, so the server's replay is the whole truth and a client cannot claim a perfect plate. That is the property the port is built around, so I kept it. The hands-on kitchen lives on as the Test Kitchen (7.2), which is unranked on purpose and feeds the restaurant only through the small, bounded research bonus. If the author wants the station inside the night anyway, the cost is a server rule that accepts a reported quality within bounds; I would want that decision from them, not make it here.

**Still not built, for the author to decide:** the hosted co-op (plan 7.3 and 12). It needs two things first: a hands id on the owner's cook (today one pair of hands cooks at a time), and a stamped-input protocol that can only be tested for real on two phones. The realtime channel it would use is already on (visit heads-ups). Of the Reddit features in section 3, the ones not yet used are push notifications (a gated beta the author applies for), media upload (spike S8, needs a device and a published permission check), and the snoovatar image (spike S3; the pixel face stands in).

**Code:** `src/management/RedditLayer.tsx`; test in `reddit-layer.browser.test.tsx`.

## 2026-11-19 — The Test Kitchen's share button becomes the Reddit comment flow

**Why:** plan section 7.2: "the old share button is replaced by the Reddit comment flow (canned text, explicit button)". The old one built an image card and called the browser's share sheet, which is not what a Reddit game should offer.

**What it does on Reddit:** the results screen shows **Post to the thread**. It opens a confirm panel with the exact line ("Test Kitchen · Golden Hour · solo · best 300 points · 2 stars") and "This posts as you, under today's results comment", then **Post as me**. Rules, the same as the restaurant's result: its own button, once a day, claimed before the Reddit call and released if Reddit fails, separate from the restaurant's comment, and never required for anything.

**Where the text comes from:** the server builds it from the **saved best** for that shift and mode (`arcadeComment`, shared with the client's tests), never from a number the browser sends. The arcade cannot be replayed, but this way a forged request cannot make the app post a score the player never saved. A request for a shift that does not exist or has no saved score is refused.

**Outside Reddit** the original image share is unchanged.

**Code:** `src/game/arcade-comment.ts`, `src/server/core/social.ts` (`arcadePreview`, `postArcadeResult`), `src/server/routes/api.ts`, `src/client/arcade-sync.ts` (`arcadeHttp`), `src/arcade/ArcadeShare.tsx`, `src/components/KitchenUI.tsx` (a `share` slot); tests in `arcade-comment.test.ts` and `arcade-share.browser.test.tsx`.

## 2026-11-19 — The Test Kitchen feeds the restaurant: a research bonus, and today's shift

**Why:** plan section 7.2. The hands-on kitchen and the tycoon should reward each other, and the Test Kitchen needs a reason to open it today.

**Research bonus.** A newly earned star in the Test Kitchen is worth 5 research points, at most 10 a day, once per UTC day. The server counts stars from the saved bests (`totalStars`, the arcade's own thresholds), so only a score that earns a **new** star pays, and a lower or repeated score never does. The points wait in Redis (`arcade-pending:{uid}`) and go into the park **at the player's next Open**, inside the same save that opens the night. That choice matters: changing the park from outside would bump its revision and make the client's next save look like another tab; applying it at Open keeps one writer. The snapshot the server replays already contains the points, so the night is verifiable, and if the Open fails the bonus is kept for the next one. The client tells the player with a toast ("The Test Kitchen earned +5 research").

**Bounded trust:** the arcade is not replayed on the server, so the bonus is small by design (at most 10 a day, and at most 18 stars' worth in a lifetime), and it never touches cash, stars, the leaderboard or the streak.

**Today's shift.** The menu has a "Today's shift" button: the date picks one of the three shifts, so everyone is offered the same one, and it is never one the player has not unlocked. One tap starts it, solo. It is a shared suggestion, not a ranking.

**Changed from the plan:** the plan said stars also "unlock staff cloth colors". The cloth is already unlocked by the research meter (see the research entry), so the stars feed that meter instead of a second unlock path.

**Code:** `src/game/arcade-save.ts` (`totalStars`), `src/server/core/arcade.ts` (`pendingBonus`, `spendBonus`), `game.ts` (`openService`), `src/client/arcade-sync.ts`, `src/arcade/{daily-shift,DailyShiftCard,TestKitchen}`; tests in `arcade-bonus.test.ts`, `arcade-sync.test.ts` and `test-kitchen.browser.test.tsx`.

## 2026-11-19 — The tomorrow card, and the submission package text

**Why:** plan section 10 (a tomorrow card with tomorrow's headline and the next research unlock gives a reason to come back) and section 16 (the Devpost text, the demo shot list and the hand-over list).

**What changed:**
- The result card now ends with a **Tomorrow** line: the date and headline, and the next study the research budget will open with its progress ("Next unlock: Stock pot (60/100)"). Once everything is open, the unlock part is left out. It uses only the replayed park and the date, so it is as trustworthy as the receipt.
- `docs/submission.md` holds the Devpost description (with the required port statement and the list of significant updates), the under-one-minute video shot list, and a checklist of what only the author can do: the demo subreddit and `dr-admin-approve`, moderator rights for flair and highlight, the phone-only checks, the license, asset provenance, the survey and the optional notification beta.

**Refused:** writing marketing claims that the build does not back. Every feature in the description is in the code and has a test; the hosted co-op, which is not built, is not mentioned.

**Code:** `src/management/RedditLayer.tsx` (`nextUnlock`), `docs/submission.md`; tests in `reddit-layer.browser.test.tsx`.

## 2026-11-19 — Verification pass and the first optimization pass (G11, part of G12)

**Why:** plan sections 19 and 20. Everything planned for the core loop is built, so the whole loop is now tested end to end, and the optimization that needs no new tools is done and measured.

**Verification added:**
- `full-loop.browser.test.tsx`: the whole night through the real screens on a phone-sized viewport, with the real server rules on a fake Redis and a fake Reddit: today's bar, a planning change saved by the server, the real Open button, the pass appearing, a cook at the pass during the night, the result card from the server's replay, posting the result (with the exact text shown first), flair, follow, and leaving the door open from the ledger.
- `judging-week.test.ts`: 9 to 16 December for three kinds of player through the real server rules: one daily post per day, a report for each finished day, streaks that count only verified days (and stay visible until a day passes with no star), no mixing of players, a service that crosses UTC midnight keeping its headline, and the whole week under a minute. A server replay of one night takes about 10 ms against a 300 ms budget.

**Optimization done** (details and numbers in `docs/perf-log.md`): Latin-only fonts, the 1.1 MB icon out of the bundle, the generated soundtrack, **quality tiers** (`src/scene/quality.ts`, `FrameWatch`; presentation only, so scores are identical on every tier) and `npm run perf:check`, a size guard with budgets for the splash, the initial and lazy JavaScript, models, audio and fonts.

**Waiting on the author, and recorded as such:** compressing the nine GLBs and the audio needs `gltf-transform`, an image library and `ffmpeg`, none of which are installed here; running them over the author's own files is the author's decision. Source maps (about 15 MB of the upload) are forced on by the Devvit Vite plugin. Draw-call, memory and throttled-CPU measurements need a device.

**Not done from the plan:** the hosted co-op (the engine needs a hands id on the owner's cook first), the ticket-mode station at the pass, the daily shift and the research bonus from Test Kitchen stars. They stay on the list.

**Code:** `src/scene/{quality,FrameWatch}.ts(x)`, `src/management/{CityWeather,RestaurantScene}.tsx`, `src/index.css`, `scripts/perf-check.mjs`, `docs/perf-log.md`; tests `quality.test.ts`, `full-loop.browser.test.tsx`, `judging-week.test.ts`.

## 2026-11-19 — Realtime turned on: a live heads-up when a neighbor visits

**Why:** plan sections 3 and 12 list realtime as a Reddit feature we use, and a visit to your kitchen is worth hearing about while you are in the game.

**Devvit capability on:** `permissions.realtime` is now `true`. It is used for one thing: when a neighbor visits a real kitchen, the server sends the bulletin note on that host's own channel (`visits_<hostId>`, no colon, as channel names require) and the host's open game shows it as a toast. Sample kitchens have no host and send nothing. The note is already on the bulletin by then, so a failed send changes nothing (it is caught and ignored), and the client ignores any message that is not a well-formed visit note.

**Limits kept in mind:** 100 messages a second per installation and 1 MB per message; a visit note is a few hundred bytes and visits are limited to three a day per player, so traffic is tiny.

**Known and accepted:** channel names are not secret, so anyone could listen on someone else's visit channel. All it carries is what the host's public bulletin line says (a visitor's Reddit name, how the visit went). Nothing private is sent on it.

**Not built, and why:** the hosted co-op from plan section 12 (several people at one pass, in lockstep). It needs the engine to support two sets of hands at once and a stamped-input protocol that can only be tested for real on two phones; a version built blind would risk the one thing the game must not lose, a verified score. It stays on the list with the engine change (a hands id on the owner's cook) as its first step.

**Code:** `src/server/core/doors.ts` (`VisitNotify`), `src/server/routes/api.ts`, `src/client/visits-live.ts`, `src/client/game.tsx`, `src/management/social.ts` (`visitChannel`), `devvit.json`; tests in `src/test/visits-live.test.ts`.

## 2026-11-19 — Neighbors get a pixel face (the snoovatar fallback)

**Why:** plan section 12 (snoovatar spike S3). A neighbor from the thread should look like a person, not a label.

**Decision:** ship the fallback first. `src/management/pixel-face.ts` draws a mirrored 5 by 5 pixel face from the neighbor's name, in one of the game's colours, as an SVG data URI, so it needs no network and cannot be blocked by the webview's content rules. It appears beside a visiting neighbor's thought bubble and next to the host's name in the neighborhood list.

**Spike S3 is not run:** whether an image from Reddit's CDN (`reddit.getSnoovatarUrl`) loads inside the webview can only be tried on a phone. When it is, a real avatar can replace the face in the same two places, with the face as the fallback if the image fails. Nothing else depends on it, and no avatar is requested until then.

**Code:** `src/management/pixel-face.ts`, `GuestSatisfactionBar.tsx`, `RestaurantLabels.tsx`, `Neighborhood.tsx`; tests in `src/test/pixel-face.test.ts`.

## 2026-11-19 — The inline card and the app icon

**Why:** plan sections 11 and 13.6. The feed card is the first thing anyone sees, and the listing needs a square icon under 500 KB.

**What changed:**
- **The splash now tells today's story from the post itself.** `src/client/splash-text.ts` builds the eyebrow (date), the headline title and its blurb from the post's own data (`context.postData`), so the card needs no server call and nothing to load. The daily post's data gained the `blurb` (still well under 400 bytes of the 2 KB limit; a test checks all seven weekdays). A kitchen post shows the kitchen's name and "stop by as a guest". Missing or odd data falls back to the plain card, and every value is set as text. The old placeholder round trip to `/api/init` is gone. The card has the pixel icon, the pixel typeface (a Latin-only Pixelify Sans face, about 8 KB), square edges and the same hard-shadow button as the game.
- **The icon** (`public/icon-pixel.png`, 1024 px, 8 KB) is the existing chef-hat icon reduced to a 64 by 64 grid in the game's own colours (`tools/make-icon.mjs`), and is set as `marketingAssets.icon` in `devvit.json`. The original is 1.1 MB, over the 500 KB limit, so it moved out of `public/` (it was being shipped to every player) to `tools/source/icon-original.png`.

**For the author to look at:** the pixel icon is a mechanical reduction, so a few specks of shading remain on the hat; redrawing it by hand with Codixel is the preview-first step the plan calls for, and `tools/make-icon.mjs` is the placeholder until then. The original icon's origin is listed as "to confirm" in `docs/assets-provenance.md`.

**Needs Reddit to confirm:** that `context.postData` is populated in the inline entry (the code falls back cleanly if not), and the card on a real feed.

**Code:** `src/client/{splash.html,splash.css,splash.ts,splash-text.ts}`, `src/server/core/daily-post.ts`, `devvit.json`, `tools/make-icon.mjs`; tests in `src/test/splash-text.test.ts`.

## 2026-11-19 — The pixel look reaches the interface (first part of the UI kit)

**Why:** plan section 13.5. The 3D scene was pixelated and the cards, buttons and headings around it were soft and rounded, which read as two different games.

**What changed:**
- A `pixel-ui` class on the page (set at startup from the same switch as the scene; `?pixel=0` turns both off, `?ui=0` turns off only the interface so the two can be compared) restyles every card, button and heading from one stylesheet block: square corners, hard 3 px ink edges, hard offset shadows, no blur. The five brand colours are unchanged.
- **Font:** headings and numbers use **Pixelify Sans** (`@fontsource/pixelify-sans`, SIL OFL), body text stays Nunito so it is readable at phone sizes. I tried Silkscreen first (also OFL) and dropped it: its glyphs are too wide for a 360 px header and the cash and reputation row overflowed. Pixelify draws a 5 that reads as an S at small sizes, so the digit 5 alone comes from Fredoka (a one-character `unicode-range` face), which keeps ratings and prices readable.
- Layout fixes found while looking at phone screenshots: the weather and save line no longer sits over an open panel on a phone; the footer buttons no longer wrap ("Kitchen" and "Open restaurant" on one line each, the day number only when there is room).

**Not done yet from 13.5:** 9-slice frames from drawn art, hand-drawn icons, thought-bubble art, award stamps and species portraits. Those need the preview-first step with the author; this is the part that can be judged from a screenshot, so it ships first. `tools/ui-shot.mjs` takes the phone screenshots (planning, menu, ledger, service) used to review it.

**Code:** `src/index.css` (the `pixel-ui` block), `src/scene/pixel/pixel-settings.ts` (`pixelUi`, `applyPixelUi`), `src/main.tsx`, `src/management/ManagementGame.tsx`, `tools/ui-shot.mjs`; test in `pixel-settings.test.ts`.

## 2026-11-19 — The soundtrack is generated, and the rain layer rides the same switch

**Why:** plan section 14 and spike S9. The old soundtrack was a 720 KB MP3 of unknown origin (see `docs/assets-provenance.md`), and a single track cannot follow the weather. A bed made with the Web Audio API has no file, no provenance question, and can react.

**What it is** (`src/audio/score.ts`, `src/audio/mixer.ts`):
- A four-bar loop in F at 76 beats a minute: a pad of warm seventh chords, a slow bass, and a small pluck pattern on top, written as data (`notesAt(step, service)`), so it is tested without any audio. During service a very soft tick runs under it.
- **Rain** is a looped, filtered noise bed. When the weather is rain (from the headline on Reddit) it comes in and the music steps back to 60%, so the weather is heard without a second track.
- **Mute rules** (all through one master gain, so nothing can be left playing): nothing is created or played before the player's first tap or key press; the one existing "Rooftop soundtrack" switch turns both layers off; pausing the service is silent; hiding the tab suspends the audio context and stops scheduling, and showing it again resumes. Notes are scheduled a third of a second ahead from the audio clock, never from timers, and the noise is a fixed pattern rather than `Math.random`, so a room sounds the same each time.
- It replaces the `<audio>` element that played `music.mp3` in the restaurant view. The Test Kitchen's own audio (`src/game/audio.ts`) is unchanged for now, so the MP3s stay in `public/` until the optimization pass decides what to do with them.

**Refused:** a second set of controls (the existing switch is enough), and per-weather tracks (a bed that follows the weather is cheaper and simpler than three loops).

**Needs a phone to confirm:** that the tone is pleasant at phone speaker volume and that audio resumes after the app returns from the background in the Reddit apps. The mute-on-hide logic is tested; the listening is not.

**Code:** `src/audio/`, `src/management/ManagementGame.tsx`; tests in `src/test/audio.test.ts` (19, with a fake audio context).

## 2026-11-19 — The README, asset provenance and Devvit feedback notes

**Why:** the rules require a README in the repository root, and the plan asks for provenance and feedback notes to be kept as they happen, not reconstructed at the end.

**What:** `README.md` is replaced with the Reddit game's README (how to play in five lines, the headline table, what is on Reddit, what moderators do, controls, accessibility, the port statement with a list of what was significantly updated, how it works, how to develop, credits). The old browser README (321 lines) is in git history under the `pre-devvit` tag. `docs/assets-provenance.md` lists every file in `public/assets/` with what is recorded about it and what only the author can confirm. `docs/devvit-feedback.md` has eleven things we hit, each with what happened, what we did and what would help.

**Decisions:**
- The README says "no license has been chosen". Choosing one is the author's decision; the plan notes that a public repository is optional, and this is flagged in the hand-over so it is decided before the repository goes public.
- The 3D props and audio are described as AI-generated by the original project's author, which is what the old README said. Tool and terms are listed as "to confirm", because claiming more than the repository records would be inventing provenance.
- The README only describes what exists. Hosted co-op, the pixel UI kit and the generated audio beds are not mentioned; they are added when they ship.

**Code:** `README.md`, `docs/assets-provenance.md`, `docs/devvit-feedback.md`.

## 2026-11-19 — "Post my kitchen": a user-generated custom post of an open kitchen

**Why:** plan section 8 (kitchen posts) and the user-generated-content Reddit feature. A kitchen post is how an open door travels outside the daily thread.

**What it does:** with the door open, an explicit button in the Neighborhood panel ("Post my kitchen", with the line "This posts as you, in this community") creates a custom post as the player (`runAs: 'USER'`, `userGeneratedContent`, so `SUBMIT_POST` is added to the `asUser` list). The post's data holds only `{kind: 'kitchen', door, title, date}`. Anyone who opens that post sees a card with the kitchen, its host and a single "Stop by and order the …" button, which is the same visit as everywhere else. If the door has since been closed, the card is simply absent and the post is an ordinary daily view.

**Rules:** one post a day per player, claimed before the Reddit call so two taps make one post, released if Reddit fails; refused when the door is not open; a post can only point at a player's door id, never at a sample or a path. `GET /api/today` reads the post's data (one extra call, never fatal) to know which kitchen to offer.

**Until approval:** posts made as the user run as the app account for everyone except the app's owner, as with comments. The demo uses the owner's account; the README will say so.

**Refused:** posting automatically when the door opens, and putting the host's username in the post data (the post text names the host once, as allowed by the same safe-name rule as visitors).

**Code:** `src/server/core/kitchen-post.ts`, `src/server/reddit.ts` (`kitchenPostApi`), `src/management/{KitchenPostCard,Neighborhood}.tsx`, `devvit.json`; tests in `kitchen-post.test.ts` and `neighborhood-panel.browser.test.tsx`.

## 2026-11-19 — Open doors, sample kitchens and the bulletin

**Why:** plan section 8. The neighborhood is where this stops being a solo tycoon: a kitchen you leave open is a place someone else can walk into, and a note on your bulletin is a reason to come back tomorrow. Every part of it has a designed empty state, because on day one nobody else is here.

**What it is, and what it changed from the plan:**
- **Leave the door open** (ledger, Neighborhood, its own switch, off by default; also off when a moderator turns the `openDoors` setting off). Needs a closed night today. The server stores the kitchen as it stands (closed-doors state, 7 days) and lists it for neighbors.
- **Visit** is one service played in that kitchen with the visitor as a guest, ordering their own dearest dish. The plan had the visitor playing the pass with their own action log. I built it as a server replay with the visitor as a guest instead: it is the same machinery as presence diners, it is exactly as verifiable as a lock, it needs no second "visiting" mode in the client engine (which would have displaced the player's own restaurant on screen), and a visit takes one tap. The visitor sees how it went in plain words; the host gets a note.
- **Rules that keep it fair and quiet:** one visit to a given kitchen per day, three a day in all; a visit never touches the host's saved restaurant, cash, stars or streak (it runs on a copy); the visitor's name must be a safe Reddit name; a damaged or missing door is simply skipped.
- **Sample kitchens:** four ship in the code (Basil's Garden, Smoke and Fire, The Noodle Cart, The Quiet Corner), built from the same planning actions a player takes, checked to be openable in tests, always labelled "Sample kitchen", never presented as players. A visit to a sample leaves no note.
- **The bulletin:** each real visit adds a canned line to the host's bulletin (visitor name, how the visit went, the kitchen card's weakest point in words). The last 20 are kept for 30 days, the last 10 are shown. Nothing a player types ever reaches it.
- **Neighbors on the result card:** nights with presence diners now say how each neighbor's visit went ("bob was served in 12s and left a $3 tip"), from a per-night record the engine keeps (`night.visitors`), so the host and the visitor read the same facts.

**Devvit:** Redis only (`door:{uid}`, `doors`, `bulletin:{uid}`, `visited:{date}`), the `openDoors` subreddit setting. Nothing new to approve. The realtime "a neighbor is visiting" toast is still to do with the hosted co-op step.

**Also fixed:** the fake Redis used in tests now honours negative rank ranges (`zRange(key, 0, -21)`) the way Redis does. The old fake treated any negative end as "to the end", which hid a trimming bug until the bulletin test caught it.

**Code:** `src/server/core/{doors,samples}.ts`, `src/server/routes/api.ts`, `src/client/session.ts`, `src/management/{Neighborhood,Panels,RedditLayer,social,engine,types}.tsx/ts`; tests in `doors.test.ts`, `session-neighborhood.test.ts`, `neighborhood-panel.browser.test.tsx`, additions to `presence.test.ts` and `reddit-layer.browser.test.tsx`.

## 2026-11-19 — Neighbors from the thread come over (presence diners)

**Why:** plan section 8. A person with the post open is the best source of a "crowd" this game can have, and it makes opening the doors feel like it happens in a place with other people in it.

**How it works:**
- A tab that is visible sends `POST /api/presence` every 20 seconds with one thing besides who it is: the dish it would order (its own most expensive menu item). The server keeps a sorted set by time (`presence`) and a small hash of names and dishes (`presence:info`), both expiring after two days; a heartbeat counts for 60 seconds.
- When a kitchen **opens**, the server takes the three most recent visitors other than the host and writes them into the opening snapshot (`visitors`). The snapshot is what the server replays at lock, and what the client plays, so the night is identical everywhere and the lock stays verifiable. The park (the saved restaurant) never holds visitors, and the engine clears them at closing.
- In the room, visitors take the 2nd, 6th and 10th arrival (the regulars keep the 3rd, 7th, 11th and 15th). They order their dish at the menu price, never turn away at the door, pay and tip like anyone, and their bubble reads "name, from the thread". If their dish is not on the menu they look in and move on: the event line says so, and nobody is counted as missed because of them. The slots use no random draw, so a night with no visitors is exactly as before.

**Privacy and safety:** only the Reddit display name Reddit gave the visitor (letters, numbers, `_` and `-`, up to 20) and a dish id are stored or shown. A name that fails that check just means that person is not offered as a visitor. The snapshot schema refuses anything else, so a forged name cannot reach the room. Names never appear in the journey events or the night report.

**Refused:** letting a client name its own visitors (they come only from the server's registry), and showing a player's visit to the host in realtime for now (a "neighbor visits" toast waits for the realtime step).

**Also in this change:** the long-standing lint errors in `city-motion.ts` (false positives from a chained `(d -= w) < arc` test) are silenced with a reason, so `npm run lint` is clean for the first time.

**Code:** `src/server/core/presence.ts`, `src/client/presence.ts`, `game.ts` (open), `types.ts` (`visitors`, `VISITOR_NAME`), `engine.ts` (`arriveVisitor`), `satisfaction.ts`; tests in `src/test/presence.test.ts`. Golden hashes refreshed for the new field.

## 2026-11-19 — The street: neighborhood name, nightly report comment, highlighted post

**Why:** plan section 8 ("the thread is the street"). Players who play after the first hour of a day should still find something new in the post, and a moderator should be able to make the neighborhood theirs.

**Devvit pieces turned on:**
- **Subreddit settings** (`devvit.json` `settings.subreddit`): `neighborhood` (text, checked by `/internal/settings/validate-neighborhood` against the same letters, numbers, spaces and apostrophes rule as a restaurant name, 24 characters) and `openDoors` (a switch, on by default, read later by the open-doors feature). The checked name arrives in `GET /api/today` and is shown on the daily bar in front of the date. Nothing else reads free text from settings.
- **Scheduler** `night-report` at 00:20: the app comments on the previous day's post (as the app account, `runAs: 'APP'`). The first request of a new day posts it too if the job has not (the cron's timezone is undocumented, same reasoning as the daily roll). A claim in Redis (`report:{date}`, expiring after 45 days) makes the two paths safe to race, and a failed comment releases the claim.
- **Community highlight:** the daily post is highlighted when it is created (`post.highlight()`, best effort: a refusal never blocks the post), and a moderator menu item "Highlight today's post" does it by hand. The app needs moderator rights on the subreddit for this; it is on the list for the demo subreddit.

**What the report says** (`src/server/core/neighborhood.ts`): the number of kitchens that closed the night and the guests they served, how many were perfect nights and warm rooms, the most common award, and the best night by restaurant name and rating, then tomorrow's headline. All of it is counted from stored receipts. It names restaurants (an allowlisted string), never players, and a day with no kitchens says so plainly.

**Refused:** a moderator-written event override (a free choice of headline) for now. Headlines are a weekday rotation the bots are calibrated against; an arbitrary pick on a weekday could hand out an uncalibrated night.

**Needs Reddit to confirm:** that the validation endpoint's response shape (`{ success, error }`) is accepted by the settings form, and that `highlight()` works for the app account on the demo subreddit.

**Code:** `src/server/core/neighborhood.ts`, `src/server/routes/{settings,scheduler,menu,api}.ts`, `daily-post.ts`, `reddit.ts`, `devvit.json`; tests in `src/test/neighborhood.test.ts` and one added to `reddit-layer.browser.test.tsx`.

## 2026-11-19 — The Test Kitchen is mounted: three shifts, solo and couch co-op, touch controls, saved on Reddit

**Why:** plan section 7.2. The hands-on kitchen (`KitchenEngine`, its scenes and screens) had been built and never mounted. It is now reachable from the restaurant any time the doors are closed (a "Test Kitchen" button beside "Open restaurant"), and everything that was in the arcade ships: the three shifts, solo and two-chef play, the practice tutorial, the scorecard and the chef wardrobe.

**How it fits:**
- `src/arcade/TestKitchen.tsx` assembles the existing screens (home, briefing, HUD, results, toolbar) around `KitchenScene`. It replaces the rooftop view while open, so only one WebGL context is alive on a phone. It is a separate chunk (about 115 KB), loaded only when the button is pressed.
- **Touch controls** (`src/arcade/TouchControls.tsx`): a stick and Work, Pick and Dash buttons, all at least 44 px, shown for solo play on touch screens. They write into the same `KitchenInput.touch` the keyboard path already reads, so there is one input path, not two. Two-chef play needs two keyboards and has no touch layer.
- **Persistence moved off `localStorage`** (plan change E8, arcade half). `src/game/storage.ts` now has a driver; the browser build keeps `localStorage`, and on Reddit `src/client/arcade-sync.ts` swaps in a driver that loads the player's save at boot and sends changes in small debounced posts (`GET` and `POST /api/arcade`). The server (`src/server/core/arcade.ts`, Redis key `arcade:{uid}`, one year expiry) validates every post: whole scores from 0 to 6000, six palette colours, and a best score can never go down (concurrent saves are merged under WATCH).
- **Bounded trust:** the arcade cannot be replayed on the server, so its numbers never touch the leaderboard, the daily stars, or the restaurant's money. They only keep the player's own bests and outfits.

**Devvit:** Redis only (a new key and two routes). No new permission.

**Not yet done from section 7.2:** the old share button still builds an image card; it is replaced by the Reddit comment flow later. The daily shift, the research bonus from stars and online co-op come with the later phases. The pass in ticket mode (7.1) is the next step.

**Code:** `src/arcade/`, `src/game/storage.ts`, `src/game/arcade-save.ts`, `src/client/arcade-sync.ts`, `src/server/core/arcade.ts`, `src/server/routes/api.ts`, `src/pages/Index.tsx`, `src/management/ManagementGame.tsx`. Tests: `arcade-server.test.ts`, `arcade-sync.test.ts`, `test-kitchen.browser.test.tsx` (the 3D scene is a stand-in so the controls are tested without WebGL setup per test) and `test-kitchen-scene.browser.test.tsx` (one test with the real scene, where a touch input moves the real chef).

## 2026-11-19 — Tycoon depth wrap-up: reputation on the sign, and what was left out of P6

**Added:** the sign over the terrace now shows the reputation as five stars in place of the tagline (`signStars` in `RestaurantScene.tsx`, drawn on the sign's canvas texture, redrawn when the rounded reputation changes).

**Left out of P6, on purpose:**
- **A chef-only starter park with the owner delivering plates (E3).** The calibration of every bot and the headline goals was measured with the starter server. Removing the server would move all of those numbers and invalidate the replay fixtures for a first-minutes change the owner already makes: the pass lets the owner cook, and the shop and the team page already make "hire a server" the first purchase.
- **Bills that travel from the table to the register.** The money already moves at delivery and the cash feedback shows it over the guest. A separate bill object would add a per-guest state and a second payment moment without changing any decision the player makes.
- **Weather weights outside the headline (E6)** are already done: the headline carries them (rain slows walking and raises the comfort weight on tips; the bright-sun nudge toward burgers), so no cosmetic weather clock reaches the simulation.

Menu styles, contracts, regulars, thoughts and research (see the entries above) cover the rest of plan section 6. The kitchen card and company-value best are on the result card from the earlier end-of-night work; the ledger will show the best company value with the P5 UI pass.

## 2026-11-19 — Research: a nightly budget that opens the stock pot, a window bench and staff cloth

**Why:** plan section 6. Cash has few sinks after the first week; research gives a small, steady one that pays back in something visible, and it is the one place the owner trades tonight's profit for tomorrow's menu.

**Rules:**
- With the doors closed the owner sets a budget of $0, $20 or $40 (`research` action). At closing it is taken like wages, only if the register still has that much after wages and rent. Otherwise the night is skipped, not borrowed. The amount becomes research points one for one and is shown on the report (`report.research`, subtracted from profit).
- 100 points opens the **stock pot** in the shop (soup, ramen, dumplings). 220 opens the **window bench** (+10 atmosphere, a new piece drawn from boxes). 360 opens **staff cloth**: hat and apron colours for chefs, from the same six colours as the Test Kitchen wardrobe (`outfit` action). Servers keep their teal.
- The wok and the oven stay on sale from the start. Gating all three appliances would have made the first noodle or bread dish a week away; the pot is the one that matters because it carries five dishes.
- Moving a piece already placed never needs the study, so a state cannot be stranded.

**Server:** `research` and `outfit` are planning actions in the zod log, run through the same engine methods as the client, so a forged log cannot buy a gated piece or dress the staff early (the engine refuses and the lock fails).

**Refused:** research that can run the register negative, random research outcomes, and a tree. One meter, three thresholds.

**Code:** `src/management/types.ts` (`RESEARCH`, `researched`, `RESEARCH_GATE`), `engine.ts` (`setResearch`, `setOutfit`, `place` gate, `finish`), `actions.ts`, `replay.ts`, `Panels.tsx`, `InteriorsPanel.tsx`, `Agents.tsx`, `FurnitureView.tsx`, `src/components/OutfitPicker.tsx` (moved out of the wardrobe so the tycoon does not import the 3D preview); tests in `research.test.ts` and `research.browser.test.tsx`. Golden hashes refreshed again for the new fields.

## 2026-11-19 — Named regulars

**Why:** plan section 6. A restaurant with people who come back has a reason to keep the doors open tomorrow, and the sixth contract (Regulars' table) needs them.

**Rules** (`recruit()`, `arriveRegular()`, `regularVisit()` in `src/management/engine.ts`):
- After the third service, one guest asks to be a regular at each closing, until there are four, at one new regular every two services. Name from a fixed list of twelve; species and usual dish come from the date and the number of regulars, with no random draw.
- Each regular visits once a service, in a fixed arrival slot (the 3rd, 7th, 11th and 15th guest). The slot takes no random draw, so a night without regulars is exactly as it was and the calibrated bots are unaffected. They never turn away at the door over price.
- A visit is **happy** when they got their usual (it must be on the menu), waited no more than 60% of the patience, and were not charged more than 15% over fair. A happy visit adds one to their streak; any other visit sets it to zero. Three in a row completes the contract.
- The ledger lists them with their usual and their streak, and their thought bubble carries their name ("Maple: long wait").

**Refused:** regulars who leave for good, and regulars with their own orders beyond the usual. Both are more moving parts than the contract needs.

**Code:** `src/management/engine.ts`, `types.ts` (`regulars`, `REGULAR_NAMES`), `satisfaction.ts`, `Panels.tsx`; tests in `src/test/regulars.test.ts`. The state shape gained a field, so the golden replay hashes were refreshed (reports unchanged).

## 2026-11-19 — Guest thoughts over the tables

**Why:** plan section 6 ("Guest thoughts") and the phone feedback that it was unclear what was going on. A short phrase over a guest says what they feel, so the player can act on it ("Long wait" says add a chef).

**How:** `guestThought()` in `src/management/satisfaction.ts` is a pure function of the guest's stage, wait, price against the dish's fair price, and the plate quality. Phrases: "Long wait", "Too pricey" (first moments only), "Perfectly cooked", "Great value", "A bit pricey", "Lovely", "Too long a wait" (a guest leaving unhappy). The bubble sits above the existing satisfaction bar and is also spoken in the meter's `aria-valuetext`, so colour is never the only signal.

**Decision:** thoughts are display only. They are computed at draw time from state that is already saved, so there is no new field, no change to the replay hash, and no effect on tips or ratings. A guest who refuses at the door because the menu is too dear never sits down, so that case stays a line in the event feed, not a bubble. "The usual" waits for the regulars system.

**Code:** `src/management/satisfaction.ts`, `GuestSatisfactionBar.tsx`, `RestaurantLabels.tsx`; tests in `thoughts.test.ts` and `thought-bubble.browser.test.tsx`.

## 2026-11-19 — Five contracts on the ledger

**Why:** plan section 6. The four first goals teach the basics; the contracts teach the systems (cash flow, patience, living with a layout, the price roll, the terrace). They are collected the same way as the first four (the `claim` action), so nothing new crosses the server boundary.

**The contracts** (`GOALS` in `src/management/engine.ts`): Pay the roof ($300), Three good nights ($250), Nailed down ($200), Honest prices ($200), A full room ($350). Each reads only saved state, so the server's replay and the client always agree on whether one can be collected.

**Counters:** `state.streaks` holds three small counters the engine updates in `finish()` and `sell()`: services since furniture was sold, services in a row at honest prices (every dish within $4 of fair, and a profit), and whether the recovery loan was ever cleared. Saves without them load with zeros.

**Changed from the plan:** "Nailed down" was written as "for one service, selling furniture is refused". A rule that blocks a button teaches nothing, and the planning screen is where selling happens. It is now three services in a row without selling, which asks for the same thing (live with the layout you built) and can be earned, not forced. "Honest prices" is three profitable services at honest prices, because the starter menu is already at fair and a one-night check would be free. "Regulars' table" waits for the regular system.

**Code:** `src/management/engine.ts`, `types.ts` (`streaks`, `HONEST_BAND`); tests in `src/test/contracts.test.ts`.

## 2026-11-19 — Dishes are data: twelve dishes, five appliances, three menu styles

**Why:** the plan's change E4 and the menu-styles item. `'salad' | 'burger'` was hard-coded in the schemas, the arrival roll, the challenges and the panels, so a new dish meant editing a dozen files. Now `DISHES` in `src/management/types.ts` is the single table, and everything else reads it.

**What changed:**
- **Twelve dishes in three styles** (Garden, Grill, Noodle), four each, with a cost, a fair price, a cook time, an appliance, a challenge name and a look. The first two (garden salad, sunset burger) are unchanged, so every calibrated bot night is identical.
- **Three new appliances** (stock pot, wok range, brick oven), drawn from the same boxes and cylinders as the rest of the room. No new model files, no new asset source.
- **Appliances unlock dishes.** The menu panel groups dishes by style; a dish whose appliance is not on the floor shows what it needs and what that costs. Opening the doors with such a dish switched on is refused with the appliance named.
- **Price cap raised from $60 to $80**, because a greedy steak menu asks about $78. The cap lives in one constant (`PRICE_MAX`) used by the schemas, the action log and the engine.
- **Old saves still load.** The menu schema fills in any dish a save does not mention as off at its fair price, so no migration step is needed and the schema version stays 1. The golden hashes changed because the state now carries twelve menu entries; the reports did not (the bot calibration tests pass unchanged).
- Daily challenges can now name any dish ("Sell 4 bowls of ramen"). The roll only includes a new dish when it is on the menu, so a salad-and-burger menu draws the same goals as before.

**Refused:** choosing a style at the very start with a different starter kitchen. It would invalidate the calibrated bots and the replay fixtures for a day-one decision the shop already makes (buy the pot, get the soup). The three styles are earned by building toward them instead. Plan section 6 still lists the research meter, which comes next.

**Code:** `src/management/types.ts`, `daily-challenges.ts`, `Panels.tsx`, `InteriorsPanel.tsx`, `FurnitureView.tsx`, `social.ts`; tests in `src/test/dishes.test.ts` and `menu-panel.browser.test.tsx`.

## 2026-11-18 — End of night: awards, kitchen card, company value, and explicit Reddit actions

**Why:** the plan asks for a result worth sharing and for Reddit features used honestly. Nothing here gates play, and nothing posts without a tap and a preview.

**Decisions:**
- **Night stats** (`refused`, `walkouts`, `waitSeconds`, `dirtyAtClose`) are counted by the engine and come back from the server's replay in `LockResponse.night`. The client never reports them.
- **Kitchen card** (Welcome, Speed, Value, 0–100) and **one award banner** per night (`src/management/awards.ts`, priority: untidy, quiet, prices, food, warm, confusing, steady). **Company value** and a best-ever are kept in state (`best`).
- **Result comment** (`src/management/social.ts`, `src/server/core/social.ts`): a canned receipt line, plus an optional note of up to 80 characters with no links or mentions. With no note it replies to the sticky results comment; with a note it is a top-level comment. One per day, claimed with `hSetNX` before the Reddit call and released if Reddit fails. The client shows the exact text first ("This posts as you").
- **Flair** by streak tier (1/3/7/14/30 days) and **Follow** are separate buttons, never combined with the comment. Flair is a reward for a streak, never for a comment or a vote.
- **Delete triggers** `onCommentDelete` and `onPostDelete` forget stored ids; both are idempotent.

**Devvit:** `reddit.asUser` is `SUBMIT_COMMENT` and `SUBSCRIBE_TO_SUBREDDIT`. Before app approval, comments run as the app account except for the app owner.

**Refused:** auto-posting, one button for all three actions, flair for upvotes, and notes with links.

**Unverified on Reddit:** the flair permission for the app account, and commenting as the user. Both fail visibly with a message instead of pretending to work.

**Code:** `src/management/awards.ts`, `social.ts`, `RedditLayer.tsx`, `src/server/core/social.ts`, `src/server/reddit.ts`, `src/server/routes/api.ts`, `triggers.ts`.

## 2026-11-18 — The owner at the pass (start of P7): the player's job during service

**Why:** phone feedback said it was unclear what the player does, and it was right: every decision happened before opening and the service ran by itself. The plan's answer is the pass, so it is built now, in its verifiable form first; the full `KitchenEngine` station replaces the timing bar later.

**What the player can do while the doors are open** (`src/management/Pass.tsx`, engine methods `claimTicket`, `plate`, `abandonCook`, `rush`, `comp`):
- **Cook a waiting ticket** yourself when the chefs are busy. One dish at a time, at a free station of the right kind, ingredients paid on claim. A bar fills as the dish cooks, with zones: raw, a little early, **perfect**, a little over, burnt. **Plate it** in the green zone for a perfect plate (tips 15% more); too early or too late loses the dish and the ingredients and the ticket goes back to the line. A dish left for twice its time burns by itself.
- **Rush** a ticket to the front of the line; **Comp** a table that is about to walk out (free meal, patience resets, two a night).
- The game slows to 1× while you cook, so the bar is the same speed for everyone. The daily challenges are thin pips on the panel instead of a panel that covered the floor.

**How it stays verifiable:** these are service actions stamped with the tick they happen on (`claimTicket`, `cook`, `abandon`, `priority`, `comp`). **No quality is ever sent:** the engine works plating quality out from how long the dish cooked, in simulated seconds, so there is nothing to forge. The replay applies each action on its exact tick; one the engine refuses does nothing and is counted. A log must be in order, at most 80 actions, and may not contain planning actions at lock (or service actions in open or save).
- **Tested:** the scripted helping owner (`helperPolicy` in `bots.ts`) plays live on every judging day, in two kitchens, and the server-style replay lands on the identical state with zero rejected actions. The helper serves more guests than the team alone. The server accepts the log at lock, ignores refused or forged actions without changing the night, and enforces the limits. The client session collects the pass log separately from planning changes and sends it with the lock. 11 + 21 + 10 new tests (engine, replay, server and session, and the panel in a real browser at 360 px).
- **Schema:** guests gained `owner`, `cook`, `quality`, `priority`; the state gained `comps`; guest price may now be 0 (a comp). Golden hashes were refreshed; they still match in Chromium, Firefox and WebKit.

**Also fixed:** the camera buttons were hidden under the daily bar on phones; on Reddit they now sit at the right edge in the middle of the screen.

**Not changed on purpose:** the starter park still has a server. Removing it (so the first hire is the server) would invalidate the calibrated bots, since a bot cannot work the pass; that change belongs with the research and contract work and a re-calibration.

Tests: 654 unit, 165 browser, cross-engine all passing.

Devvit or third party: none.
Code or plan: `src/management/{engine,actions,replay,Pass,bots}`, plan section 7.1.

## 2026-11-18 — Phone feedback: pixel size, overlap, weather, guidance

The first phone screenshot of the pixel build (a 360 CSS px wide phone at 2× density) showed four problems.

- **Too pixelated to read.** I had fixed the pixel size at 3 CSS pixels: on a 360 px phone that is 120 pixels across the whole scene, so animals were two or three pixels tall. The size is now chosen from the screen width (`autoPixelSize`: about 360 scene pixels across, so 1 on a phone, 2 on a tablet, 3 on a desktop window), the canvas renders at 1× and the browser scales it with `image-rendering: pixelated`, so every block is the same size on any phone density. The palettes went from 16 to **24 colours per weather** (mean error 7.7 sunset, 9.3 rain, 7.3 sun) to bring back the terrace floor's tile banding, red awnings and yellow windows. Checked on captures at phone size and density, in all three weathers, and at desktop size. **If you still dislike the look, `?pixel=0` is the original renderer and the pass is one component to remove.**
- **The daily bar overlapped the header stats** on a narrow phone: it was positioned by a guessed offset. It now sits in the header's own flow (a test checks it never covers the stats at 360 px).
- **The scene showed bright sun under a "Rain on the roof" headline.** On Reddit the scene's weather now comes from the headline (rain on Wednesday), and the manual weather picker is replaced by a one-line explanation.
- **"What do I do?"** The bar now shows tonight's star goal and a next-step line that changes with the state of the game: before opening ("Set up first: build, hire, set prices, then tap Open"), during service ("Your team is cooking, serving and cleaning. Watch the floor") and after a result ("only your best night of the day counts"). This is honest about the real gap: today every decision happens before opening and the service runs by itself, because the hands-on pass from the plan is not built yet. It is the next piece (service actions the owner can take at the pass).

Tests: 616 unit and 155 browser pass.

Code or plan: `src/scene/pixel/*`, `src/management/RedditLayer.tsx`, plan sections 7, 9 and 13.

## 2026-11-18 — The pixel look on the real scene (P5, part 1: palettes and the render pass)

The existing 3D scene now goes through a pixel pass: it renders at 1/3 size into an offscreen target, a shader tone-maps it (the same ACES operator and exposure as the on-screen path, because three.js applies neither tone mapping nor the sRGB curve to an offscreen target) and snaps it to a 16-colour palette with one lookup-table fetch, and the result is drawn back at full size with nearest-neighbour sampling. The animals, furniture, city, camera and simulation are untouched. `?pixel=0` turns it off and `?k=4` changes the pixel size.

**Palette decision, from the preview sheets (Codixel preview-first):** the first palette was authored from brand colour ramps with `P.hueRamp`. On the real scene it was wrong: mean colour error 24–32 against 8–9 for a palette taken from the scene, the grey road turned teal, and roofs speckled. The brand ramps had no neutral grey. Shared palettes across weathers lost the weather (the rain scene went muddy beige); pinning the five brand colours cost fidelity and added noise. **Chosen: one 16-colour palette per weather (sunset, sun, rain), clustered from captures of the real scene, with 2 slots reserved for leaf green** (clustering alone dropped the saturated greens and the trees went grey), **no dither**, 3× pixels. The brand ramps are kept for the UI kit, whose sprites are flat shapes. Mean error 9.0 sunset, 13.0 rain, 9.3 sun.

- **This choice is provisional until you approve it** on the sheets in `tools/pixel/out/` (`preview-final-*.png` and `preview-palette3-*.png`, not committed). Light dither and full dither were compared; flat is crisper and cheaper, and the dither strength is a shader uniform if you want it back.
- **Files shipped:** `public/pixel/palettes.json` and three 1024×32 lookup tables (about 4 KB each). They map every 5-bit colour to its nearest palette colour (Codixel's channel-weighted distance), so a snapped frame can contain nothing else.
- **Weather blends:** the pass blends the three palettes with the scene's existing sun and rain blend values, so a weather change fades instead of popping.
- **Safe fallback:** if the tables fail to load the pass never mounts and the game renders plain 3D.
- **Antialiasing is off** while the pass is on (it only costs GPU and fights the pixel edges).
- **Tile grout is dropped** in pixel mode: a gap thinner than one scene pixel only aliased into scattered specks on the terrace floor.

**Bugs found on the way:** three.js already declares the sRGB functions in every `ShaderMaterial`, so including their chunk again failed to compile and the canvas went black (found from the browser console); `TextureLoader` flips images vertically by default, which would have read the wrong lookup row; Codixel's `core/pixel.js` is CommonJS and the repo is `"type": "module"`, so `require()` loses its export (the tools load it explicitly).

**Tools** (`tools/pixel/`, authoring time only, never shipped): `capture.mjs` (stills of the real scene, UI hidden, three weathers, phone and desktop; `--pixel` captures what the game shows), `palette.mjs`, `make-palettes.mjs`, `make-lut.mjs`, and the preview scripts.

**Tests:** palettes and tables (exactly 16 distinct colours each, only palette colours in the tables, every sampled colour maps to its nearest palette colour), and the pass on a real GPU frame (only palette colours, whole 3-pixel blocks along a row, shapes keep their hues, the rain and sun palettes appear when the weather changes, plain fallback when the tables cannot load). 614 unit and 150 browser tests pass.

Not done in P5 yet: the Android 2D-canvas copy (spike S2 showed no black canvas on the first phone, so it stays a flagged fallback), the pixel UI kit and Silkscreen, the thought bubbles, the splash still, and the quality tiers.

Devvit or third party: Codixel (authoring only), three.js `FullScreenQuad` addon.
Code or plan: `src/scene/pixel/*`, `public/pixel/*`, `tools/pixel/*`, plan section 13.

## 2026-11-18 — First phone test, journeys and the collapsed dock (P4)

**Spike S1 and S2, first result (Android Reddit app, a real phone):** the 3D scene draws, there is no black canvas, and the load takes about 2–4 s. The first screenshot showed the old playtest build (`v0.0.1.23`): `devvit upload` creates a version but does not install it, and the subreddit kept the old one. `devvit install flip_and_fry_dev flip-and-fry@latest` installs the new version. Version 0.0.3 is installed; every upload from here needs that install step.

**Journeys (Devvit's analytics).** `src/client/journeys.ts` is the small interface the session talks to; `src/client/journeys.reddit.ts` is the only file that imports the browser-only package. Events follow the plan: app-ready after the scene has had two frames, Start on the Open tap, interactions after the engine accepts a change (purchase, move, price, hire, train, dismiss, sell, expand, loan, claim; renaming and music are not worth an event), progress 0.3 / 0.6 / 0.9 once each and in order, and the **official end written by the server** from the replayed receipt (win means at least one star, score is the packed stars and rating). The client sends the journey id as `x-devvit-journey-id` on the lock request and clears it afterwards. Nothing carries a username or free text.

- **Devvit's telemetry router is Express-only,** and this app is Hono. The five endpoints the client calls (`/api/telemetry/journey/start|progress|interaction|end|app-ready`) are served from Hono with the same shapes, backed by the server telemetry client. Request bodies are validated with zod and tested.
- `permissions.journeys` is on. Journey maps need Reddit's review, so events are probably dropped in playtest; the game never depends on them (tested with and without a journey).
- **Cost:** importing the server telemetry module pulls Express into the server bundle (1.6 MB to 2.2 MB). Listed for the optimization phase.

**Collapsed dock.** While the doors are open on Reddit the four management tabs fold away and only the pause and speed controls and the status line remain; they return when the service closes. The plain browser game is unchanged. "Saved on this device" now says "Saved on Reddit" there.

Tests: 610 unit and 140 browser, all passing (9 new journeys tests, 2 new dock tests).

Devvit or third party: `@devvit/analytics` (client and server), `permissions.journeys`.
Code or plan: `src/client/journeys*.ts`, `src/server/routes/telemetry.ts`, `src/server/core/telemetry.ts`, plan section 12 (Journeys).

## 2026-11-18 — The daily post is created lazily and safely

`src/server/core/daily-post.ts` creates one custom post per UTC day, with the headline in `postData` (so the splash needs no server call), a Markdown text fallback for old Reddit and search, the headline as flair text, and a stickied "Results for today" comment. It is called from three places: the 00:05 scheduler task, the moderator menu ("Post today's service"), and the **first player request of a new UTC day** (`GET /api/today`), so the game never depends on the cron's undocumented timezone.

- **Exactly one post under a race.** The day is claimed with `hSetNX` on the `posts` hash. A request that loses sees either the finished post or "being created". A claim older than 60 s is a dead request and is taken over; a corrupt stored value reads as a dead claim and heals itself. Twenty simultaneous requests create one post (tested).
- **Failures degrade, not break.** If flair cannot be set (it needs a template and mod rights, spike S5) the post is created without it; a missing sticky never blocks a playable post; if Reddit fails, the claim is released so the next request retries.
- **Reddit is behind a one-file adapter** (`src/server/reddit.ts`), so the rest is tested with a fake.
- The install trigger now rolls today's post instead of creating a generic one, and `devvit.json` has the `roll-day` scheduler task.

Uploaded as app version 0.0.2 earlier in this step (the client shell); this change is committed but not uploaded yet.

Devvit or third party: Reddit API as the app (submit post, comment, distinguish), scheduler (one recurring task of the ten allowed).
Code or plan: `src/server/core/daily-post.ts`, `src/server/reddit.ts`, `src/server/routes/*`, plan section 15 (the daily post).

## 2026-11-18 — Client shell: the existing game on top of the server (start of P4)

`src/client/game.tsx` now loads today's data first (a plain loading and retry screen), then mounts the existing game. `src/client/session.ts` connects the engine to `/api`: it queues the engine's planning actions and saves them in batches with the park revision, opens and closes services through the server, plays the engine's live run as a **preview**, and adopts the server's park whenever the preview disagrees with the replay or another tab won a race. The engine gained `onAction` (reports each accepted planning change), `adopt` (take the server's state), `detach` (stop `localStorage`) and a `remote` hook; `closeEarly` and `reset` are refused in remote mode because the server would not know about them.

- **The property that makes this safe, tested:** the actions a live engine emits reproduce exactly the same state, including the ids of purchased furniture, when the server applies them (`engine-actions.test.ts`).
- **End to end, in Node:** `session.test.ts` runs the real session against the real server rules behind a fake network: batching, a stale tab, a failed open that keeps the player's changes, reloading mid-service (the same night replays bit for bit), and a lock conflict.
- **Two real bugs those tests caught:** the session armed its finish watcher before the doors were open, so adopting the closed snapshot made it lock a service the moment it opened; and after a lost lock race the stale open entry stayed on the server, so a reload re-entered a service that could never close (the server now drops an abandoned service).
- **UI:** a daily bar (date, headline, streak, kitchens closed tonight) and one result card (stars, the goal, two of three challenges, the numbers, official or practice, streak, tomorrow). The header says Flip and Fry. Settings text no longer claims the restaurant is saved in the browser, and "start a new restaurant" and "stop new arrivals" are hidden on Reddit.
- **The restaurant name is now limited to letters, numbers, spaces and apostrophes** (28 characters), as the plan says. The old browser test that used an ampersand was updated and now asserts the rejection.
- **Tooling note:** a long-running `devvit playtest` crashed with a file-watch permission error (Windows `EPERM` on `dist/`) when I rebuilt into `dist/` while it ran. Do not run `vite build` while a playtest session is up; use `devvit upload` to push a version.

Tests: 590 unit, 138 browser (6 new for the Reddit layer), all passing. Not done yet in P4: collapsing the dock while the doors are open, journeys, and running this on a phone (spike S1).

Devvit or third party: none new.
Code or plan: `src/client/*`, `src/management/RedditLayer.tsx`, `src/management/engine.ts`, plan sections 9, 11 and 12.

## 2026-11-18 — Server: park, open, lock, streak (gate G4)

`src/server/core/game.ts` holds the rules and `src/server/core/store.ts` the `Store` interface they talk to; `src/server/routes/api.ts` wires them to Hono and to Devvit's real `redis` (the assignment type-checks, so the interface matches the client). Routes: `GET /api/today`, `POST /api/save`, `POST /api/open`, `POST /api/lock`.

- **The server owns the park.** Each player has `park:{uid}` with a revision. Planning actions are applied on the server with the engine's own methods (`applyPlanning`), so a client cannot post its own cash or staff. `open` stores the opening snapshot; `lock` replays it with the server-derived headline and stores the replayed receipt. A client total is never read.
- **One open, one close.** Locking deletes the stored open, so a replay cannot be submitted twice. A service that opened before UTC midnight may close after it and keeps the headline it opened under; anything older than yesterday is refused.
- **Concurrency.** Writes use WATCH/MULTI/EXEC with a revision; a stale tab or a lost race gets a 409 conflict and reloads. ASSUMPTION still to confirm in the playtest: a failed EXEC returns an empty or null result rather than throwing. Both are handled as a conflict.
- **Official result.** The first locked service of a UTC day counts; a later one replaces it only with more stars, or equal stars and higher profit. The streak bit is set only for a server-verified 1★ result, in a per-player-per-year Redis bitfield, and the count is forgiving (it starts from yesterday if today is unplayed) and carries over the new year and a leap day.
- **Limits.** Per-player rate limits (open 30/min, lock 10/min, save 120/min, today 120/min), a 256 KB request body cap, per-key TTLs (park 30 days, runs 30 days, board and community 45 days, streak 400 days), and about 25 Redis commands per open and 40 per lock.
- **Date helpers** `shiftDate`, `dayOfYear` and `daysInYear` (no `Date` object) are in `daily-headline.ts`.

Tests: `src/test/server-game.test.ts` (28 tests) runs against `src/test/fake-store.ts`, an in-memory Redis that honors per-key expiry from an injected clock, has no key scan, orders bitfield bits MSB-first and fails EXEC when a watched key changed. They cover forged logs, wrong identity, stale revisions, races injected between read and commit, the midnight crossing, the streak across years and a 300-day run, TTLs, and command budgets.

Not yet verified on Reddit: the EXEC conflict behavior above, `reddit.getCurrentUsername()` for logged-out viewers, and rate-limit key expiry. They are checked in the first playtest.

Devvit or third party: Redis (already enabled). `hono/body-limit`, `zod` on the server.
Code or plan: `src/server/**`, `src/shared/api.ts`, plan sections 12 and 15 (routes, Redis keys) and 19 (G4).

## 2026-11-18 — The app is `flip-and-fry`; first upload and the playtest subreddit

`too-many-cooks` was already taken on Reddit, so the app is registered as **flip-and-fry** and the game is shown as **Flip and Fry** in the README, HTML titles, splash, menu text and plan. The old name stays only where it is history (this log, the README's note about the arcade's origin, the `pre-devvit` tag and the repository folder). `name` in `devvit.json` and `package.json` was rewritten by the CLI; the plan's slug, subreddit and `devvit.json` example were updated by hand.

First `devvit upload` succeeded. App listing: https://developers.reddit.com/apps/flip-and-fry. The CLI created and installed the app to the playtest subreddit **r/flip_and_fry_dev**. The upload needed the developer agreement (accepted in the browser) and the app registration through `https://developers.reddit.com/new` with `skip_template=true`, which left the repo untouched. `devvit init` was not used because it can write template files.

Devvit or third party: Reddit developer account; no new permission.
Code or plan: `devvit.json`, `package.json`, `README.md`, `src/client/*.html`, plan sections 0, 1, 15 and 17.

## 2026-11-18 — Daily headline, economy calibration and star lines (gate G3)

`createDailyHeadline(date)` and `headlineEffects` live in `src/management/daily-headline.ts` (pure, no `Date`), the engine reads the effects through a memoised getter, and `open(headline)` mixes the headline seed into the engine seed. With no headline every formula is unchanged. `src/management/stars.ts` holds the seven 1★ goals, the 2★ rule (two of three challenges) and the 3★ rule (beat the previous profit, or a stretch figure on a first night). `src/management/bots.ts` has three bots that replay one service from the starter park.

**What the bots showed, and what changed because of it.** The first calibration run (28 dates) showed the starter economy did not discriminate at all:

- The bold-price bot out-earned the fair-price bots on every headline ($360–500 against $210–250) because the one-server floor, not demand, limits throughput, so refused guests cost nothing. Fixed with a steeper walk-away slope (`PRICE_SLOPE`, 0.7 → 1.2).
- A cheaper menu now draws more guests (`discountLift`, up to 15% shorter gaps), and atmosphere shortens the arrival gap (`COMFORT_GAP`, capped at 1.5 s), as the plan intended.
- A second chef changed nothing, because the lone **server** carries every plate and cleans every table. The realistic good first hire is a second server. `cozyBot` is now: second server, one planter, one lantern, fair prices. `bareBot` sells the starter decor. `greedyBot` is +50% on both prices.

Result over the next 21 dates and the judging week: `cozyBot` earns 1★ on at least 18 of 21 dates and on every judging day; `bareBot` clears quiet and payday and mostly misses inspection and critic nights; `greedyBot` beats the fair menu on every payday and loses on at least 80% of other nights. These are tests now (`src/test/bots.test.ts`); a balance change that breaks them must change a headline weight or a star line, not the arrival code.

Corrections to the plan: the bot definitions in section 5 of the plan changed as above; the stretch figures for 3★ are in `stars.ts`. The golden replay hashes were refreshed because state gained a `headline` field and the economy changed.

Devvit or third party: none.
Code or plan: `src/management/daily-headline.ts`, `stars.ts`, `bots.ts`, `src/test/{daily-headline,headline-engine,bots}.test.ts`, plan sections 4–6 and 19 (G3).

## 2026-11-18 — Devvit scaffold: Hono server, splash and game entries

Added `devvit.json`, `src/server` (Hono, `@hono/node-server`, `createServer` and `getServerPort` from `@devvit/web/server`), `src/client/splash.{html,ts,css}` (inline entry) and `src/client/game.{html,tsx}` (expanded entry, which imports the existing `main.tsx`), `src/shared/api.ts`, and `vite.devvit.config.ts`. `npm run build:devvit` produces `dist/client` (`splash.html`, `game.html`) and `dist/server/index.cjs` (1.5 MB, CommonJS, all dependencies bundled).

Corrections to the plan, found by reading the official three.js template and the `@devvit/start` plugin source:

- **Node 24, not 22.** The template's `engines` is `>=24.0.0`, which matches this machine (v24.20).
- **Hono, not Express.** The template and the Devvit server helpers use Hono. The plan's "Express" wording is replaced.
- **The Vite plugin supports `vite build` only** and throws under `vite dev`. The Reddit build therefore has its own config (`vite.devvit.config.ts`), and `vite.config.ts` keeps serving the browser-only dev server.
- **The plugin sets the client root to `src/client`** and copies `public/` into `dist/client`, so existing `/assets/...` URLs still work.
- **Client and server need different TypeScript conditions.** `@devvit/web/client` only resolves under the `browser` condition. `tsconfig.app.json` now has `customConditions: ["browser"]` and excludes `src/server`; `tsconfig.server.json` covers `src/server` and `src/shared`. `npx tsc -p tsconfig.app.json` and `-p tsconfig.server.json` are both clean.
- The plugin forbids importing `src/server` from the client. Shared code lives outside it (`src/shared`, `src/management`).

Not done at the time of this entry (login, the developer agreement and the app registration were all done later; see the entry above): the first `devvit playtest` and spike S1.

Devvit or third party: `@devvit/web`, `@devvit/start`, `@devvit/analytics` (0.15.4), `hono`, `@hono/node-server`, and `devvit` (CLI, dev dependency). Permissions in `devvit.json`: `redis`, `reddit`, and `http` explicitly disabled. No realtime yet.
Code or plan: `devvit.json`, `src/server`, `src/client`, `vite.devvit.config.ts`, plan sections 15 and 17.

## 2026-11-18 — Baseline recorded and the deterministic core started (gate G0, part of G2)

Baseline on the untouched game, tagged `pre-devvit`: lint reports 2 errors (`no-dupe-else-if` in `src/management/city-motion.ts`, not ours) and 10 warnings. Unit tests: 502 passed. Browser tests: 132 passed in 20 files. Playwright needed `npx playwright install chromium` for the installed 1.60 build.

Built:

- `autoRoll` on the engine and a public `tick()`. With `autoRoll` off, `finish()` stops at the receipt with the doors closed. Default stays on, so the continuous-days tests are unchanged.
- `walk()` uses `Math.sqrt` instead of `Math.hypot`.
- `src/management/replay.ts`: a zod action log, `runService(opening state, actions)` and a key-order-independent state hash.
- Tests: determinism over 40 seeds, live/replay parity, forged opening states, action validation, `autoRoll`, and a source guard for clocks, random sources and `Math.hypot` in the sim files.
- **Cross-engine golden test:** 96 replay fixtures hash identically in Chromium (V8), Firefox (SpiderMonkey) and WebKit (JavaScriptCore). Run with `npm run test:engines`. This was the main risk for the server lock and for lockstep co-op, and it holds.
- `vitest` `testTimeout` raised to 30 s. The 8-hour replay test needs 4–5 s alone (5.07 s on the untouched engine) and tripped the 5 s default in parallel runs.

Deviations from the plan, and why:

- The `restaurant` singleton stays in `engine.ts`. It is harmless without `window`, and moving it would touch about 25 files and every browser test. `runService` builds its own engine, so the server never uses the singleton.
- The `route()` layout-key cost (`JSON.stringify` per call) moves to the optimization phase, where it is listed already.

Devvit or third party: none.
Code or plan: `src/management/replay.ts`, `src/test/replay*.ts`, plan sections 2, 4 (E1, E2) and 19 (G0, G2).

## 2026-11-18 — Plan rewritten from the Devpost rules and the Devvit docs

`docs/hackathon-plan.md` is replaced. It uses the saved Devpost pages (Overview, Resources, Rules) and the official docs in `reddit/devvit-docs`.

Facts that changed the plan:

- **The demo subreddit must be public with under 200 members** (or install `dr-admin-approve`). The earlier plan said private.
- **README.md in the repo root is required.** The earlier plan said it was optional.
- **The optional demo video is under 1 minute.** A port must explain how it was significantly updated; `git tag pre-devvit` marks the baseline.
- **Four equal criteria:** Delightful UX (first in the tie-break), Polish, Reddity, Daily Content. The Overview warns against AI slop, on-the-nose Reddit theming and unstyled generic components, and asks for one result card, not several end screens.
- **Snoovatars and streaks are named bonuses.** Snoovatars sit behind spike S3 with a pixel-face fallback.
- **`permissions.http.enable` defaults to true,** so it is set to false explicitly.
- **The day locks by itself.** A Lock button added an end-screen decision the Overview asks us to avoid.
- **`KitchenEngine` ships whole:** the pass in ticket mode, plus the Test Kitchen (three shifts, solo and two-chef, tutorial, wardrobe) with progress in Redis.
- **Added:** a nightly report comment, a highlighted daily post, subreddit settings for the neighborhood name, text fallback, `showForm` for the note, an optional "Post my kitchen" action, a Feedback and Devvit Helper track, test gates G0–G13 and an optimization phase that starts only after the full game passes G11.

Why: each is either a hard requirement on Devpost, a documented platform limit, or a named judging preference. Nothing from the earlier list was dropped; the tests and the optimization plan are new.

Devvit or third party: Silkscreen and a pixel body font (OFL, bundled); `gltf-transform` with meshopt (authoring time); no new Devvit permission beyond the plan's list.
Code or plan: `docs/hackathon-plan.md`, `docs/plan-review.md`.

## 2026-11-18 — Plan reviewed against the code; amendments proposed

`docs/plan-review.md` compares the plan with the engine. Proposed, not yet applied to the plan:

- Park becomes server-authoritative (the server applies planning actions through the engine's own methods), so a client cannot post its own cash.
- Park and profile live under `park:{uid}` and `profile:{uid}`, because Redis TTL is per key and not per hash field.
- `Math.hypot` in `walk()` becomes `Math.sqrt` so the replay matches across JavaScript engines. The server's receipt is the official one.
- The pass becomes a tap-and-hold micro-action in the tycoon scene, not an embedded `KitchenEngine`, because the arcade cannot be replayed on the server and is too large to embed per ticket.
- Nothing is cut. Co-op, open-door visits, presence diners, the pass, research and regulars all run on one deterministic engine plus a tick-stamped action log: the server replays it for the lock, visits and bots, and clients run it in lockstep for co-op, so only actions cross the realtime channel (100 messages/s cap, server-send only).
- Visitors are inputs to the opening snapshot, so presence diners stay replay-verifiable.
- Added: a static inline splash with `postData` and an expanded `game` entrypoint, a phone spike first, sample kitchens for the empty-subreddit case, a lazy daily-post roll (the cron timezone is undocumented), a streak bitfield, and bot calibration for 9–16 Dec.
- Push notifications are a gated beta: apply, but build nothing that depends on it.

Why: each item either breaks against the current code or needs a different mechanism on Devvit. Platform limits were checked against the official docs in the `reddit/devvit-docs` GitHub repo. Devpost and `developers.reddit.com` could not be fetched, so Devpost facts come from search excerpts and the Android WebGL claim is still unverified; the review lists them.

Devvit or third party: none turned on or off by this entry.
Code or plan: `docs/plan-review.md`, `src/management/engine.ts`.

## 2026-11-18 — The build log is a standing rule for Cursor and Claude

Cursor reads `.cursor/rules/build-log.mdc`. Claude reads `.claude/rules/build-log.md`. The text matches. Neither file is a substitute for this log.

## 2026-11-18 — What we will not do, and the versions we will

Reviewed every item that had been listed as out of scope.

- **`devvit publish` stays unused until after the hackathon.** The event asked for a private upload and a playtest post, not App Review. Redis, realtime, the scheduler, triggers, and posting as the app do not need review. Journeys may drop events until Reddit allowlists the map, so streaks are stored from the server replay. Commenting as the player runs as the app account for everyone except the owner until review. The demo uses the owner account. Payments and external image fetches need review, and we are not using them. If something later works only after publish, the workaround goes in this log the same day.
- **Devvit Payments stay off.** A real charge needs review and the Earn policy, and a paid night would gate the game. In-game dollars are the economy.
- **One open service can finish while you are away.** The engine already replays real steps in `resume()`. On Reddit that replay stops at the end of the service that was open. It does not start a new day or play a headline you never opened. Idle profit across many days was refused because it spends the daily headline without the player.
- **A scripted guest list, a 75-second mode, and a replacement for `RestaurantScene` stay out.** They undo the tycoon: full services, seeded-but-unscripted guests, and the 3D room. This is the agreed game, not a platform limit.
- **Animal rigs stay.** Codixel supplies the palette, the blit, and the flat UI. The rigs are not replaced by sprites.
- **One shared service is in. One world for the whole subreddit is out.** The host runs the engine and broadcasts a small snapshot on the Devvit realtime channel. Joiners send cook results, priority, and comp. Devvit cannot hold every restaurant on one clock. A request dies at 30 seconds.
- **Votes, karma, and a required comment stay out of the sim.** The Devvit Rules forbid vote manipulation and forbid gating play on a comment or a subscribe.
- **The review can carry an 80-character note.** It is previewed, posted as the player, not stored in Redis, and not turned into guest speech. Longer text belongs in Reddit’s own comment box.
- **A second room stays on the same books.** The east terrace already expands the floor without deleting it. A new park that wipes the first one is not how contracts advance. Reset remains an explicit confirm.

## 2026-11-18 — Reddit features that change the night

Presence, visits, and a hosted co-op service are gameplay, not share buttons.

- Realtime is enabled so people who have today’s post open can appear as up to three diners, and so a host can run one shared service. Usernames ride on the channel message and are not kept as profiles.
- An open-door snapshot in Redis lets another player run one service in your layout. They cannot remodel it or take the cash. You get a canned thought and a tip.
- Post flair is today’s headline. The subreddit setting for the neighborhood name is painted on the sign. Both use the Reddit API as the app.
- Upvotes are not an input. A busy comment thread does not spawn guests. That would reward spam, and a required comment is against the user-action rules.

## 2026-11-18 — The pass and the music are part of the night

`KitchenEngine` in `src/game` is mounted for any ticket with no free chef. Finishing the dish sets that tycoon guest to ready. Hiring staff is how the station goes quiet. Treating this as a later contract was a schedule cut, and it was reversed.

Music is three local beds: doors-closed, service, and a rain layer that ducks the service track. Chop and the serve sting stay on the existing files in `src/game/assets.ts`. The two new loops have to be original and stored under `public/assets/audio/`. No Devvit media upload and no remote host.

## 2026-11-18 — Restaurant Tycoon, taken in part

From the Roblox series: bills on the table during service, comfort shortening the next-guest gap with a cap, the opening night starting with a chef and no server, recipes unlocked by a machine you place, a house style (Garden, Grill, or Noodle) with about four dishes each, and the reputation stars on the sign.

Five hundred dishes were refused because a phone menu cannot be priced at that size and the art would not land before 8 Dec. A shared physics world of every player was refused because Devvit has no durable game process. The visit and the hosted service above are the version that fits.

## 2026-11-18 — Why people come back

RollerCoaster Tycoon had no online leaderboard. The campaign is contracts on one restaurant: the four goals already in `GOALS`, then loan, rating, a night you cannot sell furniture, fair prices, a full room, and regulars. The receipt shows Welcome, Speed, and Value, one award banner, and a personal company value. Research is a budget that unlocks the right to buy the next machine.

Clash of Clans is the reason the park is never replaced when you miss a star. A profit ladder was refused because a day-10 kitchen would own it. The neighborhood line counts banners, not cash.

The Kitchen Rush state notes (18 Nov 2026) are the gap this closes: two dishes, six furniture types, four milestones, and weather that did not change money.

## 2026-11-18 — Pixel feel on the current scene

An earlier plan replaced `RestaurantScene` with a flat canvas, then with billboard animals. Both were refused. The scene renders small and is drawn back up with nearest-neighbor filtering through a 16-color palette from Codixel (`tools/pixel/`, authoring time only). The same 2D-canvas copy is the workaround for the Android Reddit webview drawing WebGL black. Codixel also draws panel frames, thought bubbles, and icons. It does not run on the Devvit server.

## 2026-11-18 — The daily is a headline on your park

`createDailyHeadline` changes weights on the existing arrival, patience, price, and dirt formulas. It does not spawn a fixed guest list. The park is stored in Redis because the webview origin changes on every upload and `localStorage` would be wiped. The server replays an opening snapshot to lock a score. One lock per UTC date counts for the streak. Further services that evening still save.

Devvit pieces: Redis, a 00:05 UTC scheduler, a moderator menu that calls the same function, journeys with the server writing the official end, and canned comments as the user when they confirm. Identity comes from the server context. A user id in the request body is ignored.

## Entry format

```markdown
## YYYY-MM-DD — Short title

What changed or what was decided.

Why. What was refused.

Devvit or third party: name the capability or library, or write "none".
Code or plan: path or section.
```

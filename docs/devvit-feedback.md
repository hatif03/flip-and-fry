# Devvit feedback

Things we hit while porting Flip and Fry to Devvit Web, kept for the developer survey and the Feedback prize. Each has what happened, what we did, and what would have helped.

| # | Area | What happened | What we did | What would help |
|---|---|---|---|---|
| 1 | Tooling, Windows | Running `vite build` while `devvit playtest` is watching `dist/` crashes the watcher with `EPERM` | Use `devvit upload` and `devvit install` for device checks, or stop playtest before building | A note in the playtest docs, or the watcher retrying on `EPERM` |
| 2 | `devvit install` | `devvit install <subreddit> <app>@latest` failed once right after an upload with "Failed to prepare deployment for upgrade check" and worked on the immediate retry | Retry | A clearer message, or a short built-in retry |
| 3 | Scheduler | The cron expression's timezone is not documented | Made the daily post lazy: the first player request of each UTC day creates it, and the cron is a backup | One sentence in the scheduler docs ("cron runs in UTC") |
| 4 | Journeys | The telemetry router helper expects Express; the Devvit Web examples use Hono | Wrote the three journey endpoints by hand in Hono | A Hono adapter, or a framework-neutral handler |
| 5 | `devvit.json` | `permissions.http.enable` defaults to `true`, so an app that never calls `fetch` still declares network access | Set it to `false` explicitly | A default of `false`, or a warning when it is on and unused |
| 6 | Redis | No scan and no per-field expiry, which shapes every key design (a sorted set plus a hash for presence, one key per day for anything that expires) | Designed around it and wrote an in-memory fake that enforces the same limits for tests | A "Redis limits and patterns" page for games |
| 7 | Redis, transactions | It is not documented whether a failed `EXEC` (a watched key changed) throws or returns an empty result | Treat both as a conflict and retry | A line in the Redis docs, with an example |
| 8 | Testing | There is no official way to run server code against a local Redis | Put the game rules behind a small `Store` interface and a fake | A `@devvit/test` package with an in-memory Redis |
| 9 | Posts as the user | `runAs: 'USER'` for posts needs `userGeneratedContent`, and `SUBMIT_POST` in `asUser`; the error when either is missing is generic | Added both | An error naming the missing option |
| 10 | Settings validation | The validation endpoint's request and response shapes are only in a type file (`SettingsValidationRequest`), not on the settings docs page | Used the types | The shapes in the docs |
| 11 | Docs | The platform limits that matter to games (30 s request limit, 2 KB `postData`, 100 realtime messages a second) are spread over several pages | Collected them in `docs/plan-review.md` | One "limits" page |
| 12 | Tooling, Windows | Stopping `devvit playtest` leaves the CLI and its `vite build --watch` child running. Port 5678 stays taken, and the next playtest fails with "This AppVersion already exists" | Killed the process tree by hand | Playtest cleaning up its children, or an error that names the process still running |
| 13 | CLI | `devvit whoami` waited a minute with no output in a non-interactive shell | Checked that `~/.devvit/token` exists instead | A non-interactive mode that never prompts |
| 14 | Expanded view | The sizes a game gets are not documented. Measured: about 724 by 596 in the desktop modal; the whole window in Fullscreen (about 1280 by 537 on a laptop at 150%); 375 by 596 in the Mobile preview. A layout built for 1440 by 810 broke in two of them | Found them with the owner's device preview in a playtest; the layout tests now run at those sizes | The sizes per platform in the docs |
| 15 | `devvit logs` | While a playtest runs, `devvit logs` prints "connection server error … EADDRINUSE :::5678" | Ignored it; the log stream still works | Another port, or a note that it is harmless |
| 16 | Journeys | Journey events from playtest versions are dropped ("not recorded for playtest app versions"), so journeys cannot be checked before an upload | Checked them after `devvit upload` | A debug view of journeys in playtest |
| 17 | `devvit upload` | The output does not print the new version number | Read it from `devvit install` ("Successfully installed version 0.0.26") | Print the version |
| 18 | User actions | Before approval, `submitComment({ runAs: 'USER' })` behaves two ways. For the app owner it threw "failed to mint edge context … refresh token not found in cache" for the first hours of a session, then worked; for everyone else it quietly posts as the app account, with no sign of who asked | The app posts it when the token is missing, and edits in `u/<player>:` when a comment lands under the app's name | One documented behavior before approval (always the app, with the user named), and an error that says "not approved yet" |
| 19 | User actions | `subscribeToCurrentSubreddit` is refused for every account before approval | The in-game button points to Reddit's Join button | Say so on the user actions page |
| 20 | Webview hosting | For about 15 to 20 minutes after `devvit upload` and `devvit install` (version 0.0.33, 5 Dec), the new version's webview host answered many requests with 503 "Backend unavailable, connection timeout": the splash's script and fonts, `game.html`, code chunks and `.glb` models. The splash showed unstyled, and one missing model stopped a 3D scene (and the game clock it drives) mid-night | Waited, then reopened the post; every file loaded. A night in progress was not recoverable | A status note or a retry on the CDN side; until then, a warning in the docs that a fresh version can be unreachable for a while |

## Positive

- The same code path runs the inline splash and the expanded game, which made the "tap to open" flow simple.
- `context.userId` and `context.postId` on the server meant the client never has to say who it is.
- Realtime, Redis and the Reddit API all being available behind one `@devvit/web/server` import kept the server small.
- The owner's device preview in the expanded view (Mobile, Desktop, Fullscreen) found real layout bugs we had missed in our own screenshots.
- Realtime was enough for a lockstep co-op kitchen between two players, with the server relaying and checking.

# Frontend redesign notes

This document explains the frontend redesign of Voyage (previously shown as "AI Travel Hub", "Voyage AI Travel" and "Travel Hub" on different pages) and why four Playwright tests had to be updated. The tests were first left untouched to measure the impact. The four copy assertions were then updated to the new text, and the full suite passes.

No backend code was changed. Python files, URLs, views, models, `static/js/api.js` and the API contracts are exactly as they were. Only templates and stylesheets changed.

## What changed

### Files

| File | Change |
| --- | --- |
| `backend/templates/base.html` | Page title is now a block (default "Voyage"). Removed the Google Fonts request. Added a skip link and a small `window.escapeHtml` helper. |
| `backend/templates/landing.html` | Rewritten. |
| `backend/templates/login.html` | Rewritten. Same IDs and the same endpoints. |
| `backend/templates/dashboard.html` | Rewritten. Same IDs, classes used by tests, and endpoints. |
| `backend/templates/trip.html` | Rewritten. Same IDs, classes used by tests, and endpoints. |
| `backend/static/css/index.css` | New design system (tokens, buttons, forms, cards, header, modal). |
| `backend/static/css/landing.css` | Rewritten. |
| `backend/static/css/trip.css` | Rewritten. |
| `backend/static/css/auth.css` | New, used by the login page. |
| `backend/static/css/dashboard.css` | New, used by the dashboard. |
| `backend/static/js/destination-photo.js` | New. Looks up a photo for any destination on Wikipedia (see "Photos" below). |
| `backend/static/images/scene-*.jpg/.webp` | New. The landing page hero, a generated single-hue landscape split into layers so parts of it can move (see below). |
| `backend/static/images/*.jpg` | New: `login.jpg` (login page), plus `hero.jpg`, `feature.jpg` and five `dest-*.jpg` files that the landing page no longer uses. |

Every stylesheet link has a `?v=N` suffix (currently `v=9` for landing, `v=6` for dashboard, `v=4` for auth and trip, `v=2` for index) so browsers that cached the old CSS fetch the new files. Without it, the new HTML renders with the old cached styles. Increase the number whenever a stylesheet changes.

### Visual direction

- Palette: raven black `#141518` (top bar, primary text), powder blue `#b9d9e6` (selected states, your own chat bubbles, invite code), poppy red `#e23d28` (primary actions and active tab underline). White cards on a light gray `#f2f3f5` page.
- Every text colour meets WCAG AA on its background. White on poppy red is about 5.3:1.
- The layout follows familiar patterns instead of standing out: a Booking-style search box on the landing page, a Facebook-style split sign-in page, Facebook-style underline tabs on the trip page, and WhatsApp-style chat bubbles (yours on the right).
- System font stack (the same approach Facebook and Booking use) instead of loading Inter from Google Fonts.
- Removed: purple-to-cyan gradients, gradient headline text, glassmorphism/backdrop blur, blurred background orbs, scroll/slide-in animations, the mouse-follow glow variable, and decorative icon tiles. `prefers-reduced-motion` turns off the few remaining transitions.

### Content that had nothing behind it

| Before | Now |
| --- | --- |
| "Smart Deals: price drop alerts" feature card | Removed. The app has no deals or price tracking. |
| "Effortlessly Plan & Book" headline | Replaced. There is no booking. |
| "24/7 Assistance" | Removed. Replaced with a plain description of the concierge. |
| "View all" link (`#all`) | Removed. |
| Footer links to `#privacy`, `#terms`, `#contact` | Removed. The footer only links to real pages (sign in, create account, your trips). |
| "By signing in, you agree to ... Terms of Service" | Removed. There is no terms page. |
| Destination cards that did nothing | Now links. Clicking one opens the trip form with that destination filled in (via sign-in when logged out). |
| Fake "Find me a quiet tea house" search box in the trip sidebar | Replaced with an "Ask the concierge" button that opens the Concierge tab and focuses its input. |
| Empty itinerary text "add activities manually" with no way to do so | Added an "Add activity" form that uses the existing `POST /api/trips/<id>/itinerary/` endpoint. |
| Sidebar chat preview labelled every message "You" or "AI" | Shows the real sender name. |

The feature list on the landing page now only describes what the app actually does. The debt example ("if Ana owes Ben 20 and Ben owes Cris 20, Ana pays Cris directly") matches the algorithm in `finance/debt_simplifier.py`. The rate limit hint on the AI generator (3 per minute, 10 per hour) matches `ai_agents/rate_limiter.py`.

### New behaviour (frontend only)

- **Landing search.** Destination plus optional dates. It goes to `/dashboard/?destination=...&start=...&end=...`, or to `/login/?next=<that URL>` when signed out. The dashboard opens the "Plan a trip" modal prefilled. If the user has several groups, the modal shows a group picker. If they have none, the "Create a group" modal opens first, and the trip modal follows after the reload.
- **Login `?next=`.** After signing in or up, the page follows `next` only if it is a same-site path (starts with `/`, not `//`). Otherwise it goes to the dashboard as before. `?mode=signup` opens the Sign Up tab.
- **Floating assistant on the landing page.** `/api/ai/concierge/` requires login, so signed-out visitors now get a "Sign in to ask" link instead of a request that redirects them away mid-conversation.
- **Keyboard support.** Visible focus rings everywhere. Modals focus their first field, close on Escape and return focus to the button that opened them. The trip tabs and the sign-in tabs follow the WAI-ARIA tabs pattern (arrow keys, Home, End). The star ratings are real radio buttons that can be reached with the keyboard (previously `display: none`). Every input has a connected `<label>`. Group cards have a "View trips" button, so they no longer rely on clicking a `<div>`.
- **Forms ask for less and say more.** Last name is marked optional. The password field states its rule (at least 8 characters; this is checked in the browser only, see below). Placeholder business info and joke placeholders were removed. Date fields stop the end date from being before the start date.
- **Safety.** Chat messages, checklist items, expense descriptions, activity titles and concierge questions were inserted with `innerHTML` unescaped, so any group member could inject HTML or script into everyone else's page. All of these are now escaped with `window.escapeHtml` or `textContent`.
- **Destructive actions confirm first:** leaving a group and deleting an activity.
- **`alert()` popups for errors** were replaced with a toast.

## Photos and page layout (second pass)

The first pass was clean but text-heavy. The second pass rebuilt the layouts around photos.

- **Landing page.** A full-width photo hero with the headline and the search box on top of it, and the header sitting transparently over the photo. Below it: a destination mosaic (one large card and four small ones), a "One trip page for the whole group" section that puts a photo next to a numbered list of the four trip tabs, the four "How it works" steps joined by a line, and a dark closing band with one button.
- **Login page.** Split screen: photo with the brand and a one-line description on the left, the form on the right. On phones the photo becomes a short banner above the form.
- **Trip page.** The header banner shows a photo of the trip's destination, with the photo's author and licence linked in the corner. If no photo is found it stays a plain dark banner with a red stripe.
- **Dashboard.** Each trip card has a thumbnail of the destination. Without a photo it shows the destination's first letter on a dark tile.

### Destination photos for any city

Storing a photo for every possible destination is not practical, so `static/js/destination-photo.js` looks one up in the browser when a trip is shown:

1. Search English Wikipedia for the destination text and take the lead image of the best matching article.
2. Reject the result if the article title does not match the destination (so a typo does not show a photo of something unrelated), and skip SVG files (flags, maps, coats of arms). For countries, whose lead image is usually the flag, it tries the "Tourism in X" article instead.
3. Read the author and licence of the file from Wikimedia Commons, so the credit can be shown.
4. Cache the answer in `localStorage`, so each destination is looked up once per browser. Failed lookups are not cached.

Things to know:

- No API key and no backend change. The destination name is sent from the visitor's browser to `en.wikipedia.org`, and images load from Wikimedia (`thumb.wikimedia.org` / `upload.wikimedia.org`). If that is not acceptable, the lookup can move to a backend endpoint later with the same return shape.
- Photos come from Wikimedia Commons and are under free licences (mostly CC BY or CC BY-SA). The trip page shows the required credit. The dashboard thumbnails are small and link to the trip page, where the credit is shown.
- Dashboard thumbnails only load when a group's trip list is opened (`IntersectionObserver`).

### The static photos are placeholders

`hero.jpg`, `login.jpg`, `feature.jpg` and the `dest-*.jpg` files were cropped from the AI-generated images that were already in `static/images/`. They work for the layout but should be replaced with real photos. To replace one, save a JPEG with the same name at the same size:

| File | Size | Used on |
| --- | --- | --- |
| `hero.jpg` | 2000 x 900 | Landing hero. The left and bottom are darkened for the text. |
| `login.jpg` | 900 x 1200 | Login photo panel. |
| `feature.jpg` | 1000 x 1100 | Landing "One trip page" section. A photo of people together works best. |
| `dest-kyoto.jpg` | 1000 x 760 | Large destination card. |
| `dest-italy.jpg`, `dest-iceland.jpg`, `dest-tokyo.jpg`, `dest-paris.jpg` | 700 x 520 | Small destination cards. |

Keep each file under about 300 KB (JPEG quality around 78). If a photo's licence requires a credit, add it near the photo or in the footer. The old PNGs (`hero_bg.png`, `kyoto.png`, `act_*.png` and so on) are no longer used by any template. They were left in place and can be deleted.

## Landing page, third pass

- **Hero.** A full-screen, single-hue landscape: layered mountain ridges, valley mist, pine slopes and a lake, all in shades between powder blue and raven black. It was drawn by a script rather than taken from a photo library, so there is no licence or credit to track. The overlay on top of it uses the same blue tint, so the image stays one hue.
- **No city photos.** The destination mosaic was replaced by a row of "Popular" links under the search box (Kyoto, Italy, Iceland, Tokyo, Paris). They still open the trip form with the destination filled in. They keep the `destinations-grid` / `destination-card` classes that the tests look for.
- **Less copy.** Section subtitles, the note under the search box, the features intro, the step descriptions and the closing band text were removed. Each feature keeps one short line.
- **Features.** The heading sits on the left and the four items on the right in a 2 x 2 grid. The photo next to it was removed.

### Hero animation

The landscape is five files stacked in `.hero-scene`, from back to front: `scene-back.jpg` (sky, far ridges and mist), `scene-trees-mid.webp`, `scene-trees-near.webp`, `scene-lake.webp`, plus `scene-mist.webp`, a band of mist that tiles sideways. About 290 KB in total. Stacked, they give exactly the original picture.

- Two mist bands drift sideways (80 s and 120 s loops, in opposite directions).
- The two nearest tree lines lean up to about 1 degree in uneven gusts (9 s and 11 s, out of step).
- Five wind lines in the sky, two of them in poppy red and two ending in a curl: a short dash travels along each curve and fades.

Only `transform` and `opacity` are animated, so the browser does not repaint the page for it. The animation pauses while the hero is scrolled out of view (`IntersectionObserver` adds `.is-paused`), and the existing `prefers-reduced-motion` rule in `index.css` turns it off completely. Checked in Chrome: 0 animations with reduced motion on.

`.hero-scene` copies what `background-size: cover` does (2:1 box, `max(100cqw, 200cqh)` wide, anchored at `--scene-x` / `--scene-y`) so all layers stay aligned at any screen size. It needs container query units (Chrome 105, Safari 16, Firefox 110). Older browsers show the scene at full width without cropping.

The script that draws the layers is not in the repository. To change the picture, replace the five files with layers of the same names at 2400 x 1200 (mist: 2400 x 360, must tile horizontally).

`hero.jpg`, `feature.jpg` and the `dest-*.jpg` files are no longer used by the landing page. `login.jpg` was replaced later by `landscape.jpg` (see the fourth pass).

## Contour lines on the app pages (fourth pass)

The app pages now share one motif: the contour lines of a hiking map, in raven black with one contour level drawn in poppy red. It lives in a single file, `static/images/topo.svg` (23 KB), which tiles in both directions without a seam. It was drawn by a script (smooth noise, then marching squares), so there is nothing to credit.

- **Groups page.** The welcome line and the two buttons sit in a dark band under the header, with the contour lines behind them. A gradient on the left keeps the text clear of the lines.
- **Group cards.** Each card has a strip of the same map on top with the group name and member/trip counts on it. Cards show different parts of the map (`nth-child` offsets), so a row of them does not look stamped. "Leave group" moved into the corner of the strip as a quiet button that turns red on hover.
- **Trip cards and trip page.** A trip without a destination photo shows the contour lines instead of a flat dark block. The red stripe on the left edge of the trip banner was removed. The photo credit now sits on a dark label so it is readable on any photo.
- **Landing page.** The closing band uses the same lines. The line joining the four steps now stops at step 4.
- **Login page.** The left panel shows the same landscape as the homepage (`landscape.jpg`, the flattened scene) instead of the old AI-generated street photo. `login.jpg` is no longer used.

So the public pages (home, login) share the landscape, and the signed-in pages (groups, trip) share the map lines.

## Test results

| Run | Result |
| --- | --- |
| Before the redesign | 21 passed |
| After the redesign, tests unchanged | 17 passed, 4 failed (same result on two consecutive runs) |
| After updating the 4 assertions below | 21 passed |
| After the photo and layout pass | 21 passed |
| After the landscape hero pass (tests unchanged) | 21 passed |
| After the hero animation (tests unchanged) | 21 passed |
| After the contour-line pass (tests unchanged) | 21 passed |

The four failures asserted on brand names or marketing copy that was deliberately changed. None of them was a broken feature. Only those assertions were edited (plus the brand name in a comment in `helpers.js`). No selectors, flows or other expectations were changed. The sections below record what each test expected before, for anyone comparing with an older branch.

### 1. `e2e/landing.spec.js` : "should render the landing page with title and hero section"

```js
await expect(page).toHaveTitle(/AI Travel Hub/);                                  // now "Voyage, group trip planner"
await expect(page.locator('.hero-header')).toContainText('Voyage AI Travel');      // now "Voyage"
await expect(page.locator('.hero-title')).toContainText('Your Personal AI Travel Agent'); // now "Plan a group trip in one shared place"
```

**Why:** the brand was unified as "Voyage", and the old headline was generic and promised booking, which the app does not do.

### 2. `e2e/landing.spec.js` : "should display recommended destinations and features"

```js
await expect(features).toHaveCount(4);                          // still passes, there are 4 .feature-card items
await expect(features.first()).toContainText('AI-Powered Planning'); // first item is now "Itinerary"
```

**Why:** the four items now describe the real trip tabs (Itinerary, Shared expenses, Checklist, Chat and concierge). "Smart Deals" described a feature that does not exist. The destinations assertions in this test still pass (5 cards, first is Kyoto).

### 3. `e2e/login.spec.js` : "should render sign in form by default"

```js
await expect(page.locator('h1')).toContainText('Voyage AI Travel'); // now "Voyage"
```

The rest of this test (form visibility, `btn-secondary` / `btn-ghost` classes on the tabs) still passes. Those classes were kept on purpose.

### 4. `e2e/dashboard.spec.js` : "should render the dashboard layout correctly"

```js
await expect(page.locator('.app-header .app-logo')).toContainText('Voyage AI Travel'); // now "Voyage"
```

The rest of this test still passes.

### Test updates applied

The assertions now read:

```js
// landing.spec.js
await expect(page).toHaveTitle(/Voyage/);
await expect(page.locator('.hero-header')).toContainText('Voyage');
await expect(page.locator('.hero-title')).toContainText('Plan a group trip');
await expect(features.first()).toContainText('Itinerary');

// login.spec.js
await expect(page.locator('h1')).toContainText('Voyage');

// dashboard.spec.js
await expect(page.locator('.app-header .app-logo')).toContainText('Voyage');
```

A more durable option is to stop asserting on marketing copy altogether and assert on structure or a `data-testid` instead, so that copy edits do not break CI.

### A timing problem the tests exposed (fixed in the frontend)

On the first run after the redesign, `trip_actions.spec.js` also failed: after creating a trip, the page reloads, and the test clicks the group card before the dashboard script has run. The dashboard script was a `<script type="module">`, and module scripts are deferred until the page and `api.js` have loaded. So `showGroupTrips` was not defined yet and the click did nothing. The same thing can happen to a real user on a slow connection.

The original page had the same race and happened to win it. The dashboard script is now a classic script wrapped in an IIFE, so the handlers exist as soon as the cards are parsed. The test now passes reliably and was not modified for this.

### Other things worth knowing about the tests

- `dashboard.spec.js` "should copy group invite code" replaces `window.copyToClipboard` with a stub before clicking, so it never tests the real clipboard code. It only checks that a button with `onclick*="copyToClipboard"` exists. That attribute was kept.
- `helpers.js` fills `#signup-last-name`. Because of that, the last name field could not be removed from the sign-up form even though it is optional. It is now labelled "(optional)".
- The tests depend on several class names that no longer describe the design, for example `.glass-card` on group cards (there is no glass effect any more), `.btn-secondary` / `.btn-ghost` as the active/inactive state of the login tabs, and `.badge-success` for the trip length. They were kept so the tests keep working. Renaming them would need matching test changes.
- Login and dashboard tests use `page.locator('h1')` in strict mode, so each of those pages must keep exactly one `<h1>`.

### How the tests were run

The project's `playwright.config.js` expects Playwright's bundled browsers and a PostgreSQL database. For this check, the server ran with a temporary settings override pointing Django at SQLite, and Playwright used the system Google Chrome (`channel: 'chrome'`). The override and config lived outside the repository. To reproduce with the normal setup:

```bash
npx playwright install chromium
```

```bash
npx playwright test --project=chromium
```

## Backend observations (not changed)

These were found while building the frontend. They are listed here rather than fixed because the backend was out of scope.

1. **Creating an itinerary item with `start_time` returns HTTP 500.** `ItineraryItemListCreateView.post` in `trips/views.py` passes the raw string to `ItineraryItem.objects.create(...)`, and `serialize_itinerary_item` then calls `.isoformat()` on that string. The item is saved, but the response is an error. Because of this, the new "Add activity" form sends only title, day and location. Converting with `datetime.time.fromisoformat(...)` before saving, or calling `item.refresh_from_db()` before serializing, would let the form add a time field.
2. **No server-side password rules on sign-up.** `session_signup` accepts any non-empty password. The "at least 8 characters" rule is only enforced by the browser (`minlength="8"`). `AUTH_PASSWORD_VALIDATORS` is configured in settings but never called.
3. **The concierge endpoint requires login.** That is why the landing page assistant asks signed-out visitors to sign in.
4. **The expense payer is serialized with `username` only.** For accounts created through the sign-up form, that is an internal username. The UI shows "you" for your own expenses and the username for others. Adding `first_name` to `serialize_transaction` would allow showing real names.
5. **The expense form always uses `split_type: 'equal'`.** The backend supports custom splits, but there is no UI for them, so the form states that costs are split equally.

# S.u.G OSAKA — International award entry note

This note is an application brief. It does not claim that an award has been won.

## Project
- Name: S.u.G OSAKA
- Kind: Official studio site, built as seven full-screen rooms rather than one long page
- Language: Japanese first. An EN / JA control in the header switches the navigation, the opening line, and the main room titles.
- Official mark, official characters, prices, and the opening film are the existing assets. They were not redrawn for this note.

## Idea
A personal gym in Osaka that treats training, food, sleep, and recovery as one practice, and lets a first-time visitor try the idea instead of reading a brochure.

The opening room shows a research-lab image, then one sentence, then four doors: see a skeleton, open the AI core, talk with a character, see the apps. The other rooms stay independent. A finger swipe does not slide into the next room.

## What is original
- The site behaves like an app: one room visible, a fixed header, a fixed seven-room dock.
- The network room can be turned by a horizontal drag. If WebGPU is missing, the same picture is drawn on Canvas2D.
- Body analysis starts only after a consent checkbox. The camera stays off until then. Angles stay "unmeasured" until a body is actually read. Video is not uploaded.
- Five official characters introduce six existing apps. The selected character is shown once, at full height, including the head.
- Business strategy, partnership policy, and the three memberships stay in the business room. Prices on the page are the existing prices (trial 1,100 yen, digital 980 yen, monthly plans unchanged).

## Measured performance
Measured in this workspace on 12 December 2026, Chromium, 390px wide, local static server, not the public CDN.

- DOMContentLoaded: 354 ms
- load event: 358 ms
- Requests on that load: 13
- Reported transfer size of those requests: 4,178,195 bytes
- The opening film is not in that load. The video element uses preload="none".

A Lighthouse score was not produced here. Do not invent one for the form. Run Lighthouse on the public Preview URL before pasting scores into an award form.

## Review path
Open the Preview, then use the bottom dock: Home, Learn, Talk, Apps, Core, Business, Book.
Use EN in the header to read the opening line and the room titles in English. Long expert text and prices stay in Japanese, because that text is the source of record.

## Do not write on the form
- Do not say the lab photograph is a live scan. The opening marks it as a still image.
- Do not say body angles were measured if the camera was never started.
- Do not list awards, clients, or rankings that are not already printed on the site.

# 90s PC

A livestream theme: an old PC in a dark room writes a whole program by itself, file by file. The keys press, the screen glows, the floppy drive saves. Point it at **any** source code.

## Use it

```bash
python3 retro/pc.py ~/code/my-app
python3 retro/pc.py https://github.com/someone/project
```

Then add this **Link** source in TikTok LIVE Studio at 1080 × 1920. The link stays the same whatever the project is:

    http://127.0.0.1:8770/stream.html?follow

To change the project, stop `pc.py`, start it with another folder or link, and run `touch retro/.release` to reload the live page.

The code is read from its own folder and never copied here. In a git repo only committed files are typed. Files that look like secrets are left out, but **check the project yourself first: everything else in it is shown to viewers.**

## Your camera

The page reads your Mac's camera itself, so the picture can wave and stutter like a cheap 90s webcam. If you have several cameras, choose one with `&lens=` and a part of its name.

If the page is not allowed to use the camera, the window becomes a see-through hole instead. For that case, in LIVE Studio put a camera source **below** the Link source in the list and place it over the window: x 684–936, y 316–740 on the 1080 × 1920 frame. Whatever lies behind the hole is then visible to viewers, so keep other sources away from it. The corner shows an advert (`js/ad.js`, phone number in the untracked `phone.txt`) unless you add `&corner=camera` for this webcam or `&corner=none` for nothing.

## Settings

In the link, for example `stream.html?follow&speed=1.5&volume=0`. The full list is in `js/config.js`:

| Name | Meaning |
|---|---|
| `speed` | 2 = twice as fast |
| `typos` | mistakes per 100 letters; each is corrected |
| `volume` | 0 = silent. LIVE Studio also needs "Turn on sound" |
| `glitch` | seconds between screen glitches, about. 0 = none |
| `hook` | the line at the top of the picture, empty = none |
| `corner` | `both` = the advert with your webcam under it, `ad`, `camera` or `none` |
| `lens` | which camera, by part of its name |
| `programs` | minutes between small programs that are written and really run. 0 = none |
| `book` | the book on the desk: `systems` or `hacking` |
| `label` | text in the status bar. It tells viewers the typing is simulated |
| `start` | begin at this file |
| `fresh` | start over instead of continuing where it stopped |
| `source` | who is typing: `script` or `keyboard` |

A project can have a settings file, passed with `--settings`: its title, which files to type first, and what the DOS screen shows after a file. See `settings/yasin.json`, whose outputs were recorded from the real compiler.

## Small programs that really run

Every ten minutes or so the PC saves its file, writes a short program, runs it and shows what it **really** printed, then goes back to the same line. The programs are the files in `programs/yasin/`, in order of name: add a file to add a program, then restart `pc.py`.

The settings file says how: `"programs": { "folder", "build", "run", "type" }`. `build` runs once in the project's folder when `pc.py` starts, so only use it with code you trust. A program works in a temporary copy, is stopped after 10 seconds, and web pages can only ask for a program by its number.

## Two machines

`--machine mac` shows a MacBook Pro (M5) instead of the 90s PC; the link stays the same. The Mac is `mac.html` and `mac/`; the typing, the sources and the game come from `js/`, shared by both. Leave the option out to get the PC back.

## Code live

`python3 retro/pc.py --live` waits for `live.py`, which sends what you are really writing: the PC types each new piece, deletes what you changed, and shows the real output of what you run. `python3 retro/live.py` explains the commands. Only what you send is shown.

## Unboxing

`python3 retro/live.py scene parcel "new book" hacking` is a first reveal: a taped parcel lands on the desk, a knife cuts it open, and what is in it rises out and drops on the desk. A book (`systems` or `hacking`) then opens by itself.

For anything else, put a see-through PNG in `assets/parcel/` and use its name: `assets/parcel/keyboard.png` is `scene parcel "..." keyboard`. No code is needed. Cut the picture close, because its lower edge stands on the desk. If `pc.py` runs with `--stable`, run `touch retro/.release` after adding a picture and let the page reload before you send the scene; until then the live page does not have it.

## The CV

`python3 retro/live.py scene cv "..."` drops a CV of two paper sheets on the desk. Each sheet is picked up, read from top to bottom and marked with a pen, and the last thing written is the verdict. It takes 41 seconds. Viewers can ask for it in the chat with `cv`, `resume` or `سيرة`: it plays when nothing else happens on the desk, and then not again for two minutes (`CV_REST` in `js/stage.js`). The words are in `js/cv-pages.js`: they are public, so no email address or phone number belongs there. What the pen writes, where and when, is in `marksOnFirst` and `marksOnSecond` in `js/cv.js`. If `pc.py` runs with `--stable`, run `touch retro/.release` once first.

## A project that makes a web page

`settings/yasin-site.json` types out [yasin-site](https://github.com/Azzam-Alrashed/yasin-site), builds it, and opens the page it **really** made in a 90s web browser: first without its style, later with it. `"site": { "build", "page", "style", "url" }` says how to make the page, and a scene with `"browse": "plain"` or `"styled"` opens it. `"looks"` are the moments in between: the PC stops in the middle of a file, builds the half-written site, looks at it in the browser and comes back to the same spot. A look can have a mistake that is written first and then corrected. The half-built pages and the error messages are real, made when `pc.py` starts. The page is shown as a still picture. `build` runs the project's own code, so only use it with code you trust.

## How it works

One source sends small events ("this key was pressed", "this file opened"). The screen, keyboard and sound each react to them, and none of them knows who is typing.

    pc.py ──► sources/script.js ──► typist.js ──► events ──► pc.js ──► screen.js ──► crt.js
              sources/keyboard.js ─────────────►    │
                                                    ├──► keys.js
                                                    └──► sound.js

| File | Job |
|---|---|
| `pc.py` | Reads the project and serves the page |
| `js/events.js` | The list of events. Start here |
| `js/typist.js` | Turns text into human-looking key presses |
| `js/sources/` | Who is typing |
| `js/pc.js` | What is on the PC's screen, as data |
| `js/screen.js`, `js/highlight.js`, `js/crt.js` | Draw it: text, colours, curved glass |
| `js/keys.js`, `js/layout.js`, `assets/keys.json` | Press the keys in the photo |
| `js/webcam.js` | The webcam window on the screen |
| `js/browser.js` | The 90s web browser, for a project that makes a web page |
| `js/room.js`, `js/light.js` | The wall, the camera's grain, the floppy light, and the monitor's light on everything |
| `js/fonts.js`, `assets/fonts/` | The letters of a DOS screen, by VileR (CC BY-SA 4.0) |
| `js/sound.js` | Sounds |
| `js/waves.js` | The white waves, now only behind the Mac |
| `js/book.js`, `js/pages.js` | The book on the desk (Warford) and its notes |
| `js/hacking.js`, `js/hacking-pages.js` | The other book (Erickson) and its notes |
| `js/cv.js`, `js/cv-pages.js` | The CV on two sheets of paper, and its words |
| `js/stage.js` | What happens on the desk: disk, box, book, parcel, CV, fire |
| `js/parcel.js` | The parcel, whatever is in it |
| `js/dev.js` | Reload the page after a change |

## Next: your own typing, live

`source=keyboard` already shows what you type into the page itself. To show what you write in your real editor, add one file to `js/sources/` that turns it into the same events. Nothing else has to change.

**Follow one project folder in your editor, not every key on the Mac.** A system-wide key logger would also show your passwords and private messages to viewers.

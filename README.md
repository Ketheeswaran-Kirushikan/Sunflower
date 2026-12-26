# Sunflower

**Heliotrope** is a watercolor story with six opening scenes, a garden, a flight from Sri Lanka to Dubai, a meeting outside arrivals and an evening by the bedroom window.

## Deploy on Vercel

1. Open [Vercel New Project](https://vercel.com/new) and import [Ketheeswaran-Kirushikan/Sunflower](https://github.com/Ketheeswaran-Kirushikan/Sunflower).
2. Keep the repository root as the project directory. `vercel.json` selects Vite, installs dependencies with `npm ci`, builds with `npm run build` and publishes `dist`. No environment variables are required.
3. Select **Deploy**. Use `main` for production.

The illustrated letter is part of the client-side story. Anyone with access to the site can read it. The deployment asks search engines to skip indexing the site. This does not restrict access.

## Run locally

- After running `npm run offline`, open `dist/Heliotrope.html` directly for the offline edition. Keep its sibling files and directories together.
- Run `npm ci` and `npm run dev` to develop locally.
- Run `npm run build` to produce `dist/index.html` and the static assets for hosting. Run `npm run preview` to serve that build locally.
- Run `npm run offline` to rebuild both editions. The offline entry embeds the compiled JavaScript and the four audio files so a local browser can play the story without a server.

## Read

Tap the sealed letter or anywhere on the painting to open the story. You can also focus the letter and press Enter. All six scenes play automatically and stop at the question. The speaker controls sound, including the option to start muted. Press Space or tap the active red dot to pause or resume. Leaving the tab pauses the story until you return.

The story follows Dubai time, with daylight from 06:00 to 18:00. Tap the moon at the top right to switch to night or the sun to switch to day. The lighting and nature sounds follow that choice through the meeting. The bedroom has its own sunset and ceiling light. The next 06:00 or 18:00 change in Dubai restores the automatic schedule. Reloading also restores it.

You can still tap the landscape, use the keyboard arrows, turn the wheel, or swipe sideways. The red thread lets you revisit earlier scenes. Escape returns to the cover.

The kitten rests its paw on the **NOT YET** underline. If you choose it, the boy sits down sadly and rests his head on his arms. The kitten bats the words twice, chases a loose petal and falls asleep beside him. The buds stay closed. Return to the question whenever you're ready.

Choose **YES** to see the sunflowers bloom. A handwritten hint follows the rightmost sunflower. Choose any of the three foreground flowers. The boy picks it by the stem and carries it across the garden before the scene fades into the departures plaza in Sri Lanka.

Scroll down to walk him to the terminal, fly over the coast and watch him come out of Dubai arrivals. Keep scrolling past the doors to find her. Standard keyboard scrolling works here too, including Page Up, Page Down, Home and End. Reduced motion shortens the scroll distance, removes the walking cycle and cloud parallax, and shows the kitten holding the paper without the chase.

She appears in the foreground before the boy asks to come closer. Hover over **NO**, tap it, or focus it and press Enter to play with the kitten. Skip, Escape or waiting for the kitten to finish returns to the question without answering it. Choose **YES** to walk with him.

In **What did you notice first?**, choose **The kitten** to watch it weave around her ankles and bat a petal back to her. **The flower** brings a shower of sunflowers. Only **Your grin** opens the letter. Scroll to read the letter, or choose **Fold it up** to try another scene. **Ask me something** lets you type an optional question. Enter or Escape tucks it away.

Scroll on to **Did you miss me, da?** Choose **Yes** for a long hug and a few words of reassurance. Hover over **No**, tap it, or press Enter while it has focus and the butterflies will carry the word away. **Keep walking** lets you continue without answering. Scroll on when you're ready for the sunflower handover.

Keep scrolling after the handover to follow her home. In **A Little Light in Her Room**, the light fades and the sunflower begins to glow. Pull or tap the hanging cord to switch the ceiling light on and off. With a keyboard, Tab to **Bedroom ceiling light** and press Enter or Space. The light stays as you leave it when you scroll back. The illustrated hint appears once per tab session.

Close the hint with **Got it** to watch her go to sleep. Pull the cord to wake her and start her workday. She takes her bag and walks to the office. Select the painted office or **Come home** to bring her back. Turning the light off while she's at work will also bring her home before bed. The sunflower has a different wish for each of three mornings, then repeats them.

You can scroll back to revisit answers and retrace the handover. The choices and typed text stay in the current page's memory. Reloading from the meeting returns to Dubai arrivals with the answers cleared. The two small icons in the last painting return to the garden or the cover.

## Source

- `src/scenes.js` defines the copy, scene layers, growth stages, time calculation and preloading.
- `src/main.js` coordinates input, transitions, and cleanup. The end of `pick()` calls `turn(7)` for the flight and meeting.
- `src/meeting.js` controls the first look, walk and handover. The document grows to the next unanswered question while the original flight distance stays fixed.
- `src/conversation.js` supplies the illustrated choices, letter and optional question. `src/reactions.css` animates the kitten, shower of flowers, butterflies and hug.
- `src/interlude.js` handles the kitten, the NO label and the skip control. `src/handover.js` clips the sunflower from the original airport painting and moves it between the illustrated hands.
- `src/journey.js` and `src/journey.css` pin the illustration in the document and set the scene from the absolute vertical scroll position. The two airports have separate wide, square and tall paintings. The boy's path uses the doors in each painting as reference points.
- `src/room.js` and `src/room.css` carry the same SVG sunflower from her hand into a vase. Each of the three window paintings has a measured table position. The room starts with the ceiling light off.
- `src/cord.js` and `src/cord.css` handle the pull gesture, keyboard, lamp and hint. Only the hint flag uses session storage. The light state lives in the scene and resets on replay.
- `src/routine.js` and `src/routine.css` connect the lamp to her walking, sleeping, waking and office scenes. The animation pauses when the tab is hidden or the reader scrolls away from the room.
- `src/flight.js` interpolates the plane's position, width and pitch. Aircraft, passengers, camera, cloud banks and ambient sound all follow the same scroll progress. Leaving the chapter removes its listeners and clears the saved flight position.
- `src/book.css`, `src/story.css`, and `src/animation.css` cover the Great Vibes title, placement of the Alex Brush lettering in each painting, and moving elements.
- `src/light.css` handles the sky, lettering and lighting outside the garden. The garden has separate sunlit and moonlit paintings.
- `src/sound.js` starts the music and nature sounds when the story opens. The speaker controls all sounds. The Sound skill generated the nature, jet and footstep recordings in `public/ambience/`.
- `turbine.mp3` is an 11.5-second crossfaded engine loop. Scroll position sets the throttle and loudness through takeoff, cruise and approach. The engine fades out on leaving the chapter.
- `steps.mp3` contains eight separate 400 ms samples. The first four are sandals on airport tiles, the last four are footsteps on a garden path. Each landing of the boy's foot triggers a sample. The airports follow scroll position, while the garden and country lane use the walking animation's cycle.
- Her first appearance uses the front view from `artwork/later/tharshi.webp`. The new expressions and reaching pose match it. She turns into profile as she accepts the flower. The walk, sleeping, waking and office poses keep her face visible.
- [Artwork notes and prompts](artwork.md) document the original generated illustrations. The public folder contains the local artwork and font licenses.

## Verify

`npm test` exercises Dubai day and night boundaries and samples both flight paths for continuity. After a build, `npm run check:ui` launches a temporary preview server and tests the story in Chromium. If a fresh environment needs the test browser, install it with `npx playwright install chromium`. Screenshots go to `.checks/`.

The browser checks cover five screen sizes, touch, mouse and keyboard input, sound, flower selection and replay. They compare the flight and handover in both scroll directions, check the kitten's return, play both routes through the reunion, and verify that only the grin opens the letter. They also check the bedroom hint placement, the identity of the flower, repeated cord pulls, keyboard operation, light state across reverse scrolling, and both routes home from work.

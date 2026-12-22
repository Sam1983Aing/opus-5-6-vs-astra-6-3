# Cloudbreak

A mountain bike hero in real time 3D, in a wet mountain forest. All code, except one AI generated picture for the far mountains (`art/pass.png`).

## Open it
Double click `outputs/Cloudbreak.html`. Everything is inside that one file, so it works offline. It needs 10 to 20 seconds to build the world.

## Change it
Edit the files in `src`, then:

    npm install
    npm run build

## Good files to read first
- `src/trail.js` the looping trail
- `src/pace.js` the shared clock
- `src/camera.js` the camera
- `src/crowns.js` and `src/spray.js` the splash
- `src/glass.js` the water on the lens

## One fix in this copy
In a window 2048 pixels wide or more, the far mountains did not load. `src/ride.js` now fixes that. Nothing else was changed.

## Credits
Made by Samnang Aing with GPT-6.3 Astra. It started from Afterlift, an earlier hero of mine.
Free to use, change and learn from. Keep the `licenses` folder if you share it.
The bike and the brand are made up.

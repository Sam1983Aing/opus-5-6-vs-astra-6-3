# Opus 5.6 vs Astra 6.3

Two real time 3D mountain bike heroes with the same idea: a downhill ride that never ends, right after the rain. Claude Opus 5.6 built one, GPT-6.3 Astra built the other. This repo has both pages with their full source, plus every prompt from my video.

| | Live demo | Download the code |
|---|---|---|
| **Petrichor**, by Opus 5.6 | [Open it](https://sam1983aing.github.io/opus-5-6-vs-astra-6-3/petrichor/) | [petrichor-opus-5-6.zip](https://sam1983aing.github.io/opus-5-6-vs-astra-6-3/heroes/petrichor-opus-5-6.zip) |
| **Cloudbreak**, by Astra 6.3 | [Open it](https://sam1983aing.github.io/opus-5-6-vs-astra-6-3/cloudbreak/) | [cloudbreak-astra-6-3.zip](https://sam1983aing.github.io/opus-5-6-vs-astra-6-3/heroes/cloudbreak-astra-6-3.zip) |

**Detail sheet:** https://sam1983aing.github.io/opus-5-6-vs-astra-6-3/

[![Petrichor on the left, Cloudbreak on the right](og.jpg)](https://sam1983aing.github.io/opus-5-6-vs-astra-6-3/)

🔥 Muse Video 2 is free for 7 days on all Higgsfield plans, for new accounts through my link 👉 https://higgsfield.ai/ab/lzkrcc

## What is on the detail sheet

- A starter prompt to build your own version, with three follow-ups
- The five tricks from the video by name, each with a prompt: chunk recycling, ray marching, lens droplets with refraction, a global time scale and profiling
- The Muse Video 2 prompts for the opening and the ending, with settings and credits, the failed take included
- How the Opus hero was made, step by step

## Try this in the demos

- Press and hold to freeze the ride
- Walk around the bike with the button under the headline
- Give each page 10 to 20 seconds to build its world. A laptop or desktop works best.

## Run it

Each hero is one HTML file with everything inside, so you can double click it and it works offline.

To change something, go to `heroes/petrichor` or `heroes/cloudbreak`, edit `src`, then:

```bash
npm install
npm run build
```

## Good to know

- Petrichor is all code. Cloudbreak is code plus one AI generated picture for the far mountains.
- The rider and the bike in both started from Afterlift, an earlier hero of mine built with Astra.
- Free to use, change and learn from. Keep the `licenses` folders if you share the code. Three.js is under the MIT licence and the fonts are under the SIL Open Font License.
- Both bikes and brands are made up.

Built by Samnang Aing. The video and the detail sheet are sponsored by Higgsfield.

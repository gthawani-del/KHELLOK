# Kingdom of the Cobras · Phase 8

Serve this folder over HTTP with python -m http.server 8000 and open index.html.
The game needs a modern browser with DecompressionStream. No package installation,
API key, media clips or external asset URLs are used by the game.

The guided test starts at 54. Roll once to climb from 55 to 83.
Classic and Adventure Easy require another roll onto 84 to trigger the cobra.
Adventure Medium covers 83–85, Hard 82–86, and Extreme gives a 50% chance
within 82–86. Only the destination counts. Free play starts on 1 with random
dice and requires an exact roll to win. Tap the board to zoom between rolls.

board.webp is the fixed camera background. rig.gz contains reduced triangle
meshes, vertex weights, colors, projection matrix and sampled bone transforms
from the Classic Blender scene. The software rasterizer interpolates poses,
skins meshes, retargets the strike and draws a depth buffer on the CPU.
The fixed ladder and slide path are authored. No collision simulation.
The prototype contains one warrior, one ladder and one cobra.

## Browser smoke test

Run python test.py from this directory after installing Python Playwright and
its Chromium browser. The test supplies local files through a Playwright
route, disables GPU and WebGL and saves three silent WebM recordings locally.

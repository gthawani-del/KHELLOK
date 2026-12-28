# Kingdom of the Cobras · Phase 9

Serve this folder with python -m http.server 8000 and open http://localhost:8000.
Use a modern browser with DecompressionStream. The game has no external requests,
paid services, game server or database. Run python offline.py for a single HTML file.

## Play

Start at 1. Pick New game to choose 2–4 human or computer seats on one device,
set the board, or restart. One roll per turn, including sixes. Exact finish at
100. Overshoots stay put. Only landings count. Resolve at most one ladder then
one snake. A tail ends the turn. If danger zones overlap, nearest head wins
with ties going to the lower head. A finish takes precedence over any zone.

Classic and Adventure Easy use exact heads. Adventure Medium adds one number
on either side, Hard adds two and Extreme applies 50% probability within two.
The classic test route remains 55 → 83 and 84 → 40.
Custom boards must retain those two anchors for the 3D models. Additional
paths are configurable. The engine checks every reachable state has a path
to 100. Hard can still take many turns.

Optional rerolls give each seat one chance per match to replace a die.
The replacement is final. Easy CPU keeps its die, Normal rerolls losses and
Hard compares expected destination values with a two-square reserve.
With rerolls off, no decisions affect fair dice. No bonus rolls or weighted dice.

## Boundaries

- rules.js has no DOM or storage dependencies. Rules.turn returns a new snapshot
  and movement events. Save one versioned match with zero-based active seat,
  revision, positions, remaining rerolls, winner, last turn and pending die.
- storage.js implements async load/save for one local slot. app.js commits the
  outcome before animation. Reloading resumes the next turn or a pending choice.
  Local data is device-specific, editable and unsuitable for trusted multiplayer.
- For a future backend give each match an ID and authenticated seats. Send
  intents with expected revision and unique command IDs. Resolve dice, pending
  choices and Extreme strikes on the server. Atomically store snapshot and
  events, reject stale revisions and return prior results for duplicate commands.
  Do not accept client-selected dice or winners. No backend credentials belong here.
- renderer.js skins the reduced mesh from rig.gz and rasterizes triangles on
  the CPU. scene.js draws a single active 3D warrior, numbered seat markers,
  the main 3D ladder and cobra, and simpler canvas routes on board.webp.
  Tap the board to zoom. Contact poses are authored, not collision simulation.

## Tests

Run node engine.test.js for deterministic boundary checks and 480 matches.
Install Python Playwright and its Chromium browser for python test.py and
python recovery.py. The former records two random Rapid matches from 1,
with the local roll button clicked by Playwright and the CPU taking turns
automatically. The latter checks local saves, reload and 4-seat rotation.
Video files and captures are local test output only.

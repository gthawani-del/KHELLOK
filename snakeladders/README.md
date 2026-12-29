# Kingdom of the Cobras · Phase 15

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
- renderer.js skins the reduced player mesh from rig.gz and rasterizes triangles
  with a software depth buffer. The static environment is a pre-rendered image.
  Tap the board between turns to zoom. Roll while zoomed to see nearby bites at 3×. The camera returns to the board for the slide, ladders or longer rolls.
- cobra.js sweeps a tapered section along a raised curve in board space.
  The head uses a cubic skull profile and separate jaw hinges. Curved throat
  plates, a dark collar and flank scales share the deforming hood.
  Planted coils support breathing, neck sway, tracking and strike recoil.
  Layered tapered shadows follow the animated body.
  The warrior follows the same curve as the body through the slide. The
  internal action name "swallow" is retained for existing replay hooks.
  A bite is triggered only by the turn resolver.

## Phase 12F rendering and checks

The back canvas stores ladders, waiting players, planted bodies, shadows and
inactive cobras. Their depth buffer participates in each active frame. The
nearest or interacting cobra animates while others hold their pose. An
Adventure relocation animates its entire snake. The foreground updates the
pixel bounds of the live mesh with the original 1080 by 960 projection.
The clock targets roughly 30 updates per second on a 60 Hz display.

At 3×, a local Web Worker uses the same warrior skinning and depth routines
as the main thread. It computes up to six poses ahead for the current
move. The main thread renders the cobra and tests the returned pixels
against its depth buffer. Missed deadlines or unavailable workers use the
serial renderer. There is no network service or video playback. Hosts with
a strict CSP can allow blob workers to use the parallel path.

Run python pixel_test.py to compare worker and serial pixels at four strike
poses, python lens_test.py for zoom transitions, python strike_test.py for
the visibility regression and python fps.py
for controlled Classic (83 to 84) and Adventure Medium (82 to 83) turns.
Use --record for Playwright capture, --board or --zoom to select a lens.
Add --warm to run one complete encounter before measuring a second one in the same browser page.
The test clicks Roll and checks which camera was active during each phase.
Close-up FPS covers walking and striking. Reported motion FPS is
the number of completed frame intervals divided by elapsed time across
walk, strike and slide. Each phase prints frames, FPS, average paint ms
and longest gap ms. Browser video encoding has its own frame cadence.

## Customisation

New game offers Rajput, Sentinel and Maharaja from a shared skeleton with
distinct accessories. Mix Silk, Obsidian, Ivory or Temple Gold with a cloth
colour and Warrior, Shield guard or Royal guard equipment. The save stores
each seat's choices. Ruby, Azure, Gold and Jade are fixed seat names.
Changes apply to new matches. Restart reuses the original board and outfits.

## Roaming and data

Classic positions are fixed. New Adventure boards offer roaming every 1–5
complete rounds. One eligible head at a time moves within two numbers of its
home on the same row. The tail stays fixed. The 84→40 landmark never moves.
The forecast appears before a scheduled move. Occupation of the new bite
zone cancels the move. Moving a snake never causes an immediate bite.
Original Phase 10 saves migrate with fixed routes.

Use New game → JSON controls to export a starting preset, apply a JSON preset
to the draft or download it. Validate against board.schema.json and run
Rules.create for gameplay checks. The built-in setup requires 55→83 and
84→40. Rules.initialConfig returns home routes for restart and preset export.
A live save includes current routes, homeSnakes, revision, pending roll and
match version. The schema describes a board preset, not the live save.
The database adapter is not connected. Saves remain in one local browser slot.

## Tests

Run node engine.test.js for deterministic boundary checks and 480 matches.
Install Python Playwright and its Chromium browser for python test.py and
python recovery.py. The former records two random Rapid matches from 1,
with the local roll button clicked by Playwright and the CPU taking turns
automatically. The latter checks local saves, reload and 4-seat rotation.
Video files and captures are local test output only.

Run python pieces_test.py to sample all stock route poses in both modes and check appearance persistence.

python cobra_test.py records a controlled 83→84 encounter in both camera views with a fixed die of one. It is separate from the two random full matches.

## Phase 12G sculpt and materials

Run python bake.py with NumPy and SciPy to build sculpt.gz. Keep this file
alongside rig.gz when serving the game. The offline build embeds both.
The sculpt is generated from profiles, orbital recesses, a supraocular ridge,
nasal forms and a folded hood. The CPU baker generates three 256×256 maps
with RGB, tangent normal XY, roughness, ambient occlusion and height packed
into eight bytes per texel. The renderer uses the first seven channels and
a GGX highlight approximation. Height supports offline sculpt inspection.
The body remains a deformable sweep. Eye, jaw and tongue animation remains live.

For the separate head and hood study, run python study.py then
blender -b -t 4 -P study_blender.py. This exports an editable Blender
study using dense displaced surfaces. Edit bake.py to regenerate the game
meshes. Blender edits do not automatically transfer to the game.

Phase 12G bakes overlapping scales, irregular copper markings and broad
throat plates in UV space. The body repeats along both axes. Run
python material_test.py to compare RGB, normal and material transitions
across tile boundaries against interior samples. The browser evaluates
a cool sky reflection alongside the warm key. A deforming oral cavity
links the two jaw hinges, and hazard rings sit beneath the cached coils.

## Phase 12H

The runtime reshapes the skull and lower jaw around their common hinge,
recesses the eyes and changes the rib flare along the neck. The sky term
varies with viewing angle and roughness. These changes use the 12G bake.
Run python fps.py --zoom and python fps.py --zoom --record separately
to distinguish live frame timing from browser capture overhead.

## Phase 12I

The CPU renderer recycles transferred depth and color buffers, culls fully
offscreen warrior parts at 3x and can keep the same worker for the slide.
During the final walking step the worker may prepare up to six initial
strike poses. Missed deadlines retain the synchronous fallback. No mesh,
texture, shader or canvas resolution was reduced.

Use python fps.py --zoom for a controlled Classic and Medium Adventure
encounter. Compare with --record separately. Track individual phase and
whole encounter results across fresh launches. Chromium failures and
frame times under load remain open issues. Do not infer a sustained
minimum from a successful run or from an encoded video's frame rate.

## Phase 12J

The worker keeps a single copy of the immutable warrior rig. A change of
appearance sends only accessories and costume geometry. Worker-local scratch
arrays avoid copying the main renderer's scratch buffers. The spare buffer
pool holds at most three pairs. Camera changes return unused idle buffers.
The roll pause retries worker preparation on each display callback.

Run python endurance_test.py for 20 alternating controlled encounters in
one Playwright tab. The benchmark starts on 83 in Classic and 82 in Medium
Adventure, rolls one using the roll control, and checks the slide to 40.
FPS measures intervals between completed paints. This is a rendering test,
not 20 full games. It checks encounter, close-up and strike averages and
the longest gap. Compare captures separately because recording adds load.

## Phase 13

The frozen comparison branch is baseline/snakeladders-12j. Rebuild the
cobra asset with python bake.py and check the atlas with python material_test.py.
Phase 13 refines the hood ribs, scutes, labial markings, jaw and highlights.
The CPU benchmark uses 20 controlled encounters followed by two separate
recorded encounters. Frame timings measure completed paints in Chromium.

## Phase 14

Phase 14 adds paired head shields, a recessed orbit, irregular scutes and
height-dependent contact shading. Run python bake.py then python material_test.py.
The CPU workflow compares equal poses against the Phase 13 commit before
running 20 alternating encounters followed by two extra recordings.

## Phase 15

The board caches the light gradient and leaf shadows in board space. Ladders
and coils use the cached silhouette as an occlusion mask. Player ground
shadows respond to lift. Character and cobra shading share a sun direction.
These are CPU approximations, not ray tracing. Run node lighting_test.js
and python pixel_test.py to check light direction and worker parity.

# Tomb Crawler

**Explore an endless, procedurally generated hexagonal tomb where coins never
respawn and every explosive blast reshapes the maze.**

## What is this?

Tomb Crawler is a 3D browser arcade game set inside an infinite, torch-lit ruin
built on a hexagonal grid. You guide a lone explorer through sandstone
corridors, carved chambers, and open caverns, sweeping up gold coins and
treasure piles while staying one step ahead of the guardians patrolling the
dark.

There is no finish line and no closing wall chasing you from behind. Instead,
the tomb quietly raises the stakes the further you venture from your starting
chamber: coins thin out behind you, tougher guardians emerge at greater depths,
and every choice to press deeper or spend a scarce explosive carries real
weight.

Runs typically last between two and ten minutes and end when your last life is
lost. At the end of a descent, your score, deepest distance, distance bonus,
coins collected, coins destroyed, and creatures defeated are tallied alongside
your personal bests.

## The idea in brief

Tomb Crawler takes the classic "collect and evade" maze-chase loop and
reimagines it on an infinite hexagonal lattice. Every junction offers six
directions of travel rather than four, and the world streams in seamlessly
chunk by chunk from a deterministic seed—including a shared **Daily Tomb** that
gives every player the same layout each day.

Because collected coins are gone for good, you cannot farm a safe corner; the
maze naturally pulls you outward into deeper, riskier territory. Rather than a
single invulnerability power-up, you carry a small toolkit of three distinct
explosives alongside timed score multipliers (`×2` and `×3`) and rare Ankh
extra lives.

## Why it's interesting

- **Six-way hexagonal navigation.** Moving across a hex grid makes every
  intersection feel more organic and less predictable than a square maze,
  especially when weaving past lunging cobras or cornering through narrow
  catacombs.
- **Tactical explosives with real trade-offs.** **Bombs** clear a tight ring,
  **Incendiaries** flood corridors with lingering fire, and **Shaped Charges**
  project a directional cone ahead of you. Blasts shatter cracked walls to
  carve shortcuts and destroy pursuing guardians, but they also vaporize any
  gold caught in the radius—and will cost you a life if you misjudge the fuse.
- **Three procedural tomb layouts.** Switch between tight **Lattice** mazes,
  room-and-corridor **Catacombs**, and organic **Caverns**—or let each run pick
  a layout at random. Pair any layout with Perspective, Orthographic, or
  First-Person camera views.
- **Escalating, place-based guardians.** The deeper you travel, the nastier the
  opposition: wandering scarabs give way to patrolling sentinels, straight-line
  dashing cobras, pathfinding jackal hounds, and fast-moving swarms.

## Who might enjoy this

- Fans of classic arcade maze-chase games looking for a fresh geometric twist
  and modern tactical depth.
- Players who enjoy risk-reward decision-making, permanent world changes, and
  "just one more run" high-score chasing.
- Anyone curious about deterministic procedural generation or looking for a
  quick, replayable browser session.

## Playing a game

Move along the six hex axes with `Q`/`W`, `E`, `A`, `D`, `Z`, `X`/`C` (or the
arrow keys, or swipes on touch screens). Press `Space` to deploy your selected
explosive, `Tab` or `1`–`3` to switch devices, `V` to cycle between Perspective,
Orthographic, and First-Person cameras (in first person, use `←`/`→` to turn,
`↑` to advance, and `↓` to turn around), and `P` or `Esc` to pause.

Camera mode, tomb layout, view sliders, touch-control side, and daily or seeded
runs are all configurable in Settings and synced to the page URL, so any
favorite setup can be bookmarked or shared directly. Tomb Crawler runs natively
in the browser with no install required.

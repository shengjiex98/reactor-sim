# Nuclear Fission Reactor Visualization

## Project Overview

A 2D physics visualization of a nuclear fission reactor showing neutron interactions, chain reactions, and control mechanisms.

## Technology Stack

- **Framework**: Vite + TypeScript
- **Rendering**: HTML Canvas 2D API
- **Target Platform**: macOS (web-based)

## Design Principles

- Keep code simple and elegant
- Prioritize quick prototype over production features
- Make configuration easy to change in code (not UI)

## Physics Model (Simplified)

- **Collision Detection**: 2D circle overlap (neutron hits uranium nucleus)
- **Fission**: Triggered when neutron overlaps with uranium
- **Particle Types**: Uranium, Xenon, Thermal neutrons, Fast neutrons
- **Neutron Movement**:
  - Neutrons travel in straight lines with constant velocity
  - When fast neutrons hit moderator cells, they reflect off cell boundaries (bounce)
  - Fast neutrons convert to thermal neutrons after reflecting in moderator
  - Thermal neutrons move slower than fast neutrons
  - Reflection follows simple 2D vector reflection (angle of incidence = angle of reflection)
- **Time Step**: 60 fps, ~2 grid movements per second

## Grid Layout

- **Current**: 3x3 grid (simplified for prototyping)
- **Future**: ~20 columns with control rods, fuel assemblies, moderator (like reference image)
- **Components**:
  - Control rods (movable up/down)
  - Fuel assemblies (uranium)
  - Water/moderator
  - Particles visualized with different colors

## User Interactivity

- **Control Rod Logic**: Text input for sensor-based rules (e.g., "up if # of neutrons < 40")
- **Water Pump Logic**: Text input for on/off rules
- **Same logic applies to all rods/pumps** (for now)

## Core Features to Visualize

1. Neutron multiplication/chain reactions
2. Heat generation and removal
3. Xenon poisoning effects
4. Fuel burnup over time
5. Control rod reactivity control

## Architecture

```
src/
├── main.ts          # Entry point, animation loop
├── simulation.ts    # Physics engine, particle system
├── renderer.ts      # Canvas drawing
└── types.ts         # Shared TypeScript types
```

## Development Workflow

- Run `npm run dev` for hot-reload development
- Keep configuration values easy to change in code
- Test iteratively with simple scenarios first

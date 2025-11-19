# RBMK Reactor Simulation

A web-based simulation of an RBMK nuclear reactor, designed to demonstrate the physics and events leading up to the Chernobyl disaster.

**Inspired by:** [The Chernobyl Accident: A Simulation](https://www.youtube.com/watch?v=P3oKNE72EzU)

## Overview

This project simulates the core physics of an RBMK reactor on a 2D grid. It models individual nuclei, neutrons, moderator blocks, control rods, and coolant interactions to recreate the conditions of the 1986 accident.

## Features

*   **Particle-based Simulation:** Models individual neutrons (fast and thermal) and their interactions with fuel (U-235), moderator (graphite), and control rods.
*   **Reactor Physics:**
    *   Fission chain reactions.
    *   Neutron moderation (fast to thermal).
    *   Xenon-135 poisoning and burn-off.
    *   Positive void coefficient (water evaporation increases reactivity).
*   **Control Systems:**
    *   Automatic control rod system with manual override.
    *   Simulation of the "Scram" (AZ-5) button and the fatal graphite-tip design flaw.
*   **Historical Re-enactment:** Step-by-step simulation stages to recreate the timeline of the accident:
    1.  Normal Operation
    2.  Power Reduction
    3.  Xenon Pit (Power Drop)
    4.  Attempted Power Up
    5.  The Test (Pump shut-off)
    6.  The Explosion (AZ-5 Scram)
*   **Real-time Visualization:**
    *   Visual representation of the core grid (fuel, moderator, water, voids).
    *   Live plots for Reactivity (neutron count), Control Rod position, Water level, and Xenon levels.

## Getting Started

### Prerequisites

*   Node.js
*   npm

### Installation

1.  Clone the repository.
2.  Install dependencies:
    ```bash
    npm install
    ```

### Running the Simulation

Start the development server:

```bash
npm run dev
```

Open your browser to the URL shown in the terminal (usually `http://localhost:5173`).

## Simulation Guide

The simulation allows you to progress through the historical events. Watch the **Reactivity Plot** and **Core View** to see how changes in control rods and water flow affect the reactor's stability.

*   **Blue Circles:** Uranium-235 Fuel
*   **Gray Circles:** Depleted Fuel / Non-Uranium
*   **White Dots:** Fast Neutrons
*   **Solid Circles:** Thermal Neutrons
*   **Blue Background:** Water (Coolant)
*   **Red Background:** Hot Water / Steam
*   **Empty/Invisible:** Void (Steam)
*   **Dark Gray:** Control Rods / Xenon

# Simulation Specification: R.B.M.K. Reactor Model

## I. Core Simulation Environment and Data Structures

The simulation should operate on a constrained, two-dimensional grid representing the reactor core, containing approximately **one thousand simulated nuclei**.
![reference implementation](./reference.jpg)

| Entity | Data Properties | Visual Representation |
| :--- | :--- | :--- |
| **Nucleus** | Position, Type (Uranium 235, Non-Uranium, Xenon 135) | **Uranium 235:** Blue circle |
| | | **Non-Uranium (Initial):** Gray circle |
| | | **Xenon 135:** Dark gray color (same as control rods) |
| **Neutron** | Position, Type (Fast or Thermal), Time-to-Live/Decay tracking | **Fast Neutron:** White dot visible inside the neutron circle |
| | | **Thermal Neutron:** Solid circle |
| **Water Block (Coolant)** | Position, Temperature (15-100) | **Cold:** Blue box |
| | | **Hot:** Fades from Blue to Red |
| | | **Void (100C):** Completely gone/invisible |
| **Moderator (Graphite)** | Position | White rod with a gray border |
| **Control Rod** | Position, Insertion Depth | Dark gray color |

## II. Interaction Rules and Physics Modeling

The simulation must model interactions on a per-step basis (representing discrete time units), calculating movement and collision probabilities.

### 1. Fission and Chain Reaction

* **Trigger:** A Uranium 235 nucleus absorbs a thermal neutron.
* **Outcome:**
  * The U-235 nucleus fissions, converting into a Non-Uranium (gray) element.
  * **Three (3)** new neutrons are released. These neutrons are immediately **Fast Neutrons**.
* **Stability Goal:** Maintain the chain reaction such that, on average, each loose neutron hits only a single U-235 nucleus.

### 2. Radioactive Decay and Fuel Maintenance

* **Spontaneous Neutron Emission:** Non-Uranium (gray) nuclei must be given the property to spontaneously release a neutron.
* **Fuel Replacement (Model Specific):** The simulation must have a mechanism to "magically pop in new enriched uranium" (U-235) to replace used (non-uranium) fuel.

### 3. Neutron Speed and Moderation

* **Fast Neutrons:**
  * Initial speed is high (approximated as 5% the speed of light).
  * **Interaction Probability (Fission):** 0% chance of interaction with U-235.
* **Moderator Collision (Graphite):**
  * When a Fast Neutron collides with the Moderator (white rod/gray border), it converts into a **Thermal Neutron** (slow neutron).
* **Thermal Neutrons:**
  * **Interaction Probability (Fission):** 100% interaction chance when touching a U-235 nucleus.
  * Thermal neutrons should fly right through the moderator upon collision.

### 4. Xenon Poisoning and Burn-off

* **Generation:** After a nucleus absorbs a neutron (and undergoes decay/fission/absorption), there must be a chance for it to decay into the isotope **Xenon 135** at a later time.
* **Absorption (Poisoning):** Xenon 135 strongly absorbs neutrons.
* **Burn-off:** Xenon is removed (converted back to a non-poisonous element or decayed) only when it absorbs a neutron.

### 5. Water/Coolant Interaction (Void Coefficient)

* **Heating:** When a neutron is inside a Water Block, it transmits kinetic energy, heating the water.
* **Absorption:** Water has a **low chance** of absorbing a neutron.
* **Evaporation (Void Formation):** When water gets too hot (reaches a high temperature threshold, transitioning to red), it evaporates and becomes a **Void** (disappears).
* **Condensation:** When a Void cools off, it re-condensates and the water block reappears.
* **Positive Void Coefficient Implementation:**
  * The loss of water (void formation) means fewer neutrons are absorbed.
  * The simulation must reflect that the reactivity **increases further** when voids form.

## III. Control Mechanisms and Operational Modes

### 1. Reactivity Measurement

Reactivity must be tracked by counting the **number of neutrons present in the reactor** at any given moment.

### 2. Automatic Control Rod System

The default mode of operation uses an automatic system that controls control rod insertion based on neutron count:

* **Set Point (Default):** 40 neutrons (representing 50% power).
* **Rule 1:** If the neutron count is **under 40**, control rods move **up** (removed).
* **Rule 2:** If the neutron count is **above 40**, control rods are **inserted**.
* **Manual Override:** This automatic control must be togglable (turned off during Event 4).

### 3. Control Rod Design and Scram Flaw

* **Function:** Control rods absorb neutrons, decreasing reactivity.
* **Graphite Tips:** The rods must include **graphite displacers** hanging below the neutron-absorbing material.
  * The graphite tips must be configured such that upon initial, rapid insertion (Scram/AZ-5) into an unstable core, they cause an immediate, unexpected **increase** in the reaction rate (accelerating power) before the main absorber portion enters the core.
  * The simulation must model the control rods getting **stuck** after this initial increase.

## IV. Simulation Stages (Re-enacting the Accident)

The software must allow the operator to simulate the following historical events by adjusting the control parameters (Power Set Point, Control Rod Position, Water Cooling Rate, and Scram initiation) sequentially.

| Event | Control Action/State Transition | Required Simulation Parameters |
| :--- | :--- | :--- |
| **Event 1: Reactor Normal** | Stable running at 50% power. Xenon burned off as quickly as generated. | Automatic control set to 40 active neutrons. Water level stable. Low Xenon. |
| **Event 2: Power Reduction** | Power reduced to 30% for scheduled test. Control rods inserted. Increased water flow cooling. | Automatic control set to 20 active neutrons (30% power). Water flow cooling rate increased (to force rods higher). Xenon begins to build up. |
| **Event 3: Power Drop** | Unexpected power drop to 1% (stall/Xenon pit). Control rods remain trying to reach 20 neutrons. | High Xenon buildup causes neutron count to plummet despite automatic controls trying to raise power. Water flow remains high (no voids). |
| **Event 4: Power Up Attempted** | Safety systems turned off; automatic control turned off. Operators remove nearly all control rods to achieve 7% power. | Automatic control **disabled**. Control rods set to **maximum raised position** (all rods removed). Xenon and water keep the reaction in check. |
| **Event 5: Test Starts** | Reactor stuck at 7%. Operator ignores computer shutdown command. Half the re-circulation pumps switched off. | Control rods remain raised. **Water cooling rate significantly reduced** (to simulate pump shut-off). Water boils away quickly, forming voids. Voids cause Xenon to burn off. This begins the positive feedback loop. |
| **Event 6: Scram (AZ-5)** | Graphite displacers are added to the simulation design (if not already implemented). Operator presses SCRAM. | Immediate, high-speed insertion command for **all control rods**. The graphite tips accelerate the reaction, causing a massive, unexpected power increase. Control rods subsequently become **stuck**. |

## V. Reactivity Plotting and Output

The simulation must include a persistent display showing the history of key reactor states against the sequence of events:

1. **Reactivity Plot:** The measured neutron count (power level).
2. **Control Rod Status Plot:** Percentage of control rods present.
3. **Water Status Plot:** How much water (vs. voids) is present in the reactor.
4. **Xenon Status Plot:** How much Xenon 135 is present.

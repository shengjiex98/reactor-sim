import type {
  GridCell,
  SimulationState,
  Vector2D,
  ParticleType,
  Nucleus,
  NucleusType,
  Rod,
} from "./types";

export class Simulation {
  private state: SimulationState;
  private nextParticleId = 0;
  private nextNucleusId = 0;
  private readonly gridCols = 20;
  private readonly gridRows = 12;
  private readonly cellSize = 30;
  private readonly rodWidth = 8; // Width of control rods and moderators
  private readonly speedFactor = 2 / 60; // 2 grids per second at 60fps
  // Fuel replenishment: probability per second that non-uranium converts to uranium
  private readonly fuelReplenishmentRate = 0.02;
  // Decay: probability per second that non-uranium emits a neutron
  private readonly decayRate = 0.01;
  // Xenon: probability per second that non-uranium decays to xenon
  private readonly xenonDecayRate = 0.005;
  // Water physics
  private readonly neutronHeatingRate = 5.0; // Temperature increase per neutron per second
  private readonly waterCoolingRate = 1.0; // Temperature decrease per second when pump is on
  private readonly ambientCoolingRate = 0.2; // Passive cooling rate
  private readonly evaporationTemp = 110; // Temperature at which water evaporates
  private readonly waterAbsorptionProb = 0.05; // 1% chance per second for neutron absorption

  constructor() {
    this.state = {
      particles: [],
      grid: this.initializeGrid(),
      rods: this.initializeRods(),
      time: 0,
      neutronCount: 0,
      temperature: 0,
      waterPumpActive: true, // Water pump starts on
    };

    // No initial neutrons - only from radioactive decay and fission
  }

  private initializeGrid(): GridCell[] {
    const grid: GridCell[] = [];
    const padding = 50;

    // All cells are water with nuclei
    for (let row = 0; row < this.gridRows; row++) {
      for (let col = 0; col < this.gridCols; col++) {
        const cell: GridCell = {
          type: "water",
          position: {
            x: padding + col * this.cellSize,
            y: padding + row * this.cellSize,
          },
          size: this.cellSize,
          temperature: 20, // Start at room temperature
          hasWater: true, // All cells start with water
        };

        // All cells have nuclei
        cell.nuclei = this.generateNuclei(cell);
        grid.push(cell);
      }
    }

    return grid;
  }

  private initializeRods(): Rod[] {
    const rods: Rod[] = [];
    const padding = 50;

    // Place rods on grid lines (every other column boundary)
    // Pattern: control-rod, moderator, control-rod, moderator, ...
    for (let col = 1; col <= this.gridCols; col += 2) {
      const rodX = padding + col * this.cellSize;
      const isControlRod = col % 4 === 1; // Columns 1, 5, 9, ... are control rods

      rods.push({
        type: isControlRod ? "control-rod" : "moderator",
        position: {
          x: rodX - this.rodWidth / 2,
          y: padding,
        },
        width: this.rodWidth,
        height: isControlRod ? 0.5 : undefined,
      });
    }

    return rods;
  }

  private generateNuclei(cell: GridCell): Nucleus[] {
    const nuclei: Nucleus[] = [];

    // Single nucleus in the center, ~50% of cell size
    const nucleusRadius = cell.size * 0.25; // 50% diameter = 25% radius
    const x = cell.position.x + cell.size / 2;
    const y = cell.position.y + cell.size / 2;

    // 20% uranium-235, 80% non-uranium
    const type: NucleusType =
      Math.random() < 0.2 ? "uranium-235" : "non-uranium";

    nuclei.push({
      id: this.nextNucleusId++,
      type,
      position: { x, y },
      radius: nucleusRadius,
    });

    return nuclei;
  }

  private addParticle(
    type: ParticleType,
    position: Vector2D,
    velocity: Vector2D
  ): void {
    const radius = type === "uranium" ? 8 : type === "xenon" ? 6 : 4;

    this.state.particles.push({
      id: this.nextParticleId++,
      type,
      position: { ...position },
      velocity: { ...velocity },
      radius,
    });
  }

  private getRandomVelocity(): Vector2D {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.5 + Math.random() * 0.5; // Random speed between 0.5 and 1.0
    return {
      x: Math.cos(angle) * speed,
      y: Math.sin(angle) * speed,
    };
  }

  public update(dt: number): void {
    this.state.time += dt;

    // Update particle positions
    for (let i = this.state.particles.length - 1; i >= 0; i--) {
      const particle = this.state.particles[i];

      const speed = this.cellSize * this.speedFactor;
      particle.position.x += particle.velocity.x * speed;
      particle.position.y += particle.velocity.y * speed;

      // Remove escaping particles
      const maxX = 50 + this.gridCols * this.cellSize;
      const maxY = 50 + this.gridRows * this.cellSize;

      if (
        particle.position.x < 50 ||
        particle.position.x > maxX ||
        particle.position.y < 50 ||
        particle.position.y > maxY
      ) {
        this.state.particles.splice(i, 1);
        continue;
      }
    }

    // Collision detection and fission reactions
    this.detectCollisions();

    // Neutron moderation (fast neutrons in moderator/water become thermal)
    this.moderateNeutrons();

    // Fuel replenishment (non-uranium can convert back to uranium)
    this.replenishFuel(dt);

    // Water heating and cooling
    this.updateWaterTemperature(dt);

    // Update neutron count
    this.state.neutronCount = this.state.particles.filter(
      (p) => p.type === "thermal-neutron" || p.type === "fast-neutron"
    ).length;
  }

  private updateWaterTemperature(dt: number): void {
    const absorptionProb = 1 - Math.exp(-this.waterAbsorptionProb * dt);
    const particlesToRemove: number[] = [];
    const padding = 50;

    // Count neutrons per cell (indexed by grid position)
    const neutronCounts = new Map<number, number>();

    // Iterate over particles once and calculate which cell each belongs to
    for (const particle of this.state.particles) {
      const isNeutron = particle.type === 'thermal-neutron' || particle.type === 'fast-neutron';
      if (!isNeutron) continue;

      // Calculate cell indices
      const col = Math.floor((particle.position.x - padding) / this.cellSize);
      const row = Math.floor((particle.position.y - padding) / this.cellSize);

      // Check if particle is within grid bounds
      if (col >= 0 && col < this.gridCols && row >= 0 && row < this.gridRows) {
        const cellIndex = row * this.gridCols + col;
        const cell = this.state.grid[cellIndex];

        if (cell && cell.hasWater) {
          // Increment neutron count for this cell
          neutronCounts.set(cellIndex, (neutronCounts.get(cellIndex) || 0) + 1);

          // Water can absorb neutrons
          if (Math.random() < absorptionProb) {
            particlesToRemove.push(particle.id);
          }
        }
      }
    }

    // Heat water based on neutron counts
    for (const cell of this.state.grid) {
      if (!cell.hasWater) continue;

      const cellIndex = this.state.grid.indexOf(cell);
      const neutronsInCell = neutronCounts.get(cellIndex) || 0;

      // Heat up based on neutron count
      cell.temperature += neutronsInCell * this.neutronHeatingRate * dt;

      // Cooling
      if (this.state.waterPumpActive) {
        cell.temperature -= this.waterCoolingRate * dt;
      } else {
        cell.temperature -= this.ambientCoolingRate * dt;
      }

      // Clamp minimum temperature
      cell.temperature = Math.max(20, cell.temperature);

      // Evaporation
      if (cell.temperature >= this.evaporationTemp) {
        cell.hasWater = false;
        cell.temperature = this.evaporationTemp;
      }

      // Refill water if pump is on and temperature is low
      if (this.state.waterPumpActive && cell.temperature < 50 && !cell.hasWater) {
        cell.hasWater = true;
      }
    }

    // Remove absorbed neutrons
    this.state.particles = this.state.particles.filter(p => !particlesToRemove.includes(p.id));
  }

  private replenishFuel(dt: number): void {
    // Exponential probability: P(conversion in dt) = 1 - e^(-rate * dt)
    const conversionProbability =
      1 - Math.exp(-this.fuelReplenishmentRate * dt);
    const decayProbability = 1 - Math.exp(-this.decayRate * dt);
    const xenonDecayProbability = 1 - Math.exp(-this.xenonDecayRate * dt);

    for (const cell of this.state.grid) {
      if (!cell.nuclei) continue;

      for (const nucleus of cell.nuclei) {
        if (nucleus.type === "non-uranium") {
          // Check if this nucleus decays and emits a neutron
          if (Math.random() < decayProbability) {
            // Emit a fast neutron in a random direction
            this.addParticle(
              "fast-neutron",
              { ...nucleus.position },
              this.getRandomVelocity()
            );
          }

          // Check if this nucleus decays to xenon
          if (Math.random() < xenonDecayProbability) {
            nucleus.type = "xenon-135";
          }

          // Check if this nucleus converts back to uranium (refueling)
          if (Math.random() < conversionProbability) {
            nucleus.type = "uranium-235";
          }
        }
      }
    }
  }

  private moderateNeutrons(): void {
    const padding = 50;
    const gridHeight = this.gridRows * this.cellSize;
    const particlesToRemove: number[] = [];

    for (const particle of this.state.particles) {
      const isNeutron =
        particle.type === "fast-neutron" || particle.type === "thermal-neutron";
      if (!isNeutron) continue;

      // Check if neutron is in a rod
      for (const rod of this.state.rods) {
        // Check if particle is within the rod
        if (
          particle.position.x >= rod.position.x &&
          particle.position.x <= rod.position.x + rod.width &&
          particle.position.y >= padding &&
          particle.position.y <= padding + gridHeight
        ) {
          if (rod.type === "moderator") {
            // Convert fast neutrons to thermal and reflect horizontally
            if (particle.type === "fast-neutron") {
              particle.type = "thermal-neutron";
              // Slow down the neutron
              particle.velocity.x *= -0.5;
              particle.velocity.y *= 0.5;
            }
            break;
          } else if (rod.type === "control-rod") {
            // Control rod absorbs neutrons if inserted at this height
            const rodInsertedHeight =
              rod.height !== undefined
                ? gridHeight * (1 - rod.height)
                : gridHeight / 2;
            if (particle.position.y - padding <= rodInsertedHeight) {
              // Neutron is absorbed
              particlesToRemove.push(particle.id);
              break;
            }
          }
        }
      }
    }

    // Remove absorbed neutrons
    this.state.particles = this.state.particles.filter(
      (p) => !particlesToRemove.includes(p.id)
    );
  }

  private detectCollisions(): void {
    const particlesToAdd: {
      type: ParticleType;
      position: Vector2D;
      velocity: Vector2D;
    }[] = [];
    const particlesToRemove: number[] = [];
    const nucleiToConvert: { cell: GridCell; nucleusId: number; newType: NucleusType }[] = [];

    // Check neutron-nucleus collisions
    for (const particle of this.state.particles) {
      if (particle.type !== "thermal-neutron") continue;

      // Check all cells for nuclei collisions
      for (const cell of this.state.grid) {
        if (!cell.nuclei) continue;

        // Check if particle is in this cell
        if (
          particle.position.x >= cell.position.x &&
          particle.position.x <= cell.position.x + cell.size &&
          particle.position.y >= cell.position.y &&
          particle.position.y <= cell.position.y + cell.size
        ) {
          // Check collision with nuclei
          for (const nucleus of cell.nuclei) {
            const dx = particle.position.x - nucleus.position.x;
            const dy = particle.position.y - nucleus.position.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < particle.radius + nucleus.radius) {
              if (nucleus.type === "uranium-235") {
                // Fission! Convert nucleus to non-uranium and spawn 3 fast neutrons
                nucleiToConvert.push({ cell, nucleusId: nucleus.id, newType: "non-uranium" });
                particlesToRemove.push(particle.id);

                // Spawn 3 fast neutrons in random directions
                for (let i = 0; i < 3; i++) {
                  particlesToAdd.push({
                    type: "fast-neutron",
                    position: { ...nucleus.position },
                    velocity: this.getRandomVelocity(),
                  });
                }
                break;
              } else if (nucleus.type === "xenon-135") {
                // Xenon absorbs thermal neutron and converts back to non-uranium
                nucleiToConvert.push({ cell, nucleusId: nucleus.id, newType: "non-uranium" });
                particlesToRemove.push(particle.id);
                break;
              }
            }
          }
        }
      }
    }

    // Apply changes
    for (const { cell, nucleusId, newType } of nucleiToConvert) {
      if (cell.nuclei) {
        const nucleus = cell.nuclei.find((n) => n.id === nucleusId);
        if (nucleus) {
          nucleus.type = newType;
        }
      }
    }

    this.state.particles = this.state.particles.filter(
      (p) => !particlesToRemove.includes(p.id)
    );

    for (const { type, position, velocity } of particlesToAdd) {
      this.addParticle(type, position, velocity);
    }
  }

  public getState(): SimulationState {
    return this.state;
  }

  public setControlRodHeight(height: number): void {
    for (const rod of this.state.rods) {
      if (rod.type === "control-rod") {
        rod.height = Math.max(0, Math.min(1, height));
      }
    }
  }

  public toggleWaterPump(): void {
    this.state.waterPumpActive = !this.state.waterPumpActive;
  }

  public setWaterPump(active: boolean): void {
    this.state.waterPumpActive = active;
  }
}

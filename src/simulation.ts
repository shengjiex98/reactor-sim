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
  private readonly gridCols = 8;
  private readonly gridRows = 4;
  private readonly cellSize = 60;
  private readonly rodWidth = 8; // Width of control rods and moderators
  private readonly speedFactor = 2 / 60; // 2 grids per second at 60fps
  // Fuel replenishment: probability per second that non-uranium converts to uranium
  private readonly fuelReplenishmentRate = 0.02; // 1% chance per second
  // Decay: probability per second that non-uranium emits a neutron
  private readonly decayRate = 0.02; // 1% chance per second

  constructor() {
    this.state = {
      particles: [],
      grid: this.initializeGrid(),
      rods: this.initializeRods(),
      time: 0,
      neutronCount: 0,
      temperature: 0,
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
    const gridHeight = this.gridRows * this.cellSize;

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

    // 70% uranium-235, 30% non-uranium
    const type: NucleusType =
      Math.random() < 0.7 ? "uranium-235" : "non-uranium";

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
    // Neutrons have a time to live (10 seconds)
    const timeToLive =
      type === "thermal-neutron" || type === "fast-neutron" ? 10 : undefined;

    this.state.particles.push({
      id: this.nextParticleId++,
      type,
      position: { ...position },
      velocity: { ...velocity },
      radius,
      timeToLive,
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

    // Update particle positions and time-to-live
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

      // Update time-to-live for neutrons
      if (particle.timeToLive !== undefined) {
        particle.timeToLive -= dt;
        if (particle.timeToLive <= 0) {
          // Remove decayed neutron
          this.state.particles.splice(i, 1);
        }
      }
    }

    // Collision detection and fission reactions
    this.detectCollisions();

    // Neutron moderation (fast neutrons in moderator/water become thermal)
    this.moderateNeutrons();

    // Fuel replenishment (non-uranium can convert back to uranium)
    this.replenishFuel(dt);

    // Update neutron count
    this.state.neutronCount = this.state.particles.filter(
      (p) => p.type === "thermal-neutron" || p.type === "fast-neutron"
    ).length;
  }

  private replenishFuel(dt: number): void {
    // Exponential probability: P(conversion in dt) = 1 - e^(-rate * dt)
    const conversionProbability =
      1 - Math.exp(-this.fuelReplenishmentRate * dt);
    const decayProbability = 1 - Math.exp(-this.decayRate * dt);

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
            // Moderator reflects neutrons
            // Reflect horizontal velocity (bounce off the rod)
            particle.velocity.x = -particle.velocity.x;

            // Convert fast neutrons to thermal
            if (particle.type === "fast-neutron") {
              particle.type = "thermal-neutron";
              // Slow down the neutron
              particle.velocity.x *= 0.5;
              particle.velocity.y *= 0.5;
            }

            // Move particle out of the rod to prevent getting stuck
            if (particle.velocity.x > 0) {
              particle.position.x = rod.position.x + rod.width + 1;
            } else {
              particle.position.x = rod.position.x - 1;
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
    const nucleiToConvert: { cell: GridCell; nucleusId: number }[] = [];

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
            if (nucleus.type !== "uranium-235") continue;

            const dx = particle.position.x - nucleus.position.x;
            const dy = particle.position.y - nucleus.position.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < particle.radius + nucleus.radius) {
              // Fission! Convert nucleus to non-uranium and spawn 3 fast neutrons
              nucleiToConvert.push({ cell, nucleusId: nucleus.id });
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
            }
          }
        }
      }
    }

    // Apply changes
    for (const { cell, nucleusId } of nucleiToConvert) {
      if (cell.nuclei) {
        const nucleus = cell.nuclei.find((n) => n.id === nucleusId);
        if (nucleus) {
          nucleus.type = "non-uranium";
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
}

import type { GridCell, SimulationState, Vector2D, ParticleType } from './types';

export class Simulation {
  private state: SimulationState;
  private nextParticleId = 0;
  private readonly gridSize = 3;
  private readonly cellSize = 80;
  private readonly speedFactor = 2 / 60; // 2 grids per second at 60fps

  constructor() {
    this.state = {
      particles: [],
      grid: this.initializeGrid(),
      time: 0,
      neutronCount: 0,
      temperature: 0,
    };

    // Start with a few thermal neutrons
    this.addParticle('thermal-neutron', { x: 200, y: 200 }, { x: 0.5, y: 0.3 });
    this.addParticle('thermal-neutron', { x: 150, y: 150 }, { x: -0.3, y: 0.5 });
  }

  private initializeGrid(): GridCell[] {
    const grid: GridCell[] = [];
    const padding = 50;

    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        // Simple 3x3: center is control rod, corners are fuel, rest is water
        let type: 'fuel' | 'control-rod' | 'water' | 'moderator';

        if (row === 1 && col === 1) {
          type = 'control-rod';
        } else if ((row === 0 || row === 2) && (col === 0 || col === 2)) {
          type = 'fuel';
        } else {
          type = 'water';
        }

        grid.push({
          type,
          position: {
            x: padding + col * this.cellSize,
            y: padding + row * this.cellSize,
          },
          size: this.cellSize,
          height: type === 'control-rod' ? 0.5 : undefined,
        });
      }
    }

    return grid;
  }

  private addParticle(type: ParticleType, position: Vector2D, velocity: Vector2D): void {
    const radius = type === 'uranium' ? 8 : type === 'xenon' ? 6 : 4;

    this.state.particles.push({
      id: this.nextParticleId++,
      type,
      position: { ...position },
      velocity: { ...velocity },
      radius,
    });
  }

  public update(dt: number): void {
    this.state.time += dt;

    // Update particle positions
    for (const particle of this.state.particles) {
      const speed = this.cellSize * this.speedFactor;
      particle.position.x += particle.velocity.x * speed;
      particle.position.y += particle.velocity.y * speed;

      // Simple boundary wrapping
      const maxX = 50 + this.gridSize * this.cellSize;
      const maxY = 50 + this.gridSize * this.cellSize;

      if (particle.position.x < 50) particle.position.x = maxX;
      if (particle.position.x > maxX) particle.position.x = 50;
      if (particle.position.y < 50) particle.position.y = maxY;
      if (particle.position.y > maxY) particle.position.y = 50;
    }

    // Update neutron count
    this.state.neutronCount = this.state.particles.filter(
      p => p.type === 'thermal-neutron' || p.type === 'fast-neutron'
    ).length;

    // TODO: Collision detection and fission reactions
  }

  public getState(): SimulationState {
    return this.state;
  }

  public setControlRodHeight(height: number): void {
    for (const cell of this.state.grid) {
      if (cell.type === 'control-rod') {
        cell.height = Math.max(0, Math.min(1, height));
      }
    }
  }
}

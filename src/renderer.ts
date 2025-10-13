import type { SimulationState, Particle, GridCell } from './types';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    this.ctx = ctx;

    // Set canvas size
    this.canvas.width = 350;
    this.canvas.height = 350;
  }

  public render(state: SimulationState): void {
    // Clear canvas
    this.ctx.fillStyle = '#f0f0f0';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw grid
    this.drawGrid(state.grid);

    // Draw particles
    for (const particle of state.particles) {
      this.drawParticle(particle);
    }

    // Draw stats
    this.drawStats(state);
  }

  private drawGrid(grid: GridCell[]): void {
    for (const cell of grid) {
      this.ctx.strokeStyle = '#333';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(cell.position.x, cell.position.y, cell.size, cell.size);

      // Fill based on type
      switch (cell.type) {
        case 'fuel':
          this.ctx.fillStyle = '#ffe0b0';
          break;
        case 'control-rod':
          this.ctx.fillStyle = '#666';
          break;
        case 'water':
          this.ctx.fillStyle = '#d0e8ff';
          break;
        case 'moderator':
          this.ctx.fillStyle = '#e0e0e0';
          break;
      }
      this.ctx.fillRect(cell.position.x, cell.position.y, cell.size, cell.size);

      // Draw control rod height indicator
      if (cell.type === 'control-rod' && cell.height !== undefined) {
        const rodHeight = cell.size * (1 - cell.height);
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(
          cell.position.x,
          cell.position.y,
          cell.size,
          rodHeight
        );
      }
    }
  }

  private drawParticle(particle: Particle): void {
    this.ctx.beginPath();
    this.ctx.arc(
      particle.position.x,
      particle.position.y,
      particle.radius,
      0,
      Math.PI * 2
    );

    // Color based on particle type (from legend)
    switch (particle.type) {
      case 'uranium':
        this.ctx.fillStyle = '#4da6ff'; // Blue
        break;
      case 'xenon':
        this.ctx.fillStyle = '#4d4d4d'; // Dark gray
        break;
      case 'thermal-neutron':
        this.ctx.fillStyle = '#666'; // Gray
        break;
      case 'fast-neutron':
        this.ctx.fillStyle = '#fff'; // White
        this.ctx.strokeStyle = '#666';
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
        break;
    }

    this.ctx.fill();
  }

  private drawStats(state: SimulationState): void {
    this.ctx.fillStyle = '#000';
    this.ctx.font = '14px monospace';
    this.ctx.fillText(`Neutrons: ${state.neutronCount}`, 10, 20);
    this.ctx.fillText(`Time: ${state.time.toFixed(1)}s`, 10, 40);
  }
}

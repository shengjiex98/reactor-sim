import type { SimulationState, Particle, GridCell, Nucleus, Rod } from './types';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;

  private readonly padding = 50;
  private readonly legendHeight = 80;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    this.ctx = ctx;
  }

  private updateCanvasSize(state: SimulationState): void {
    if (state.grid.length === 0) return;

    // Calculate dimensions from grid
    const firstCell = state.grid[0];
    const lastCell = state.grid[state.grid.length - 1];
    const cellSize = firstCell.size;

    const gridWidth = lastCell.position.x + cellSize - firstCell.position.x;
    const gridHeight = lastCell.position.y + cellSize - firstCell.position.y;

    this.canvas.width = gridWidth + 2 * this.padding;
    this.canvas.height = gridHeight + 2 * this.padding + this.legendHeight;
  }

  public render(state: SimulationState): void {
    // Update canvas size based on grid
    this.updateCanvasSize(state);

    // Clear canvas
    this.ctx.fillStyle = '#f0f0f0';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw grid (all water cells)
    this.drawGrid(state.grid);

    // Draw rods on top of grid lines
    this.drawRods(state.rods, state.grid);

    // Draw nuclei in all cells
    for (const cell of state.grid) {
      if (cell.nuclei) {
        this.drawNuclei(cell.nuclei);
      }
    }

    // Draw particles
    for (const particle of state.particles) {
      this.drawParticle(particle);
    }

    // Draw stats
    this.drawStats(state);

    // Draw legend
    this.drawLegend();
  }

  private drawGrid(grid: GridCell[]): void {
    for (const cell of grid) {
      // Color based on temperature and water state
      if (!cell.hasWater) {
        // Void (evaporated) - white
        this.ctx.fillStyle = '#ffffff';
      } else {
        // Interpolate color based on temperature
        // 20°C = light blue, 100°C = light red
        const temp = Math.max(20, Math.min(100, cell.temperature));
        const t = (temp - 20) / 80; // Normalize to 0-1

        // Interpolate from light blue to light red
        const r = Math.round(232 + (255 - 232) * t);
        const g = Math.round(244 - (244 - 100) * t);
        const b = Math.round(255 - (255 - 100) * t);

        this.ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      }

      this.ctx.fillRect(cell.position.x, cell.position.y, cell.size, cell.size);

      // Draw border
      this.ctx.strokeStyle = '#555';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(cell.position.x, cell.position.y, cell.size, cell.size);
    }
  }

  private drawRods(rods: Rod[], grid: GridCell[]): void {
    if (grid.length === 0) return;

    // Calculate grid height from grid cells
    const firstCell = grid[0];
    const lastCell = grid[grid.length - 1];
    const gridHeight = lastCell.position.y + firstCell.size - firstCell.position.y;

    for (const rod of rods) {
      if (rod.type === 'control-rod') {
        // Draw control rod
        const insertedHeight = rod.height !== undefined ? gridHeight * (1 - rod.height) : gridHeight / 2;

        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(
          rod.position.x,
          rod.position.y,
          rod.width,
          insertedHeight
        );
      } else if (rod.type === 'moderator') {
        // Draw moderator (full height) - white fill with black outline
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(
          rod.position.x,
          rod.position.y,
          rod.width,
          gridHeight
        );
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(
          rod.position.x,
          rod.position.y,
          rod.width,
          gridHeight
        );
      }
    }
  }

  private drawNuclei(nuclei: Nucleus[]): void {
    for (const nucleus of nuclei) {
      this.ctx.beginPath();
      this.ctx.arc(
        nucleus.position.x,
        nucleus.position.y,
        nucleus.radius,
        0,
        Math.PI * 2
      );

      // Color based on nucleus type
      if (nucleus.type === 'uranium-235') {
        this.ctx.fillStyle = '#4da6ff'; // Blue
      } else if (nucleus.type === 'xenon-135') {
        this.ctx.fillStyle = '#000000'; // Black
      } else {
        this.ctx.fillStyle = '#cccccc'; // Light gray
      }

      this.ctx.fill();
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
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 1.5;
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

  private drawLegend(): void {
    const legendY = this.canvas.height - 50;
    const iconSize = 16;
    const iconLabelGap = 5;

    this.ctx.font = '12px sans-serif';
    this.ctx.fillStyle = '#000';

    const legendItems = [
      { label: 'Control Rod', color: '#333', shape: 'rect-vertical', width: 6, height: 16 },
      { label: 'Moderator', color: '#ffffff', shape: 'rect-vertical-outline', width: 6, height: 16 },
      { label: 'Water', color: '#e8f4ff', shape: 'rect', size: 16 },
      { label: 'Uranium', color: '#4da6ff', shape: 'circle', size: 6 },
      { label: 'Xenon', color: '#000000', shape: 'circle', size: 6 },
      { label: 'Non-Uranium', color: '#cccccc', shape: 'circle', size: 6 },
      { label: 'Thermal neutron', color: '#666', shape: 'circle', size: 4 },
      { label: 'Fast neutron', color: '#fff', shape: 'circle-outline', size: 4 },
    ];

    // Calculate positions with consistent spacing between items
    let currentX = 20;
    const itemSpacing = 15; // Space between end of one item and start of next

    legendItems.forEach((item) => {
      const iconX = currentX;
      const iconY = legendY;
      const labelX = iconX + iconSize + iconLabelGap;

      // Draw icon
      if (item.shape === 'rect') {
        // Draw square for water
        this.ctx.fillStyle = item.color;
        this.ctx.fillRect(iconX, iconY, item.size || 16, item.size || 16);
        this.ctx.strokeStyle = '#999';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(iconX, iconY, item.size || 16, item.size || 16);
      } else if (item.shape === 'rect-vertical') {
        // Draw vertical narrow rectangle (for rods)
        this.ctx.fillStyle = item.color;
        const width = item.width || 6;
        const height = item.height || 16;
        this.ctx.fillRect(iconX + (iconSize - width) / 2, iconY, width, height);
      } else if (item.shape === 'rect-vertical-outline') {
        // Draw vertical narrow rectangle with outline (for moderator)
        this.ctx.fillStyle = item.color;
        const width = item.width || 6;
        const height = item.height || 16;
        const x = iconX + (iconSize - width) / 2;
        this.ctx.fillRect(x, iconY, width, height);
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 1.5;
        this.ctx.strokeRect(x, iconY, width, height);
      } else if (item.shape === 'circle') {
        // Draw filled circle
        this.ctx.fillStyle = item.color;
        this.ctx.beginPath();
        this.ctx.arc(iconX + iconSize / 2, iconY + iconSize / 2, item.size || 6, 0, Math.PI * 2);
        this.ctx.fill();
      } else if (item.shape === 'circle-outline') {
        // Draw circle outline (fast neutron)
        this.ctx.fillStyle = item.color;
        this.ctx.beginPath();
        this.ctx.arc(iconX + iconSize / 2, iconY + iconSize / 2, item.size || 4, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 1.5;
        this.ctx.stroke();
      }

      // Draw label to the right of icon
      this.ctx.fillStyle = '#000';
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(item.label, labelX, iconY + iconSize / 2);

      // Calculate width of this item and update position for next item
      const labelWidth = this.ctx.measureText(item.label).width;
      currentX += iconSize + iconLabelGap + labelWidth + itemSpacing;
    });

    // Reset text baseline
    this.ctx.textBaseline = 'alphabetic';
  }
}

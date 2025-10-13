import './style.css';
import { Simulation } from './simulation';
import { Renderer } from './renderer';

class App {
  private simulation: Simulation;
  private renderer: Renderer;
  private lastTime = 0;
  private isPaused = false;

  constructor() {
    const canvas = document.getElementById('canvas') as HTMLCanvasElement;
    if (!canvas) throw new Error('Canvas not found');

    this.simulation = new Simulation();
    this.renderer = new Renderer(canvas);

    this.setupControls();
    this.animate(0);
  }

  private setupControls(): void {
    const pauseBtn = document.getElementById('pause-btn') as HTMLButtonElement;
    const resetBtn = document.getElementById('reset-btn') as HTMLButtonElement;
    const rodSlider = document.getElementById('rod-slider') as HTMLInputElement;

    pauseBtn.addEventListener('click', () => {
      this.isPaused = !this.isPaused;
      pauseBtn.textContent = this.isPaused ? 'Resume' : 'Pause';
    });

    resetBtn.addEventListener('click', () => {
      this.simulation = new Simulation();
      this.lastTime = 0;
    });

    rodSlider.addEventListener('input', () => {
      const height = parseFloat(rodSlider.value);
      this.simulation.setControlRodHeight(height);
    });
  }

  private animate(currentTime: number): void {
    requestAnimationFrame((time) => this.animate(time));

    if (this.isPaused) {
      this.lastTime = currentTime;
      return;
    }

    const dt = this.lastTime === 0 ? 0 : (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;

    this.simulation.update(dt);
    this.renderer.render(this.simulation.getState());
  }
}

// Start the app
new App();

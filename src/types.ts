// Core types for the reactor simulation

export interface Vector2D {
  x: number;
  y: number;
}

export type ParticleType = 'uranium' | 'xenon' | 'thermal-neutron' | 'fast-neutron';

export interface Particle {
  id: number;
  type: ParticleType;
  position: Vector2D;
  velocity: Vector2D;
  radius: number;
}

export type CellType = 'fuel' | 'control-rod' | 'water' | 'moderator';

export interface GridCell {
  type: CellType;
  position: Vector2D;
  size: number;
  // Control rod specific
  height?: number; // 0 = fully down, 1 = fully up
}

export interface SimulationState {
  particles: Particle[];
  grid: GridCell[];
  time: number;
  neutronCount: number;
  temperature: number;
}

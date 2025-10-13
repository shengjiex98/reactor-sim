// Core types for the reactor simulation

export interface Vector2D {
  x: number;
  y: number;
}

export type ParticleType = 'uranium' | 'xenon' | 'thermal-neutron' | 'fast-neutron';
export type NucleusType = 'uranium-235' | 'non-uranium';

export interface Particle {
  id: number;
  type: ParticleType;
  position: Vector2D;
  velocity: Vector2D;
  radius: number;
  timeToLive?: number; // For neutrons (seconds before decay)
}

export interface Nucleus {
  id: number;
  type: NucleusType;
  position: Vector2D;
  radius: number;
}

export type CellType = 'water';
export type RodType = 'control-rod' | 'moderator';

export interface GridCell {
  type: CellType;
  position: Vector2D;
  size: number;
  nuclei?: Nucleus[]; // All cells have nuclei
}

export interface Rod {
  type: RodType;
  position: Vector2D;
  width: number;
  height?: number; // For control rods: 0 = fully down, 1 = fully up
}

export interface SimulationState {
  particles: Particle[];
  grid: GridCell[];
  rods: Rod[];
  time: number;
  neutronCount: number;
  temperature: number;
}

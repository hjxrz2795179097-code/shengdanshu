
export interface OrnamentData {
  id: number;
  position: [number, number, number];
  scatterPosition: [number, number, number];
  color: string;
  type: 'sphere' | 'diamond' | 'star';
  materialType: 'gold' | 'velvet' | 'glass'; // New field for specific material look
  scale: number;
}

export interface WishState {
  isLoading: boolean;
  text: string | null;
  error: string | null;
}

export interface TreeConfig {
  height: number;
  layers: number;
  baseRadius: number;
}

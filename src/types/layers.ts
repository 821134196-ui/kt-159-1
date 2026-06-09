import type { BaseStroke } from './canvas';

export interface Layer {
  id: string;
  name: string;
  opacity: number;
  visible: boolean;
  locked: boolean;
  order: number;
  strokes: BaseStroke[];
}

export interface ScrollStore {
  progress: number;
  velocity: number;
  targetY: number;
}

export const scrollStore: ScrollStore = {
  progress: 0,
  velocity: 0,
  targetY: 0,
};

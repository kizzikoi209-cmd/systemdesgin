export interface LeadBubbleSample {
  x: number;
  y: number;
  edgeId: string;
  routeLabel: string;
  dist: number;
  isInFlight: boolean;
  winStart: number;
}

export type EdgeAnimatorFn = (rawT: number, followStep: boolean, leadEdgeId: string | null) => LeadBubbleSample | null;

export interface CanvasTimelineController {
  rawT: number;
  elapsedMs: number;
  durationMs: number;
  manualOneShotUntil: number;
  stepAdvancing: boolean;
  edgeLengths: Map<string, number>;
  animators: Map<string, EdgeAnimatorFn>;
  activeEdgeMeta: Map<
    string,
    {
      activeIndex: number;
      activeCount: number;
      routeLabel: string;
    }
  >;
}

export function createCanvasTimelineController(): CanvasTimelineController {
  return {
    rawT: 0,
    elapsedMs: 0,
    durationMs: 4200,
    manualOneShotUntil: 0,
    stepAdvancing: false,
    edgeLengths: new Map(),
    animators: new Map(),
    activeEdgeMeta: new Map(),
  };
}

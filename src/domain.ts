export interface Camera {
  id: number;
  x: number;
  y: number;
  z: number;
  kappa: number;
  phi: number;
  omega: number;
  focal: number;
  strip?: number;
}

export interface ObjectPoint {
  id: number;
  x: number;
  y: number;
  z: number;
}

export interface ImageObservation {
  image: number;
  point: number;
  x: number;
  y: number;
}

export interface BundleAdjustmentInput {
  cameras: Camera[];
  controls: ObjectPoint[];
  ties: ObjectPoint[];
  observations: ImageObservation[];
}

export interface BundleAdjustmentResult {
  orientations: number[][];
  orientationSigmas: number[][];
  tieResults: number[][];
  adjustedObservations: number[][];
  sigma0: number;
  iterations: number;
}

import type { BundleAdjustmentInput, BundleAdjustmentResult, ObjectPoint } from "./domain.ts";

type Matrix = Float64Array[];

type PreparedObservation =
  | {
      kind: "control";
      image: number;
      pointId: number;
      x: number;
      y: number;
      cameraIndex: number;
      point: ObjectPoint;
    }
  | {
      kind: "tie";
      image: number;
      pointId: number;
      x: number;
      y: number;
      cameraIndex: number;
      tieIndex: number;
    };

function solveBundleAdjustment(data: BundleAdjustmentInput): BundleAdjustmentResult {
  const cameraCount = data.cameras.length;
  const tieCount = data.ties.length;
  const equationCount = data.observations.length * 2;
  const orientationUnknownCount = cameraCount * 6;
  const unknownCount = orientationUnknownCount + tieCount * 3;

  if (!cameraCount || !data.controls.length || !tieCount || !data.observations.length) {
    throw new Error("Für die Ausgleichung werden Bilder, Passpunkte, UPunkte und Bildkoordinaten benötigt.");
  }
  if (equationCount <= unknownCount) {
    throw new Error(`Zu wenige Gleichungen: ${equationCount} Gleichungen für ${unknownCount} Unbekannte.`);
  }

  const assertUniqueIds = (rows: { id: number }[], group: string): void => {
    const ids = rows.map(row => row.id);
    if (ids.some(id => !Number.isInteger(id)) || new Set(ids).size !== ids.length) {
      throw new Error(`${group}: Punkt- und Bildnummern müssen ganzzahlig und eindeutig sein.`);
    }
  };
  assertUniqueIds(data.cameras, "Bilder");
  assertUniqueIds(data.controls, "PassPunkte");
  assertUniqueIds(data.ties, "UPunkte");

  const camerasById = new Map(data.cameras.map((camera, index) => [camera.id, index]));
  const controlsById = new Map(data.controls.map(point => [point.id, point]));
  const tiesById = new Map(data.ties.map((point, index) => [point.id, index]));
  const observedControls = new Set<number>();
  const observedTies = new Set<number>();
  const observations: PreparedObservation[] = data.observations.map(observation => {
    const cameraIndex = camerasById.get(observation.image);
    if (!Number.isInteger(observation.image) || cameraIndex === undefined) {
      throw new Error(`Bildkoordinaten enthalten Bild ${observation.image}, das nicht in Bilder.txt vorhanden ist.`);
    }
    if (!Number.isInteger(observation.point)) {
      throw new Error(`Punktnummer ${observation.point} ist keine ganze Zahl.`);
    }
    const control = controlsById.get(observation.point);
    const tieIndex = tiesById.get(observation.point);
    if (control) {
      observedControls.add(observation.point);
      return { ...observation, kind: "control", cameraIndex, pointId: observation.point, point: control };
    }
    if (tieIndex !== undefined) {
      observedTies.add(observation.point);
      return { ...observation, kind: "tie", cameraIndex, pointId: observation.point, tieIndex };
    }
    throw new Error(`Punkt ${observation.point} aus Bildkoordinaten fehlt in PassPunkte.txt und UPunkte.txt.`);
  });

  if (observedControls.size !== data.controls.length || observedTies.size !== data.ties.length) {
    throw new Error("Jeder Passpunkt und Übertragungspunkt muss mindestens einmal in Bildkoordinaten vorkommen.");
  }
  if (data.cameras.some((camera, index) => camera.id !== index + 1)) {
    throw new Error("Bildnummern müssen wie im Java-Rechenkern fortlaufend bei 1 beginnen.");
  }
  if (data.controls.some(point => point.id < 1 || point.id >= 1000) || data.ties.some(point => point.id < 1000)) {
    throw new Error("Passpunktnummern müssen unter 1000 und Übertragungspunktnummern ab 1000 liegen.");
  }

  const parameters: number[] = [];
  for (const camera of data.cameras) {
    parameters.push(camera.x, camera.y, camera.z, camera.kappa, camera.phi, camera.omega);
  }
  for (const point of data.ties) parameters.push(point.x, point.y, point.z);

  const predict = (values: ArrayLike<number>): Float64Array => {
    const cameraStates = data.cameras.map((camera, index) => {
      const offset = index * 6;
      return {
        ...camera,
        x: values[offset],
        y: values[offset + 1],
        z: values[offset + 2],
        kappa: values[offset + 3],
        phi: values[offset + 4],
        omega: values[offset + 5]
      };
    });
    const tieStates = data.ties.map((_, index) => {
      const offset = orientationUnknownCount + index * 3;
      return { x: values[offset], y: values[offset + 1], z: values[offset + 2] };
    });
    const predictions = new Float64Array(equationCount);

    observations.forEach((observation, index) => {
      const camera = cameraStates[observation.cameraIndex];
      const point = observation.kind === "control"
        ? observation.point
        : tieStates[observation.tieIndex];
      const dx = point.x - camera.x;
      const dy = point.y - camera.y;
      const dz = point.z - camera.z;
      const { kappa, phi, omega } = camera;
      const ck = Math.cos(kappa);
      const sk = Math.sin(kappa);
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      const co = Math.cos(omega);
      const so = Math.sin(omega);
      const r = ck * cp * dx + (ck * sp * so + sk * co) * dy + (-ck * sp * co + sk * so) * dz;
      const s = -sk * cp * dx + (-sk * sp * so + ck * co) * dy + (sk * sp * co + ck * so) * dz;
      const t = sp * dx - cp * so * dy + cp * co * dz;
      if (!Number.isFinite(t) || Math.abs(t) < 1e-12) {
        throw new Error(`Bild ${observation.image}, Punkt ${observation.pointId}: ungültiger Projektionsnenner.`);
      }
      predictions[index * 2] = camera.focal * r / t;
      predictions[index * 2 + 1] = camera.focal * s / t;
    });
    return predictions;
  };

  const observed = new Float64Array(equationCount);
  observations.forEach((observation, index) => {
    observed[index * 2] = observation.x;
    observed[index * 2 + 1] = observation.y;
  });

  const evaluate = (values: ArrayLike<number>) => {
    const predictions = predict(values);
    const residual = Float64Array.from(observed, (value, index) => value - predictions[index]);
    const objective = residual.reduce((sum, value) => sum + value * value, 0);
    if (!Number.isFinite(objective)) throw new Error("Die Ausgleichung ergab keine endliche Zielfunktion.");
    return { predictions, residual, objective };
  };

  const linearize = (values: ArrayLike<number>): Matrix => {
    const design = Array.from({ length: equationCount }, () => new Float64Array(unknownCount));
    for (let col = 0; col < unknownCount; col++) {
      const angleParameter = col < orientationUnknownCount && col % 6 >= 3;
      const step = angleParameter ? 1e-6 : 1e-3;
      const plusParameters = Float64Array.from(values);
      const minusParameters = Float64Array.from(values);
      plusParameters[col] += step;
      minusParameters[col] -= step;
      const plus = predict(plusParameters);
      const minus = predict(minusParameters);
      for (let row = 0; row < equationCount; row++) {
        design[row][col] = (plus[row] - minus[row]) / (2 * step);
      }
    }
    return design;
  };

  const solveLeastSquares = (
    design: Matrix,
    right: Float64Array,
    includeCovariance = false,
  ): { corrections: Float64Array; covarianceDiagonal: Float64Array | undefined } => {
    const rowCount = design.length;
    const columnCount = design[0].length;
    const columnScales = new Float64Array(columnCount);
    for (let col = 0; col < columnCount; col++) {
      let norm = 0;
      for (let row = 0; row < rowCount; row++) norm = Math.hypot(norm, design[row][col]);
      if (!Number.isFinite(norm) || norm === 0) {
        throw new Error("Die Designmatrix enthält einen unbeobachtbaren Parameterblock.");
      }
      columnScales[col] = norm;
    }

    const matrix = Array.from({ length: rowCount }, () => new Float64Array(columnCount));
    const transformedRight = Float64Array.from(right);
    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < columnCount; col++) matrix[row][col] = design[row][col] / columnScales[col];
    }

    const permutation = Array.from({ length: columnCount }, (_, index) => index);
    let firstPivot = 0;
    for (let pivotIndex = 0; pivotIndex < columnCount; pivotIndex++) {
      let selectedColumn = pivotIndex;
      let largestNorm = 0;
      for (let col = pivotIndex; col < columnCount; col++) {
        let norm = 0;
        for (let row = pivotIndex; row < matrix.length; row++) norm = Math.hypot(norm, matrix[row][col]);
        if (norm > largestNorm) {
          largestNorm = norm;
          selectedColumn = col;
        }
      }
      if (pivotIndex === 0) firstPivot = largestNorm;
      if (!Number.isFinite(largestNorm) || largestNorm <= firstPivot * 1e-12) {
        throw new Error("Die Designmatrix ist rangdefizient. Prüfen Sie Bildüberlappung und Passpunktverteilung.");
      }
      if (selectedColumn !== pivotIndex) {
        for (const row of matrix) [row[pivotIndex], row[selectedColumn]] = [row[selectedColumn], row[pivotIndex]];
        [columnScales[pivotIndex], columnScales[selectedColumn]] = [columnScales[selectedColumn], columnScales[pivotIndex]];
        [permutation[pivotIndex], permutation[selectedColumn]] = [permutation[selectedColumn], permutation[pivotIndex]];
      }

      const diagonal = matrix[pivotIndex][pivotIndex] >= 0 ? -largestNorm : largestNorm;
      const reflector = new Float64Array(matrix.length - pivotIndex);
      for (let row = pivotIndex; row < matrix.length; row++) reflector[row - pivotIndex] = matrix[row][pivotIndex];
      reflector[0] -= diagonal;
      let reflectorNormSquared = 0;
      for (const value of reflector) reflectorNormSquared += value * value;
      if (reflectorNormSquared === 0) throw new Error("Die QR-Zerlegung ist numerisch singulär.");

      const factor = 2 / reflectorNormSquared;
      for (let col = pivotIndex + 1; col < columnCount; col++) {
        let dot = 0;
        for (let row = pivotIndex; row < matrix.length; row++) dot += reflector[row - pivotIndex] * matrix[row][col];
        for (let row = pivotIndex; row < matrix.length; row++) matrix[row][col] -= factor * reflector[row - pivotIndex] * dot;
      }
      let rightDot = 0;
      for (let row = pivotIndex; row < matrix.length; row++) rightDot += reflector[row - pivotIndex] * transformedRight[row];
      for (let row = pivotIndex; row < matrix.length; row++) transformedRight[row] -= factor * reflector[row - pivotIndex] * rightDot;
      matrix[pivotIndex][pivotIndex] = diagonal;
      for (let row = pivotIndex + 1; row < matrix.length; row++) matrix[row][pivotIndex] = 0;
    }

    const permutedSolution = new Float64Array(columnCount);
    for (let row = columnCount - 1; row >= 0; row--) {
      let value = transformedRight[row];
      for (let col = row + 1; col < columnCount; col++) value -= matrix[row][col] * permutedSolution[col];
      permutedSolution[row] = value / matrix[row][row];
    }
    const corrections = new Float64Array(columnCount);
    for (let col = 0; col < columnCount; col++) {
      corrections[permutation[col]] = permutedSolution[col] / columnScales[col];
    }

    let covarianceDiagonal: Float64Array | undefined;
    if (includeCovariance) {
      const inverseR = Array.from({ length: columnCount }, () => new Float64Array(columnCount));
      for (let col = 0; col < columnCount; col++) {
        for (let row = columnCount - 1; row >= 0; row--) {
          let value = row === col ? 1 : 0;
          for (let inner = row + 1; inner < columnCount; inner++) value -= matrix[row][inner] * inverseR[inner][col];
          inverseR[row][col] = value / matrix[row][row];
        }
      }
      covarianceDiagonal = new Float64Array(columnCount);
      for (let row = 0; row < columnCount; row++) {
        let varianceFactor = 0;
        for (let col = 0; col < columnCount; col++) varianceFactor += inverseR[row][col] ** 2;
        const originalColumn = permutation[row];
        covarianceDiagonal[originalColumn] = varianceFactor / columnScales[row] ** 2;
      }
    }
    return { corrections, covarianceDiagonal };
  };

  const degreesOfFreedom = equationCount - unknownCount;
  const sigma0RelativeTolerance = 2e-5;
  let iterationCount = 0;
  let current = evaluate(parameters);
  let previousSigma0: number | undefined;

  for (let iteration = 0; iteration < 50; iteration++) {
    const design = linearize(parameters);
    const solution = solveLeastSquares(design, current.residual);
    const candidate = parameters.map((value, index) => value + solution.corrections[index]);
    const candidateState = evaluate(candidate);
    const candidateSigma0 = Math.sqrt(candidateState.objective / degreesOfFreedom);
    if (!Number.isFinite(candidateSigma0)) throw new Error("Die Ausgleichung ergab keine endliche Standardabweichung.");

    if (previousSigma0 !== undefined && candidateSigma0 > previousSigma0) break;

    const converged = previousSigma0 !== undefined
      && Math.abs(candidateSigma0 - previousSigma0) <= sigma0RelativeTolerance * previousSigma0;
    parameters.splice(0, parameters.length, ...candidate);
    current = candidateState;
    if (converged) break;
    iterationCount++;
    previousSigma0 = candidateSigma0;
    if (iteration === 49) throw new Error("Die Ausgleichung konvergiert nicht innerhalb von 50 Iterationen.");
  }

  const finalDesign = linearize(parameters);
  const covariance = solveLeastSquares(finalDesign, current.residual, true).covarianceDiagonal;
  if (!covariance) throw new Error("Die Kovarianzmatrix konnte nicht bestimmt werden.");
  const sigma0 = Math.sqrt(current.objective / degreesOfFreedom);
  if (!Number.isFinite(sigma0)) throw new Error("Die Ausgleichung ergab keine endliche Standardabweichung.");
  const standardDeviation = (index: number): number => sigma0 * Math.sqrt(covariance[index]);
  const roundSignificant = (value: number, digits: number): number => Number(value.toPrecision(digits));
  const degrees = 180 / Math.PI;

  const orientations = data.cameras.map((camera, index) => {
    const offset = index * 6;
    return [
      camera.id,
      roundSignificant(parameters[offset], 3),
      roundSignificant(parameters[offset + 1], 3),
      roundSignificant(parameters[offset + 2], 3),
      roundSignificant(parameters[offset + 3] * degrees, 8),
      roundSignificant(parameters[offset + 4] * degrees, 8),
      roundSignificant(parameters[offset + 5] * degrees, 8)
    ];
  });
  const orientationSigmas = data.cameras.map((camera, index) => {
    const offset = index * 6;
    return [
      camera.id,
      roundSignificant(standardDeviation(offset), 3),
      roundSignificant(standardDeviation(offset + 1), 3),
      roundSignificant(standardDeviation(offset + 2), 3),
      roundSignificant(standardDeviation(offset + 3) * degrees, 8),
      roundSignificant(standardDeviation(offset + 4) * degrees, 8),
      roundSignificant(standardDeviation(offset + 5) * degrees, 8)
    ];
  });
  const tieResults = data.ties.map((point, index) => {
    const offset = orientationUnknownCount + index * 3;
    return [
      point.id,
      roundSignificant(parameters[offset], 3),
      roundSignificant(parameters[offset + 1], 3),
      roundSignificant(parameters[offset + 2], 3),
      roundSignificant(standardDeviation(offset), 3),
      roundSignificant(standardDeviation(offset + 1), 3),
      roundSignificant(standardDeviation(offset + 2), 3)
    ];
  });
  const adjustedObservations = observations.map((observation, index) => [
    observation.image,
    observation.pointId,
    roundSignificant(current.predictions[index * 2], 3),
    roundSignificant(current.predictions[index * 2 + 1], 3)
  ]);

  return { orientations, orientationSigmas, tieResults, adjustedObservations, sigma0, iterations: iterationCount };
}

export { solveBundleAdjustment };

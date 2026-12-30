import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { solveBundleAdjustment } from "../src/solver";
import type { BundleAdjustmentInput } from "../src/domain";

function readRows(fileName: string): number[][] {
  const contents = readFileSync(resolve(process.cwd(), "Muster", fileName), "utf8").trim();
  return contents.split(/\r?\n/).map((line) => line.trim().split(/\s+/).map(Number));
}

function readJavaRows(fileName: string, startMarker: string, endMarker?: string): string[][] {
  const lines = readFileSync(resolve(process.cwd(), "Ergebnisse", fileName), "utf8").split(/\r?\n/);
  const normalizedStart = startMarker.toLocaleLowerCase("de");
  const start = lines.findIndex((line) => line.trim().toLocaleLowerCase("de").includes(normalizedStart));
  if (start < 0) throw new Error(`${fileName}: Java-Referenzabschnitt "${startMarker}" fehlt.`);

  const normalizedEnd = endMarker?.toLocaleLowerCase("de");
  const end = normalizedEnd
    ? lines.findIndex((line, index) => index > start && line.trim().toLocaleLowerCase("de").includes(normalizedEnd))
    : lines.length;
  if (end < 0) throw new Error(`${fileName}: Java-Referenzabschnitt "${endMarker}" fehlt.`);

  return lines
    .slice(start + 1, end)
    .map((line) => line.trim())
    .filter((line) => /^[+-]?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?(?:\s+[+-]?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?)+$/.test(line))
    .map((line) => line.split(/\s+/));
}

function roundingTolerance(referenceValue: string): number {
  const [mantissa, exponent = "0"] = referenceValue.toLowerCase().split("e");
  const decimalPlaces = mantissa.split(".")[1]?.length ?? 0;
  return 10 ** (Number(exponent) - decimalPlaces);
}

function expectRowsMatchJava(
  actualRows: number[][],
  javaRows: string[][],
  relativeTolerance = 0,
): void {
  expect(actualRows).toHaveLength(javaRows.length);
  for (const [rowIndex, actualRow] of actualRows.entries()) {
    expect(actualRow).toHaveLength(javaRows[rowIndex].length);
    for (const [columnIndex, actualValue] of actualRow.entries()) {
      const expectedToken = javaRows[rowIndex][columnIndex];
      const tolerance = roundingTolerance(expectedToken);
      const expectedValue = Number(expectedToken);
      expect(
        Math.abs(actualValue - expectedValue),
        `Java table row ${rowIndex + 1}, column ${columnIndex + 1}: ${actualValue} vs ${expectedToken}`,
      ).toBeLessThanOrEqual(Math.max(tolerance, Math.abs(expectedValue) * relativeTolerance) + Number.EPSILON);
    }
  }
}

describe("solveBundleAdjustment input validation", () => {
  it("rejects an empty project with a localized, actionable error", () => {
    const emptyProject: BundleAdjustmentInput = {
      cameras: [],
      controls: [],
      ties: [],
      observations: [],
    };

    expect(() => solveBundleAdjustment(emptyProject)).toThrow(
      "Für die Ausgleichung werden Bilder, Passpunkte, UPunkte und Bildkoordinaten benötigt.",
    );
  });

  it("rejects underdetermined networks before attempting matrix operations", () => {
    const underdeterminedProject: BundleAdjustmentInput = {
      cameras: [{ id: 1, x: 0, y: 0, z: 1, kappa: 0, phi: 0, omega: 0, focal: -120 }],
      controls: [{ id: 1, x: 0, y: 0, z: 0 }],
      ties: [{ id: 1000, x: 1, y: 1, z: 0 }],
      observations: [{ image: 1, point: 1, x: 0, y: 0 }],
    };

    expect(() => solveBundleAdjustment(underdeterminedProject)).toThrow(
      "Zu wenige Gleichungen: 2 Gleichungen für 9 Unbekannte.",
    );
  });
});

describe("solveBundleAdjustment Java reference dataset", () => {
  it("matches the Java result tables within their printed precision", () => {
    const radiansPerDegree = Math.PI / 180;
    const [cameraRows, controlRows, tieRows, observationRows] = [
      readRows("Bilder.txt"),
      readRows("PassPunkte.txt"),
      readRows("UPunkte.txt"),
      readRows("Bildkoordinaten.txt"),
    ];
    const input: BundleAdjustmentInput = {
      cameras: cameraRows.map(([id, x, y, z, kappa, phi, omega, focal]) => ({
        id,
        x,
        y,
        z,
        kappa: kappa * radiansPerDegree,
        phi: phi * radiansPerDegree,
        omega: omega * radiansPerDegree,
        focal,
      })),
      controls: controlRows.map(([id, x, y, z]) => ({ id, x, y, z })),
      ties: tieRows.map(([id, x, y, z]) => ({ id, x, y, z })),
      observations: observationRows.map(([image, point, x, y]) => ({ image, point, x, y })),
    };

    const result = solveBundleAdjustment(input);
    const javaOrientations = readJavaRows("ausgeglichene_Unbekannte.txt", "äußere Orientierung", "Übertragungspunkte");
    const javaTieCoordinates = readJavaRows("ausgeglichene_Unbekannte.txt", "Übertragungspunkte");
    const javaAdjustedObservations = readJavaRows("weitere_Parameter.txt", "Ausgeglichene Messwerte", "Punktlagestandardabweichung");
    const javaOrientationSigmas = readJavaRows("weitere_Parameter.txt", "Bilder", "Übertragungspunkte");
    const javaTieSigmas = readJavaRows("weitere_Parameter.txt", "Übertragungspunkte", "Insgesamt wurden");
    const javaSigma0 = readFileSync(resolve(process.cwd(), "Ergebnisse", "weitere_Parameter.txt"), "utf8")
      .match(/Punktlagestandardabweichung der Beobachtungen \[mm\]:\s*([0-9.E+-]+)/)?.[1];
    const javaIterations = readFileSync(resolve(process.cwd(), "Ergebnisse", "weitere_Parameter.txt"), "utf8")
      .match(/Insgesamt wurden\s+(\d+)\s+Iterationen durchgeführt\./)?.[1];
    if (!javaSigma0 || !javaIterations) throw new Error("Java-Referenzdatei enthält keine σ₀- oder Iterationsangabe.");

    expect(result.sigma0).toBeCloseTo(Number(javaSigma0), 10);
    expect(result.iterations).toBe(Number(javaIterations));
    expectRowsMatchJava(result.orientations, javaOrientations);
    expectRowsMatchJava(result.orientationSigmas, javaOrientationSigmas, 1e-6);
    expectRowsMatchJava(result.tieResults.map((row) => row.slice(0, 4)), javaTieCoordinates);
    expectRowsMatchJava(
      result.tieResults.map((row) => [row[0], ...row.slice(4)]),
      javaTieSigmas,
      1e-6,
    );
    expectRowsMatchJava(result.adjustedObservations, javaAdjustedObservations);
  });
});

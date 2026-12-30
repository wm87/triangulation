import { solveBundleAdjustment } from "./src/solver.ts";

const initialData = {
  cameras: [
    { id: 1, x: 4205, y: 3200, z: 800, kappa: 0, phi: 0, omega: 0, focal: -120.013 },
    { id: 2, x: 4365, y: 3200, z: 800, kappa: 0, phi: 0, omega: 0, focal: -120.013 },
    { id: 3, x: 4525, y: 3200, z: 800, kappa: 0, phi: 0, omega: 0, focal: -120.013 },
    { id: 4, x: 4685, y: 3200, z: 800, kappa: 0, phi: 0, omega: 0, focal: -120.013 },
    { id: 5, x: 4845, y: 3200, z: 800, kappa: 0, phi: 0, omega: 0, focal: -120.013 }
  ],
  controls: [
    { id: 1, x: 4206.258, y: 3385.68, z: 200.139 },
    { id: 2, x: 4200.57, y: 3010.597, z: 195.667 },
    { id: 3, x: 4525.226, y: 3205.89, z: 220.687 },
    { id: 4, x: 4845.226, y: 3389.64, z: 196.268 },
    { id: 5, x: 4848.488, y: 3008.56, z: 203.256 }
  ],
  ties: [
    { id: 1000, x: 4365, y: 3380, z: 200 }, { id: 1001, x: 4365, y: 3200, z: 215 },
    { id: 1002, x: 4365, y: 3010, z: 200 }, { id: 1003, x: 4525, y: 3385, z: 195 },
    { id: 1004, x: 4525, y: 3010, z: 200 }, { id: 1005, x: 4685, y: 3380, z: 200 },
    { id: 1006, x: 4685, y: 3205, z: 220 }, { id: 1007, x: 4685, y: 3010, z: 200 }
  ],
  observations: [
    [1,1,.316,36.395],[1,2,-1.164,-38.261],[1,1000,32.093,35.72],[1,1001,32.245,-.531],[1,1002,32.27,-38.776],
    [2,1,-31.868,36.659],[2,2,-33.305,-38.313],[2,3,33.007,.252],[2,1000,-.012,35.932],[2,1001,-.79,-.484],[2,1002,.016,-38.884],[2,1003,31.979,35.731],[2,1004,31.948,-38.91],
    [3,3,.28,.959],[3,1000,-31.808,36.089],[3,1001,-33.058,-.117],[3,1002,-31.037,-38.293],[3,1003,.292,36.227],[3,1004,.63,-38.011],[3,1005,31.929,36.281],[3,1006,32.741,.607],[3,1007,31.944,-38.015],
    [4,3,-32.781,1.01],[4,4,31.993,37.573],[4,5,33.239,-38.593],[4,1003,-31.311,36.305],[4,1004,-31.478,-37.97],[4,1005,.121,36.308],[4,1006,-.247,.599],[4,1007,.003,-38.036],
    [5,4,.334,37.34],[5,5,1.157,-38.837],[5,1005,-31.724,36.069],[5,1006,-33.17,.31],[5,1007,-31.772,-38.278]
  ].map(([image, point, x, y]) => ({ image, point, x, y }))
};

const data = structuredClone(initialData);
data.orientations = [];
data.orientationSigmas = [];
data.tieResults = [];
data.adjustedObservations = [];
const inputKinds = ["cameras", "controls", "ties", "observations"];
const inputFileNames = {
  cameras: "Bilder.txt",
  controls: "PassPunkte.txt",
  ties: "UPunkte.txt",
  observations: "Bildkoordinaten.txt"
};
const customInputKinds = new Set();
const numberFormat = new Intl.NumberFormat("de-DE", { useGrouping: false, maximumSignificantDigits: 7 });
const observationCount = document.querySelector("#metric-observations");
let hasCalculated = false;
let resultsStale = false;
let activeExample = 1;

function projectPoint(camera, point) {
  const dx = point.x - camera.x;
  const dy = point.y - camera.y;
  const dz = point.z - camera.z;
  const { kappa, phi, omega } = camera;
  const ck = Math.cos(kappa), sk = Math.sin(kappa);
  const cp = Math.cos(phi), sp = Math.sin(phi);
  const co = Math.cos(omega), so = Math.sin(omega);
  const r = ck * cp * dx + (ck * sp * so + sk * co) * dy + (-ck * sp * co + sk * so) * dz;
  const s = -sk * cp * dx + (-sk * sp * so + ck * co) * dy + (sk * sp * co + ck * so) * dz;
  const t = sp * dx - cp * so * dy + cp * co * dz;
  return { x: camera.focal * r / t, y: camera.focal * s / t };
}

function createSyntheticExample(stripCount, tieCount, controlPoints, initialErrorScale = 1) {
  const cameras = [];
  const truthCameras = [];
  for (let strip = 0; strip < stripCount; strip++) {
    for (let station = 0; station < 4; station++) {
      const id = strip * 4 + station + 1;
      const truth = {
        id,
        strip: strip + 1,
        x: 4200 + station * 180,
        y: (stripCount === 2 ? 3000 : 2900) + strip * (stripCount === 2 ? 250 : 300),
        z: 860 + 7 * Math.sin(id),
        kappa: 0.0012 * Math.sin(id * 0.7),
        phi: 0.001 * Math.cos(id * 0.5),
        omega: 0.0013 * Math.sin(id * 0.4),
        focal: -120.013
      };
      truthCameras.push(truth);
      cameras.push({
        ...truth,
        x: truth.x + initialErrorScale * 1.8 * Math.sin(id * 1.2),
        y: truth.y + initialErrorScale * 1.5 * Math.cos(id * 0.9),
        z: truth.z + initialErrorScale * 3 * Math.sin(id * 0.6),
        kappa: truth.kappa + initialErrorScale * 0.0012 * Math.cos(id),
        phi: truth.phi - initialErrorScale * 0.001 * Math.sin(id * 0.8),
        omega: truth.omega + initialErrorScale * 0.0011 * Math.cos(id * 0.4)
      });
    }
  }
  const controls = controlPoints.map(([x, y, z], index) => ({ id: index + 1, x, y, z }));
  const ties = Array.from({ length: tieCount }, (_, index) => {
    const columns = stripCount === 2 ? 6 : 9;
    const row = Math.floor(index / columns);
    const column = index % columns;
    const point = {
      id: 1000 + index,
      x: (stripCount === 2 ? 4160 : 4140) + column * (stripCount === 2 ? 130 : 90),
      y: (stripCount === 2 ? 2810 : 2630) + row * (stripCount === 2 ? 145 : 175),
      z: 185 + (index * 37 % 72)
    };
    return {
      ...point,
      initialX: point.x + initialErrorScale * 1.2 * Math.sin(index + 1),
      initialY: point.y + initialErrorScale * 1.1 * Math.cos(index + 1),
      initialZ: point.z + initialErrorScale * 2.4 * Math.sin((index + 1) * 0.6)
    };
  });
  const observations = [];
  [...controls, ...ties].forEach((point, pointIndex) => {
    truthCameras.forEach(camera => {
      const measured = projectPoint(camera, point);
      if (Math.abs(measured.x) > 60 || Math.abs(measured.y) > 60) return;
      observations.push({
        image: camera.id,
        point: point.id,
        x: measured.x + 0.004 * Math.sin((pointIndex + 1) * (camera.id + 0.7)),
        y: measured.y + 0.004 * Math.cos((pointIndex + 2) * (camera.id + 0.3))
      });
    });
  });
  return {
    cameras,
    controls,
    ties: ties.map(({ initialX, initialY, initialZ, ...point }) => ({ ...point, x: initialX, y: initialY, z: initialZ })),
    observations
  };
}

const exampleDatasets = {
  2: createSyntheticExample(2, 30, [
    [4140, 2790, 184], [4145, 3510, 207], [4380, 2820, 220], [4385, 3500, 191],
    [4600, 2795, 198], [4605, 3525, 226], [4860, 2810, 213], [4865, 3500, 189]
  ]),
  3: createSyntheticExample(3, 45, [
    [4120, 2640, 190], [4125, 3770, 218], [4310, 2660, 225], [4315, 3780, 194],
    [4510, 2635, 204], [4515, 3790, 232], [4720, 2650, 187], [4725, 3775, 215],
    [4910, 2645, 221], [4915, 3785, 198], [4490, 3200, 240], [4740, 3205, 188]
  ], 25)
};

function pointType(id) {
  if (data.controls.some(point => point.id === id)) return "control";
  if (data.ties.some(point => point.id === id)) return "tie";
  return "unassigned";
}

function typeName(type) {
  return ({ control: "Passpunkt", tie: "Übertragungspunkt", unassigned: "Nicht zugeordnet" })[type];
}

function renderRows(rows, target) {
  target.innerHTML = rows.map(row => {
    const type = pointType(row.point);
    const status = type === "unassigned" ? "Punkt fehlt" : "Verknüpft";
    return `<tr><td class="numeric">${row.image}</td><td class="numeric">${row.point}</td><td><span class="type-pill ${type}">${typeName(type)}</span></td><td class="numeric">${numberFormat.format(row.x)}</td><td class="numeric">${numberFormat.format(row.y)}</td><td><span class="row-status ${type === "unassigned" ? "is-warn" : ""}"><i></i> ${status}</span></td></tr>`;
  }).join("");
}

function renderObservations() {
  const search = document.querySelector("#search-input").value.trim().toLowerCase();
  const typeFilter = document.querySelector("#type-filter").value;
  const filtered = data.observations.filter(row => {
    const matchesSearch = !search || String(row.image).includes(search) || String(row.point).includes(search);
    return matchesSearch && (typeFilter === "all" || pointType(row.point) === typeFilter);
  });
  renderRows(filtered, document.querySelector("#observations-table"));
  document.querySelector("#table-summary").textContent = `${filtered.length} von ${data.observations.length} Beobachtungen`;
}

function renderAerialDiagram() {
  const svg = document.querySelector("#flight-diagram");
  const cameras = [...data.cameras].sort((first, second) => first.id - second.id);
  const points = [...data.controls.map(point => ({ ...point, type: "control" })), ...data.ties.map(point => ({ ...point, type: "tie" }))];
  if (!cameras.length || !points.length) {
    svg.innerHTML = '<text x="500" y="245" text-anchor="middle" class="map-callout">Laden Sie Bild- und Punktdaten für die Schemaansicht.</text>';
    return;
  }

  const width = 1000;
  const plot = { left: 82, right: 955, top: 88, bottom: 438 };
  const coordinates = [...cameras, ...points];
  const minX = Math.min(...coordinates.map(point => point.x));
  const maxX = Math.max(...coordinates.map(point => point.x));
  const minY = Math.min(...coordinates.map(point => point.y));
  const maxY = Math.max(...coordinates.map(point => point.y));
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);
  const padX = spanX * 0.08;
  const padY = spanY * 0.1;
  const tickStep = range => {
    const rawStep = range / 4;
    const magnitude = 10 ** Math.floor(Math.log10(rawStep));
    const fraction = rawStep / magnitude;
    const niceFraction = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
    return niceFraction * magnitude;
  };
  const xStep = tickStep(spanX + 2 * padX);
  const yStep = tickStep(spanY + 2 * padY);
  const axisMinX = Math.floor((minX - padX) / xStep) * xStep;
  const axisMaxX = Math.ceil((maxX + padX) / xStep) * xStep;
  const axisMinY = Math.floor((minY - padY) / yStep) * yStep;
  const axisMaxY = Math.ceil((maxY + padY) / yStep) * yStep;
  const mapX = value => plot.left + ((value - axisMinX) / (axisMaxX - axisMinX)) * (plot.right - plot.left);
  const mapY = value => plot.bottom - ((value - axisMinY) / (axisMaxY - axisMinY)) * (plot.bottom - plot.top);
  const ticks = (minimum, maximum, step) => {
    const first = Math.ceil(minimum / step) * step;
    const count = Math.floor((maximum - first) / step + 1e-9) + 1;
    return Array.from({ length: count }, (_, index) => Number((first + index * step).toPrecision(10)));
  };
  const cameraPositions = new Map(cameras.map(camera => [camera.id, { x: mapX(camera.x), y: mapY(camera.y) }]));
  const pointPositions = new Map(points.map(point => [point.id, { x: mapX(point.x), y: mapY(point.y), type: point.type }]));
  const spacings = cameras.slice(1).map((camera, index) => Math.abs(cameraPositions.get(camera.id).x - cameraPositions.get(cameras[index].id).x)).filter(value => value > 0);
  const averageSpacing = spacings.length ? spacings.reduce((sum, value) => sum + value, 0) / spacings.length : 110;
  const frameWidth = Math.max(72, Math.min(220, averageSpacing * 1.72));
  const frameHeight = Math.min(230, (plot.bottom - plot.top) * 0.64);
  const xTicks = ticks(axisMinX, axisMaxX, xStep);
  const yTicks = ticks(axisMinY, axisMaxY, yStep);
  const grid = [
    ...xTicks.map(value => {
      const x = mapX(value);
      return `<line class="map-grid" x1="${x}" y1="${plot.top}" x2="${x}" y2="${plot.bottom}"/><text class="map-axis-label" x="${x}" y="${plot.bottom + 21}" text-anchor="middle">${numberFormat.format(value)}</text>`;
    }),
    ...yTicks.map(value => {
      const y = mapY(value);
      return `<line class="map-grid" x1="${plot.left}" y1="${y}" x2="${plot.right}" y2="${y}"/><text class="map-axis-label" x="${plot.left - 10}" y="${y + 3}" text-anchor="end">${numberFormat.format(value)}</text>`;
    })
  ].join("");
  const footprints = cameras.map(camera => {
    const position = cameraPositions.get(camera.id);
    const observedCount = data.observations.filter(observation => observation.image === camera.id).length;
    return `<g clip-path="url(#flight-clip)"><rect class="map-footprint" x="${position.x - frameWidth / 2}" y="${position.y - frameHeight / 2}" width="${frameWidth}" height="${frameHeight}"/><text class="map-footprint-label" x="${position.x}" y="${position.y - frameHeight / 2 - 7}" text-anchor="middle">B${camera.id} · ${observedCount} BP</text></g>`;
  }).join("");
  const links = data.observations.map(observation => {
    const camera = cameraPositions.get(observation.image);
    const point = pointPositions.get(observation.point);
    if (!camera || !point) return "";
    return `<line class="map-observation" x1="${camera.x}" y1="${camera.y}" x2="${point.x}" y2="${point.y}"/>`;
  }).join("");
  const groundPoints = points.map((point, index) => {
    const position = pointPositions.get(point.id);
    const nearestCameraDistance = cameras.reduce((nearest, camera) => {
      const cameraPosition = cameraPositions.get(camera.id);
      const distance = Math.hypot(position.x - cameraPosition.x, position.y - cameraPosition.y);
      return Math.min(nearest, distance);
    }, Infinity);
    const crowded = nearestCameraDistance < 22;
    const labelX = position.x + (crowded || index % 2 ? 12 : 7);
    const labelY = position.y + (crowded ? 18 : index % 2 ? 15 : -8);
    const marker = point.type === "control"
      ? `<rect class="map-control" x="${position.x - 4}" y="${position.y - 4}" width="8" height="8"/>`
      : `<circle class="map-tie" cx="${position.x}" cy="${position.y}" r="4.5"/>`;
    return `<g>${marker}<text class="map-point-label" x="${labelX}" y="${labelY}">${point.type === "control" ? "P" : "U"}${point.id}</text></g>`;
  }).join("");
  const stations = cameras.map(camera => {
    const position = cameraPositions.get(camera.id);
    return `<g><circle class="map-camera-halo" cx="${position.x}" cy="${position.y}" r="10"/><circle class="map-camera" cx="${position.x}" cy="${position.y}" r="4"/></g>`;
  }).join("");
  const flightGroups = [...new Set(cameras.map(camera => camera.strip ?? 1))]
    .map(strip => cameras.filter(camera => (camera.strip ?? 1) === strip));
  const firstGroup = flightGroups[0];
  const lastGroup = flightGroups.at(-1);
  const first = cameraPositions.get(firstGroup[0].id);
  const last = cameraPositions.get(firstGroup.at(-1).id);
  const middle = cameraPositions.get(firstGroup[Math.floor(firstGroup.length / 2)].id);
  const secondMiddle = cameraPositions.get(lastGroup[Math.floor(lastGroup.length / 2)].id);
  const flightCenterX = middle.x - averageSpacing / 2;
  const returnY = flightGroups.length > 1
    ? secondMiddle.y
    : Math.max(plot.top + frameHeight / 2 + 12, middle.y - frameHeight * 0.62);
  const returnStart = flightGroups.length > 1
    ? cameraPositions.get(lastGroup.at(-1).id)
    : { x: last.x, y: returnY };
  const returnEnd = flightGroups.length > 1
    ? cameraPositions.get(lastGroup[0].id)
    : { x: first.x, y: returnY };
  const flightRoutes = flightGroups.map((group, index) => {
    const start = cameraPositions.get(group[0].id);
    const end = cameraPositions.get(group.at(-1).id);
    if (index === flightGroups.length - 1 && index > 0) {
      return `<line class="map-direction-return" x1="${end.x}" y1="${end.y}" x2="${start.x}" y2="${start.y}" marker-end="url(#flight-arrow)"/>`;
    }
    return `<line class="${index ? "map-strip-line" : "map-flight-line"}" x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" marker-end="url(#flight-arrow)"/>`;
  }).join("");
  const flightLabels = `<text class="map-route-label" x="${first.x + 10}" y="${first.y - 15}">HINFLUG →</text><text class="map-route-label map-return-label" x="${returnEnd.x + 10}" y="${returnY - 12}">RÜCKFLUG ←</text>`;
  const returnFootprints = flightGroups.length > 1 ? "" : firstGroup.map(camera => {
    const position = cameraPositions.get(camera.id);
    return `<rect class="map-return-footprint" x="${position.x - frameWidth / 2}" y="${returnY - frameHeight / 2}" width="${frameWidth}" height="${frameHeight}"/>`;
  }).join("");
  const returnStations = flightGroups.length > 1 ? "" : firstGroup.map(camera => {
    const position = cameraPositions.get(camera.id);
    return `<g><circle class="map-return-halo" cx="${position.x}" cy="${returnY}" r="8"/><circle class="map-return-camera" cx="${position.x}" cy="${returnY}" r="3"/></g>`;
  }).join("");
  const aircraftGlyph = (x, y) => `<g class="map-plane" transform="translate(${x} ${y}) scale(-.52 .52)"><path d="M-68 0-55-4-15-5 4-34 13-34 9-6 34-4 54-19 62-18 52 0 62 18 54 19 34 4 9 6 13 34 4 34-15 5-55 4Z"/><g class="map-camera-payload" transform="translate(10) scale(1.6)"><rect x="-6" y="-4" width="12" height="8" rx="1"/><circle cx="0" cy="0" r="2.8"/><path class="map-camera-view" d="M-2 4-22 47M2 4 22 47"/></g><title>Ein Flugzeug mit einer Aufnahmekamera</title></g>`;
  const aircraft = aircraftGlyph(flightCenterX, middle.y - 24);

  svg.setAttribute("viewBox", `0 0 ${width} 500`);
  svg.innerHTML = `
    <defs>
      <clipPath id="flight-clip"><rect x="${plot.left}" y="${plot.top}" width="${plot.right - plot.left}" height="${plot.bottom - plot.top}"/></clipPath>
      <marker id="flight-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" class="map-arrow"/></marker>
    </defs>
    <rect x="0" y="0" width="1000" height="500" fill="#f8faf8"/>
    ${grid}
    <text class="map-caption" x="${plot.left}" y="26">AUFNAHMESTATIONEN UND OBJEKTPUNKTE · XY [m]</text>
    <text class="map-callout" x="${plot.right}" y="26" text-anchor="end">${flightGroups.length > 1 ? `${flightGroups.length} Flugstreifen · dieselbe Kamera` : "Rückflug schematisch · keine zusätzlichen Messdaten"}</text>
    <text class="map-overlap-label" x="${plot.left + 165}" y="48">BILDÜBERLAPPUNG · HIN- UND RÜCKFLUG</text>
    ${footprints}${returnFootprints}
    <g clip-path="url(#flight-clip)">${links}</g>
    ${flightRoutes}
    ${flightLabels}
    ${flightGroups.length === 1 ? `<line class="map-direction-return" x1="${returnStart.x}" y1="${returnStart.y}" x2="${returnEnd.x}" y2="${returnEnd.y}" marker-end="url(#flight-arrow)"/>` : ""}
    ${aircraft}
    ${returnStations}
    ${groundPoints}
    ${stations}
    <line class="map-axis" x1="${plot.left}" y1="${plot.bottom}" x2="${plot.right}" y2="${plot.bottom}"/>
    <line class="map-axis" x1="${plot.left}" y1="${plot.top}" x2="${plot.left}" y2="${plot.bottom}"/>
    <text class="map-axis-label" x="${(plot.left + plot.right) / 2}" y="482" text-anchor="middle">X [m]</text>
    <text class="map-axis-label" x="20" y="${(plot.top + plot.bottom) / 2}" text-anchor="middle" transform="rotate(-90 20 ${(plot.top + plot.bottom) / 2})">Y [m]</text>
    `;
}

function renderMatrixBoard() {
  const cameras = [...data.cameras].sort((first, second) => first.id - second.id);
  const ties = [...data.ties].sort((first, second) => first.id - second.id);
  const columns = [
    `<th scope="col" class="matrix-row-heading">Bildpunkt<small>2 Gleichungen</small></th>`,
    ...cameras.map(camera => `<th scope="col" class="matrix-group-heading camera-group"><strong>B${camera.id}</strong><small>6 Parameter</small></th>`),
    ...ties.map(point => `<th scope="col" class="matrix-group-heading tie-group"><strong>U${point.id}</strong><small>3 Koordinaten</small></th>`)
  ];
  const rows = data.observations.map(observation => {
    const imageCells = cameras.map(camera => `<td class="matrix-group-cell ${camera.id === observation.image ? "camera-support" : ""}" aria-label="${camera.id === observation.image ? "Orientierungsparameter dieses Bildes" : "Kein Orientierungsblock"}">${camera.id === observation.image ? "<i></i>" : ""}</td>`);
    const tieCells = ties.map(point => `<td class="matrix-group-cell ${point.id === observation.point ? "object-support" : ""}" aria-label="${point.id === observation.point ? "Koordinaten dieses Übertragungspunktes" : "Kein Objektpunktblock"}">${point.id === observation.point ? "<i></i>" : ""}</td>`);
    const pointPrefix = pointType(observation.point) === "control" ? "P" : pointType(observation.point) === "tie" ? "U" : "?";
    return `<tr><th scope="row" class="matrix-observation"><span>B${observation.image}</span><strong>${pointPrefix}${observation.point}</strong><small>x′, y′</small></th>${imageCells.join("")}${tieCells.join("")}</tr>`;
  });
  document.querySelector("#matrix-board").innerHTML = `<thead><tr>${columns.join("")}</tr></thead><tbody>${rows.join("")}</tbody>`;
}

function renderReferenceTables() {
  const orientationRows = data.orientations.map(row => {
    const camera = data.cameras.find(item => item.id === row[0]);
    const cameraConstant = camera ? numberFormat.format(camera.focal) : "—";
    const sigmas = data.orientationSigmas.find(item => item[0] === row[0])?.slice(1) ?? [];
    return `<tr>${row.slice(0, 7).map((value, index) => `<td class="numeric">${index === 0 ? value : numberFormat.format(value)}</td>`).join("")}<td class="numeric">${cameraConstant}</td>${sigmas.map(value => `<td class="numeric">${numberFormat.format(value)}</td>`).join("")}</tr>`;
  }).join("") || '<tr><td colspan="14" class="empty-result">Keine Berechnung aktiv</td></tr>';
  const tieRows = data.tieResults.map(row =>
    `<tr>${row.map((value, index) => `<td class="numeric">${index === 0 ? value : numberFormat.format(value)}</td>`).join("")}</tr>`
  ).join("") || '<tr><td colspan="7" class="empty-result">Keine Berechnung aktiv</td></tr>';
  const adjustedRows = data.adjustedObservations.map(([image, point, x, y]) =>
    `<tr><td class="numeric">${image}</td><td class="numeric">${point}</td><td class="numeric">${numberFormat.format(x)}</td><td class="numeric">${numberFormat.format(y)}</td></tr>`
  ).join("") || '<tr><td colspan="4" class="empty-result">Keine Berechnung aktiv</td></tr>';
  document.querySelector("#orientations-table").innerHTML = orientationRows;
  document.querySelector("#tie-results-table").innerHTML = tieRows;
  document.querySelector("#adjusted-observations-table").innerHTML = adjustedRows;
  document.querySelector("#control-points-table").innerHTML = data.controls.map(point =>
    `<tr><td class="numeric">${point.id}</td><td class="numeric">${numberFormat.format(point.x)}</td><td class="numeric">${numberFormat.format(point.y)}</td><td class="numeric">${numberFormat.format(point.z)}</td><td>Festpunkt</td></tr>`
  ).join("");
}

function updateSummary() {
  const equationCount = data.observations.length * 2;
  const orientationCount = data.cameras.length * 6;
  const objectCount = data.ties.length * 3;
  const unknownCount = orientationCount + objectCount;
  const redundancy = equationCount - unknownCount;
  const dimensions = {
    design: `${equationCount} × ${unknownCount}`,
    weights: `${equationCount} × ${equationCount}`,
    normal: `${unknownCount} × ${unknownCount}`,
    vector: `${unknownCount} × 1`
  };
  const uniqueConstants = [...new Set(data.cameras.map(camera => camera.focal))];
  const subscript = value => String(value).replace(/\d/g, digit => "₀₁₂₃₄₅₆₇₈₉"[digit]);

  document.querySelector("#metric-images").textContent = data.cameras.length.toString().padStart(2, "0");
  document.querySelector("#metric-unknowns").textContent = unknownCount;
  document.querySelector("#metric-orientation-unknowns").textContent = orientationCount;
  document.querySelector("#metric-object-unknowns").textContent = objectCount;
  document.querySelector("#redundancy-count").textContent = redundancy;
  document.querySelector("#metric-camera-constant").textContent = uniqueConstants.length === 1 ? numberFormat.format(uniqueConstants[0]).replace("-", "−") : `${uniqueConstants.length} Werte`;
  document.querySelector("#object-point-count").textContent = data.ties.length;
  document.querySelector("#orientation-block-count").textContent = orientationCount;
  document.querySelector("#object-block-count").textContent = objectCount;
  document.querySelector("#orientation-index-range").textContent = orientationCount ? `δx₁ … δx${subscript(orientationCount)}` : "keine Orientierungsparameter";
  document.querySelector("#object-index-range").textContent = objectCount ? `δx${subscript(orientationCount + 1)} … δx${subscript(unknownCount)}` : "keine Objektparameter";
  document.querySelector("#fixed-control-count").textContent = `${data.controls.length} Passpunkte`;
  document.querySelector("#fixed-camera-value").textContent = uniqueConstants.length === 1 ? `c = ${numberFormat.format(uniqueConstants[0]).replace("-", "−")} mm` : `c je Bild · ${data.cameras.length} Werte`;
  document.querySelector("#dim-vector-overview").textContent = dimensions.vector;
  document.querySelector("#dim-normal-overview").textContent = dimensions.normal;
  document.querySelector("#dim-right-overview").textContent = dimensions.vector;
  document.querySelector("#dim-solution-overview").textContent = dimensions.vector;
  document.querySelector("#scalar-observation-count").textContent = `${equationCount} skalare Gleichungen`;
  document.querySelector("#scalar-equation-count").textContent = `${equationCount} skalare Gleichungen`;
  document.querySelector("#matrix-dim-a").textContent = dimensions.design;
  document.querySelector("#matrix-dim-p").textContent = dimensions.weights;
  document.querySelector("#matrix-dim-n").textContent = dimensions.normal;
  document.querySelector("#matrix-dim-x").textContent = dimensions.vector;
  document.querySelector("#matrix-dim-at").textContent = `${unknownCount} × ${equationCount}`;
  document.querySelector("#matrix-dim-p-inline").textContent = dimensions.weights;
  document.querySelector("#matrix-dim-a-inline").textContent = dimensions.design;
  document.querySelector("#matrix-dim-n-inline").textContent = dimensions.normal;
  document.querySelector("#results-unknown-count").textContent = unknownCount;
  document.querySelector("#results-unknown-detail").textContent = `${orientationCount} Orientierungsparameter · ${objectCount} Objektkoordinaten`;
  document.querySelector("#results-point-count").textContent = data.controls.length + data.ties.length;
  document.querySelector("#results-point-detail").textContent = `${data.controls.length} Passpunkte · ${data.ties.length} Übertragungspunkte`;
  document.querySelector("#results-adjusted-observation-count").textContent = hasCalculated ? data.adjustedObservations.length : "—";
  document.querySelector("#export-button").disabled = !hasCalculated;
  document.querySelector("#fixed-camera-note").textContent = "Passpunkte und c sind Festwerte; das negative c folgt der Java-Bildkoordinatenkonvention.";
  observationCount.textContent = data.observations.length;
  document.querySelector("#tab-observation-count").textContent = data.observations.length;
  document.querySelector("#source-images").textContent = `${data.cameras.length} Bilder geladen`;
  document.querySelector("#source-control").textContent = `${data.controls.length} Punkte geladen`;
  document.querySelector("#source-tie").textContent = `${data.ties.length} Punkte geladen`;
  document.querySelector("#source-observations").textContent = `${data.observations.length} Beobachtungen`;
  document.querySelector("#controls-summary").textContent = `${data.controls.length} Passpunkte`;
  renderAerialDiagram();
  renderRows(data.observations.slice(-6).reverse(), document.querySelector("#preview-table"));
  renderObservations();
  renderMatrixBoard();
  renderReferenceTables();
}

function showNotice(message, isError = false) {
  const notice = document.querySelector("#notice");
  notice.textContent = message;
  notice.classList.toggle("error", isError);
  notice.hidden = false;
  window.clearTimeout(showNotice.timer);
  showNotice.timer = window.setTimeout(() => { notice.hidden = true; }, 7000);
}

function parseRows(text, expectedColumns, fileName) {
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  if (!lines.length) throw new Error(`${fileName}: Die Datei enthält keine Datensätze.`);
  return lines.map((sourceLine, index) => {
    const line = sourceLine.trim();
    const number = index + 1;
    if (!line) throw new Error(`${fileName}, Zeile ${number}: Leere Zeilen sind nicht zulässig.`);
    const fields = line.split(/ +/);
    if (fields.length !== expectedColumns || fields.some(value => !Number.isFinite(Number(value)))) {
      throw new Error(`${fileName}, Zeile ${number}: erwartet werden ${expectedColumns} leerzeichengetrennte numerische Spalten.`);
    }
    return fields.map(Number);
  });
}

async function importDataset(file, kind) {
  if (!file.name.toLocaleLowerCase("de").endsWith(".txt")) {
    throw new Error(`${file.name}: Erwartet wird eine leerzeichengetrennte TXT-Datei.`);
  }
  const config = {
    cameras: { columns: 8, label: "Bilder", status: "#import-status-cameras" },
    controls: { columns: 4, label: "PassPunkte", status: "#import-status-controls" },
    ties: { columns: 4, label: "UPunkte", status: "#import-status-ties" },
    observations: { columns: 4, label: "Bildkoordinaten", status: "#import-status-observations" }
  }[kind];
  if (!config) throw new Error(`Unbekannter Importtyp: ${kind}`);

  const rows = parseRows(await file.text(), config.columns, file.name);
  if (kind === "cameras") {
    const radians = Math.PI / 180;
    data.cameras = rows.map(([id, x, y, z, kappa, phi, omega, focal]) => ({ id, x, y, z, kappa: kappa * radians, phi: phi * radians, omega: omega * radians, focal }));
  } else if (kind === "controls") {
    data.controls = rows.map(([id, x, y, z]) => ({ id, x, y, z }));
  } else if (kind === "ties") {
    data.ties = rows.map(([id, x, y, z]) => ({ id, x, y, z }));
  } else {
    data.observations = rows.map(([image, point, x, y]) => ({ image, point, x, y }));
  }

  const status = document.querySelector(config.status);
  status.textContent = `${file.name} · ${rows.length} Datensätze`;
  status.classList.add("is-imported");
  customInputKinds.add(kind);
  activeExample = null;
  document.querySelectorAll("[data-example]").forEach(button => button.classList.remove("is-selected"));
  document.querySelector("#example-state").textContent = hasCalculated
    ? "Benutzerdaten · Ergebnisse veraltet"
    : "Benutzerdaten · noch nicht berechnet";
  document.querySelector("#example-description").textContent = "Eigene Eingabedateien sind aktiv. Für eine Ausgleichung müssen alle vier Java-kompatiblen Dateien geladen sein.";
  updateSummary();
  const missing = inputKinds.filter(inputKind => !customInputKinds.has(inputKind));
  if (hasCalculated) {
    resultsStale = true;
    document.querySelector("#result-caption").textContent = "Eingabedaten wurden geändert. Berechnen Sie erneut, um diese Ergebnisse zu aktualisieren.";
    document.querySelector("#sigma0-source").textContent = "Vorheriger Lauf · Eingaben geändert";
    document.querySelector("#adjusted-observations-source").textContent = "Vorheriger Lauf · Eingaben geändert";
  } else {
    document.querySelector("#result-caption").textContent = "Eingabedaten geändert. Noch keine Berechnung aktiv.";
  }
  const nextStep = missing.length
    ? `Noch eigene Dateien laden: ${missing.map(kind => inputFileNames[kind]).join(", ")}.`
    : "Alle vier eigenen Dateien sind bereit zum Berechnen.";
  showNotice(`${config.label}: ${rows.length} Datensätze aus ${file.name} eingelesen. ${nextStep}`);
}

async function calculateAdjustment({ navigateToResults = true, announceSuccess = true } = {}) {
  const missing = inputKinds.filter(inputKind => !customInputKinds.has(inputKind));
  if (customInputKinds.size && missing.length) {
    showNotice(`Berechnung nicht gestartet. Laden Sie noch: ${missing.map(kind => inputFileNames[kind]).join(", ")}.`, true);
    return;
  }

  const button = document.querySelector("#calculate-button");
  button.disabled = true;
  showNotice("Ausgleichung wird berechnet …");
  await new Promise(resolve => requestAnimationFrame(resolve));

  try {
    const result = solveBundleAdjustment(data);
    data.orientations = result.orientations;
    data.orientationSigmas = result.orientationSigmas;
    data.tieResults = result.tieResults;
    data.adjustedObservations = result.adjustedObservations;
    hasCalculated = true;
    resultsStale = false;
    document.querySelector("#iteration-count").textContent = `${result.iterations} Iterationen`;
    document.querySelector("#sigma0-value").textContent = numberFormat.format(result.sigma0);
    document.querySelector("#sigma0-source").textContent = "Aktueller Lauf · Einheitsgewichtung P = I";
    document.querySelector("#result-caption").textContent = `Berechnet aus ${data.cameras.length} Bildern, ${data.controls.length} Passpunkten, ${data.ties.length} Übertragungspunkten und ${data.observations.length} Bildkoordinaten.`;
    document.querySelector("#example-state").textContent = activeExample
      ? `Beispiel ${activeExample} · Ausgleichung abgeschlossen`
      : "Benutzerdaten · Ausgleichung abgeschlossen";
    document.querySelector("#adjusted-observations-source").textContent = "Berechnet im aktuellen Lauf";
    document.querySelector("#method-note").textContent = "Kollinearitätsmodell mit P = I. Die Zuschläge werden mit spaltennormierter QR-Zerlegung bestimmt. Ein Anstieg von σ₀ verwirft den Schritt; eine relative Änderung ≤ 2 × 10⁻⁵ beendet die Iteration. Die Standardabweichungen folgen aus der finalen Designmatrix.";
    updateSummary();
    if (navigateToResults) document.querySelector('.view-tab[data-view="results"]').click();
    if (announceSuccess) {
      showNotice(`Ausgleichung erfolgreich · ${result.iterations} Iterationen · σ₀ = ${numberFormat.format(result.sigma0)} mm.`);
    } else {
      document.querySelector("#notice").hidden = true;
    }
  } catch (error) {
    showNotice(error.message, true);
    document.querySelector("#example-state").textContent = activeExample
      ? `Beispiel ${activeExample} · Berechnung fehlgeschlagen`
      : "Berechnung fehlgeschlagen";
  } finally {
    button.disabled = false;
  }
}

async function selectExample(exampleId) {
  const id = Number(exampleId);
  const selectedData = id === 1 ? initialData : exampleDatasets[id];
  if (!selectedData) return;
  for (const kind of inputKinds) data[kind] = structuredClone(selectedData[kind]);
  data.orientations = [];
  data.orientationSigmas = [];
  data.tieResults = [];
  data.adjustedObservations = [];
  customInputKinds.clear();
  activeExample = id;
  resultsStale = false;
  hasCalculated = false;
  document.querySelectorAll("[data-example]").forEach(button => {
    button.classList.toggle("is-selected", Number(button.dataset.example) === id);
  });
  const descriptions = {
    1: "Unveränderte Eingabedaten des Java-Musterdatensatzes: 5 Bilder, 5 Passpunkte, 8 Übertragungspunkte und 35 Bildpunktmessungen. Die Auswertung startet jetzt mit dem Browser-Solver.",
    2: "Synthetischer Überlandblock mit 8 Bildern in zwei Flugstreifen, 8 Passpunkten und 30 Übertragungspunkten. Bildmessrauschen und Näherungswerte sind deterministisch erzeugt, nicht aus einer realen Kampagne übernommen.",
    3: "Synthetischer Großblock mit 12 Bildern in drei Flugstreifen, 12 Passpunkten und 45 Übertragungspunkten. Größere Fehler in den Näherungswerten machen den mehrstufigen Konvergenzverlauf sichtbar; alle Werte sind deterministisch synthetisch."
  };
  document.querySelector("#example-state").textContent = `Beispiel ${id} · Berechnung läuft`;
  document.querySelector("#example-description").textContent = descriptions[id];
  document.querySelector("#iteration-count").textContent = "—";
  document.querySelector("#sigma0-value").textContent = "—";
  document.querySelector("#sigma0-source").textContent = "Noch kein Lauf";
  document.querySelector("#results-adjusted-observation-count").textContent = "—";
  document.querySelector("#adjusted-observations-source").textContent = "Noch kein Lauf";
  document.querySelector("#result-caption").textContent = "Beispieldaten werden berechnet …";
  const importStatuses = {
    cameras: `Beispiel ${id} · ${data.cameras.length} Bilder`,
    controls: `Beispiel ${id} · ${data.controls.length} Passpunkte`,
    ties: `Beispiel ${id} · ${data.ties.length} Übertragungspunkte`,
    observations: `Beispiel ${id} · ${data.observations.length} Bildpunkte`
  };
  for (const kind of inputKinds) {
    document.querySelector(`#import-status-${kind}`).textContent = importStatuses[kind];
    document.querySelector(`#import-status-${kind}`).classList.remove("is-imported");
  }
  updateSummary();
  await calculateAdjustment();
}

function exportReport() {
  const equationCount = data.observations.length * 2;
  const unknownCount = data.cameras.length * 6 + data.ties.length * 3;
  const resultLabel = resultsStale ? "Veralteter Lauf" : hasCalculated ? "Browserlauf" : "Referenzlauf";
  const csv = [
    "Matrixdimensionen",
    "Designmatrix A;Gewichtsmatrix P;Normalmatrix N;Zuschlagsvektor delta x",
    `${equationCount}x${unknownCount};${equationCount}x${equationCount};${unknownCount}x${unknownCount};${unknownCount}x1`,
    "",
    "Beobachtungen",
    "Bild;Punkt;x [mm];y [mm];Punkttyp",
    ...data.observations.map(row => `${row.image};${row.point};${row.x};${row.y};${typeName(pointType(row.point))}`),
    "",
    `Äußere Orientierung (${resultLabel})`,
    "Bild;X0 [m];Y0 [m];Z0 [m];Kappa [Grad];Phi [Grad];Omega [Grad];c [mm, fest];Sigma X0 [m];Sigma Y0 [m];Sigma Z0 [m];Sigma Kappa [Grad];Sigma Phi [Grad];Sigma Omega [Grad]",
    ...data.orientations.map(row => {
      const sigmas = data.orientationSigmas.find(item => item[0] === row[0])?.slice(1) ?? [];
      return `${row.slice(0, 7).join(";")};${data.cameras.find(camera => camera.id === row[0])?.focal ?? ""};${sigmas.join(";")}`;
    }),
    "",
    `Übertragungspunkte (${resultLabel})`,
    "Punkt;X [m];Y [m];Z [m];Sigma X [m];Sigma Y [m];Sigma Z [m]",
    ...data.tieResults.map(row => row.join(";")),
    "",
    `Ausgeglichene Bildmesswerte (${resultLabel})`,
    "Bild;Punkt;x' [mm];y' [mm]",
    ...data.adjustedObservations.map(row => row.join(";")),
    "",
    "Passpunkte (Festwerte)",
    "Punkt;X [m];Y [m];Z [m]",
    ...data.controls.map(point => `${point.id};${point.x};${point.y};${point.z}`)
  ].join("\r\n");
  const link = document.createElement("a");
  const downloadUrl = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  link.href = downloadUrl;
  link.download = "bba_ausgleichungsbericht.csv";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  showNotice("Ausgleichungsbericht als CSV exportiert.");
}

document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => {
  const selected = button.dataset.view;
  document.querySelectorAll("[data-view]").forEach(item => {
    item.classList.toggle("is-active", item.dataset.view === selected);
    if (item.getAttribute("role") === "tab") item.setAttribute("aria-selected", String(item.dataset.view === selected));
  });
  document.querySelectorAll("[data-panel]").forEach(panel => panel.classList.toggle("is-visible", panel.dataset.panel === selected));
  document.querySelector("main").scrollTop = 0;
}));
document.querySelectorAll("[data-open-view]").forEach(button => button.addEventListener("click", () => {
  document.querySelector(`.view-tab[data-view="${button.dataset.openView}"]`).click();
}));
document.querySelector("#search-input").addEventListener("input", renderObservations);
document.querySelector("#type-filter").addEventListener("change", renderObservations);
document.querySelectorAll("[data-open-input]").forEach(button => button.addEventListener("click", () => {
  document.querySelector(`#${button.dataset.openInput}`).click();
}));
document.querySelectorAll("[data-import-kind]").forEach(input => input.addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try { await importDataset(file, event.target.dataset.importKind); }
  catch (error) { showNotice(error.message, true); }
  finally { event.target.value = ""; }
}));
document.querySelectorAll("[data-example]").forEach(button => button.addEventListener("click", () => {
  void selectExample(button.dataset.example);
}));
document.querySelector("#export-button").addEventListener("click", exportReport);
document.querySelector("#calculate-button").addEventListener("click", calculateAdjustment);
updateSummary();

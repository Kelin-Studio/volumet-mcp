// SVY21 / Singapore TM (EPSG:3414) to and from WGS84, using the Transverse Mercator
// formulas in EPSG Guidance Note 7-2. SVY21 and WGS84 are treated as coincident.

const A = 6378137;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
const EP2 = E2 / (1 - E2);
const LAT0 = (1 + 22 / 60) * (Math.PI / 180);
const LON0 = (103 + 50 / 60) * (Math.PI / 180);
const FALSE_EASTING = 28001.642;
const FALSE_NORTHING = 38744.572;

/** Meridian arc length from the equator to latitude `lat` (radians). */
function meridian(lat) {
  const e4 = E2 * E2;
  const e6 = e4 * E2;
  return (
    A *
    ((1 - E2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * lat -
      ((3 * E2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * lat) +
      ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * lat) -
      ((35 * e6) / 3072) * Math.sin(6 * lat))
  );
}

/**
 * @param {number} latitude degrees
 * @param {number} longitude degrees
 */
export function toSvy21(latitude, longitude) {
  const lat = (latitude * Math.PI) / 180;
  const T = Math.tan(lat) ** 2;
  const C = EP2 * Math.cos(lat) ** 2;
  const a = ((longitude * Math.PI) / 180 - LON0) * Math.cos(lat);
  const nu = A / Math.sqrt(1 - E2 * Math.sin(lat) ** 2);
  const easting = FALSE_EASTING + nu * (a + ((1 - T + C) * a ** 3) / 6 + ((5 - 18 * T + T * T + 72 * C - 58 * EP2) * a ** 5) / 120);
  const northing =
    FALSE_NORTHING +
    meridian(lat) -
    meridian(LAT0) +
    nu * Math.tan(lat) * (a ** 2 / 2 + ((5 - T + 9 * C + 4 * C * C) * a ** 4) / 24 + ((61 - 58 * T + T * T + 600 * C - 330 * EP2) * a ** 6) / 720);
  return { easting, northing };
}

/**
 * @param {number} easting metres
 * @param {number} northing metres
 */
export function toWgs84(easting, northing) {
  const e4 = E2 * E2;
  const e6 = e4 * E2;
  const e1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
  const mu = (meridian(LAT0) + northing - FALSE_NORTHING) / (A * (1 - E2 / 4 - (3 * e4) / 64 - (5 * e6) / 256));
  const phi =
    mu +
    ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
    ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) +
    ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);
  const T = Math.tan(phi) ** 2;
  const C = EP2 * Math.cos(phi) ** 2;
  const nu = A / Math.sqrt(1 - E2 * Math.sin(phi) ** 2);
  const rho = (A * (1 - E2)) / (1 - E2 * Math.sin(phi) ** 2) ** 1.5;
  const d = (easting - FALSE_EASTING) / nu;
  const lat =
    phi -
    ((nu * Math.tan(phi)) / rho) *
      (d ** 2 / 2 - ((5 + 3 * T + 10 * C - 4 * C * C - 9 * EP2) * d ** 4) / 24 + ((61 + 90 * T + 298 * C + 45 * T * T - 252 * EP2 - 3 * C * C) * d ** 6) / 720);
  const lon = LON0 + (d - ((1 + 2 * T + C) * d ** 3) / 6 + ((5 - 2 * C + 28 * T - 3 * C * C + 8 * EP2 + 24 * T * T) * d ** 5) / 120) / Math.cos(phi);
  return { latitude: (lat * 180) / Math.PI, longitude: (lon * 180) / Math.PI };
}

export default {
  name: "convert_coordinates",
  title: "Convert SVY21 and WGS84",
  description: "Convert Singapore SVY21 (EPSG:3414) easting and northing to WGS84 latitude and longitude, or the reverse, for one or many points.",
  readOnly: true,
  inputSchema: {
    type: "object",
    properties: {
      from: { type: "string", enum: ["svy21", "wgs84"], description: "System the input is in." },
      points: {
        type: "array",
        description: "Pairs of numbers: [easting, northing] for svy21, [latitude, longitude] for wgs84.",
        items: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
      },
    },
    required: ["from", "points"],
  },
  /** @param {{from: "svy21" | "wgs84", points: [number, number][]}} args */
  run({ from, points }) {
    if (from !== "svy21" && from !== "wgs84") throw new Error('from must be "svy21" or "wgs84".');
    if (!Array.isArray(points) || points.length === 0) throw new Error("points must be a non-empty array of pairs.");
    const warnings = new Set();
    const results = points.map(([first, second]) => {
      if (!Number.isFinite(first) || !Number.isFinite(second)) throw new Error("Every point needs two numbers.");
      const wgs = from === "wgs84" ? { latitude: first, longitude: second } : toWgs84(first, second);
      if (wgs.latitude < 1.1 || wgs.latitude > 1.5 || wgs.longitude < 103.5 || wgs.longitude > 104.2) {
        warnings.add("A point is outside Singapore. Check the order of the numbers: SVY21 is [easting, northing], WGS84 is [latitude, longitude].");
      }
      if (from === "wgs84") {
        const { easting, northing } = toSvy21(first, second);
        return { easting: Number(easting.toFixed(3)), northing: Number(northing.toFixed(3)) };
      }
      return { latitude: Number(wgs.latitude.toFixed(8)), longitude: Number(wgs.longitude.toFixed(8)) };
    });
    return { to: from === "svy21" ? "wgs84" : "svy21", results, warnings: [...warnings] };
  },
};

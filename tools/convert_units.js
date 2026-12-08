/** Size of each unit in metres, square metres or cubic metres. */
const UNITS = {
  length: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144 },
  area: { mm2: 1e-6, cm2: 1e-4, m2: 1, hectare: 10000, km2: 1e6, ft2: 0.09290304, yd2: 0.83612736, acre: 4046.8564224 },
  volume: { litre: 0.001, m3: 1, ft3: 0.028316846592, yd3: 0.764554857984 },
};

const ALL = Object.values(UNITS).flatMap((group) => Object.keys(group));

export default {
  name: "convert_units",
  title: "Convert survey units",
  description: "Convert length, area or volume between metric and imperial units used on site (for example sq ft to square metres).",
  readOnly: true,
  inputSchema: {
    type: "object",
    properties: {
      value: { type: "number" },
      from: { type: "string", enum: ALL },
      to: { type: "string", enum: ALL },
    },
    required: ["value", "from", "to"],
  },
  /** @param {{value: number, from: string, to: string}} args */
  run({ value, from, to }) {
    if (!Number.isFinite(value)) throw new Error("value must be a number.");
    const group = Object.values(UNITS).find((units) => Object.hasOwn(units, from));
    if (!group) throw new Error(`Unknown unit "${from}". Use one of: ${ALL.join(", ")}.`);
    if (!Object.hasOwn(group, to)) throw new Error(`Cannot convert ${from} to ${to}. Compatible units: ${Object.keys(group).join(", ")}.`);
    return { value, from, to, result: Number(((value * group[from]) / group[to]).toPrecision(12)) };
  },
};

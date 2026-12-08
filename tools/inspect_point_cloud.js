import { extname } from "node:path";
import { readE57 } from "./lib/e57.js";
import { decodePoint, forEachPoint, lasCrs, withLas } from "./lib/las.js";

const round = (value, places = 3) => Number(value.toFixed(places));

function inspectLas(path, readPoints) {
  return withLas(path, (fd, header) => {
    const size = header.max.map((max, i) => round(max - header.min[i]));
    const footprint = size[0] * size[1];
    const crs = lasCrs(header);
    const result = {
      format: header.compressed ? "LAZ" : "LAS",
      version: header.version,
      pointFormat: header.pointFormat,
      pointCount: header.pointCount,
      software: header.software || null,
      crs: crs ? crs.name : null,
      bounds: { min: header.min.map((v) => round(v)), max: header.max.map((v) => round(v)) },
      size,
      pointsPerSquareUnit: footprint > 0 ? round(header.pointCount / footprint, 1) : null,
      fileSizeBytes: header.fileSize,
      warnings: /** @type {string[]} */ ([]),
    };
    if (!crs) result.warnings.push("No coordinate reference system is declared. Ask whoever captured it which grid it is in.");
    if (!header.compressed) {
      const held = Math.floor((header.fileSize - header.offsetToPoints) / header.recordLength);
      if (held < header.pointCount) result.warnings.push(`File is truncated: the header says ${header.pointCount} points, the file holds ${held}.`);
    }
    if (readPoints && !header.compressed) {
      const classes = {};
      let colour = false;
      forEachPoint(fd, header, (record) => {
        const point = decodePoint(record, header);
        classes[point.classification] = (classes[point.classification] ?? 0) + 1;
        colour ||= Boolean(point.rgb && (point.rgb[0] || point.rgb[1] || point.rgb[2]));
      });
      Object.assign(result, { classifications: classes, hasColour: colour });
    }
    return result;
  });
}

export default {
  name: "inspect_point_cloud",
  title: "Inspect a point cloud file",
  description:
    "Read a local LAS, LAZ or E57 file: point count, bounds, size, density, coordinate system, scans and warnings. LAZ and E57 are read from their headers. Nothing is uploaded.",
  readOnly: true,
  inputSchema: {
    type: "object",
    properties: {
      path: { type: "string", description: "Path to a .las, .laz or .e57 file." },
      read_points: { type: "boolean", description: "LAS only: also read every point to count classifications and detect colour." },
    },
    required: ["path"],
  },
  /**
   * @param {{path: string, read_points?: boolean}} args
   * @returns {any}
   */
  run({ path, read_points = false }) {
    return extname(path).toLowerCase() === ".e57" ? { format: "E57", ...readE57(path) } : inspectLas(path, read_points);
  },
};

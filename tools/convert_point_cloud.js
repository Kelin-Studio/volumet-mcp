import { closeSync, existsSync, openSync, writeSync } from "node:fs";
import { extname } from "node:path";
import { decodePoint, forEachPoint, withLas } from "./lib/las.js";

const EXTENSIONS = { ".xyz": "xyz", ".txt": "xyz", ".csv": "csv", ".ply": "ply" };

/** 16 bit LAS colour to 8 bit. Some writers store 8 bit values in the 16 bit field. */
const toByte = (value) => (value > 255 ? value >> 8 : value);

function headerLines(format, count, colour) {
  if (format === "csv") return `x,y,z,intensity,classification${colour ? ",red,green,blue" : ""}\n`;
  if (format !== "ply") return "";
  const rgb = colour ? "property uchar red\nproperty uchar green\nproperty uchar blue\n" : "";
  return `ply\nformat ascii 1.0\nelement vertex ${count}\nproperty double x\nproperty double y\nproperty double z\n${rgb}end_header\n`;
}

export default {
  name: "convert_point_cloud",
  title: "Convert LAS to XYZ, CSV or PLY",
  description: "Convert a local LAS file to .xyz, .csv or .ply text. The format follows the output file extension. LAZ input is not supported.",
  readOnly: false,
  inputSchema: {
    type: "object",
    properties: {
      path: { type: "string", description: "Input .las file." },
      output: { type: "string", description: "Output file ending in .xyz, .txt, .csv or .ply." },
      overwrite: { type: "boolean", description: "Allow replacing an existing output file." },
    },
    required: ["path", "output"],
  },
  /** @param {{path: string, output: string, overwrite?: boolean}} args */
  run({ path, output, overwrite = false }) {
    const format = EXTENSIONS[extname(output).toLowerCase()];
    if (!format) throw new Error("output must end in .xyz, .txt, .csv or .ply.");
    if (existsSync(output) && !overwrite) throw new Error(`${output} already exists. Pass overwrite: true to replace it.`);
    return withLas(path, (fd, header) => {
      if (header.compressed) throw new Error("LAZ input is not supported. Decompress it to LAS first.");
      const held = Math.floor((header.fileSize - header.offsetToPoints) / header.recordLength);
      const count = Math.min(header.pointCount, held);
      const colour = [2, 3, 5, 7, 8, 10].includes(header.pointFormat);
      const places = header.scale.map((s) => Math.max(0, Math.min(9, Math.ceil(-Math.log10(s)))));
      const out = openSync(output, "w");
      try {
        let pending = headerLines(format, count, colour);
        const separator = format === "csv" ? "," : " ";
        forEachPoint(fd, header, (record) => {
          const p = decodePoint(record, header);
          const row = [p.x.toFixed(places[0]), p.y.toFixed(places[1]), p.z.toFixed(places[2])];
          if (format === "csv") row.push(String(p.intensity), String(p.classification));
          if (colour && p.rgb && format !== "xyz") row.push(...p.rgb.map((v) => String(toByte(v))));
          pending += `${row.join(separator)}\n`;
          if (pending.length > 1 << 20) {
            writeSync(out, pending);
            pending = "";
          }
        });
        writeSync(out, pending);
        return { output, format, points: count };
      } finally {
        closeSync(out);
      }
    });
  },
};

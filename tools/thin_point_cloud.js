import { closeSync, existsSync, openSync, writeSync } from "node:fs";
import { decodePoint, forEachPoint, readAt, withLas } from "./lib/las.js";

/** Formats 4, 5, 9 and 10 point into waveform data that thinning would break. */
const WAVEFORM_FORMATS = [4, 5, 9, 10];

/** A set that can hold more keys than a single JavaScript Set allows. */
function voxelSet() {
  const shards = Array.from({ length: 64 }, () => new Set());
  return (ix, iy, iz) => {
    const shard = shards[Math.abs((ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791)) % 64];
    const key = `${ix},${iy},${iz}`;
    if (shard.has(key)) return false;
    shard.add(key);
    return true;
  };
}

/**
 * @param {{voxel_size?: number, every_nth?: number}} options
 * @param {ReturnType<typeof import("./lib/las.js").readLasHeader>} header
 * @returns {(record: Buffer, index: number) => boolean}
 */
function chooser({ voxel_size, every_nth }, header) {
  if (every_nth !== undefined) {
    if (!Number.isInteger(every_nth) || every_nth < 2) throw new Error("every_nth must be a whole number of 2 or more.");
    return (_record, index) => index % every_nth === 0;
  }
  if (!(voxel_size > 0)) throw new Error("Give voxel_size (in file units, for example 0.02) or every_nth.");
  const first = voxelSet();
  return (record) => {
    const p = decodePoint(record, header);
    return first(Math.floor(p.x / voxel_size), Math.floor(p.y / voxel_size), Math.floor(p.z / voxel_size));
  };
}

/** Rewrite the point count, per return counts, bounds and EVLR position in a copied header. */
function patchHeader(head, header, { count, byReturn, min, max, evlrStart }) {
  const legacyAllowed = header.pointFormat < 6 && count <= 0xffffffff;
  head.writeUInt32LE(legacyAllowed ? count : 0, 107);
  for (let r = 0; r < 5; r++) head.writeUInt32LE(legacyAllowed ? byReturn[r] : 0, 111 + r * 4);
  [179, 195, 211].forEach((at, i) => head.writeDoubleLE(max[i], at));
  [187, 203, 219].forEach((at, i) => head.writeDoubleLE(min[i], at));
  if (header.minor >= 3) head.writeBigUInt64LE(0n, 227);
  if (header.minor >= 4) {
    head.writeBigUInt64LE(BigInt(evlrStart), 235);
    head.writeBigUInt64LE(BigInt(count), 247);
    for (let r = 0; r < 15; r++) head.writeBigUInt64LE(BigInt(byReturn[r]), 255 + r * 8);
  }
}

export default {
  name: "thin_point_cloud",
  title: "Thin a LAS point cloud",
  description:
    "Make a smaller copy of a local LAS file, keeping one point per voxel (voxel_size) or every Nth point (every_nth). Writes a new LAS file; the original is not changed. LAZ input is not supported.",
  readOnly: false,
  inputSchema: {
    type: "object",
    properties: {
      path: { type: "string", description: "Input .las file." },
      output: { type: "string", description: "Output .las file." },
      voxel_size: { type: "number", description: "Voxel edge in the file's units, usually metres. 0.02 keeps one point per 2 cm cube." },
      every_nth: { type: "integer", description: "Alternative to voxel_size: keep every Nth point." },
      overwrite: { type: "boolean", description: "Allow replacing an existing output file." },
    },
    required: ["path", "output"],
  },
  /** @param {{path: string, output: string, voxel_size?: number, every_nth?: number, overwrite?: boolean}} args */
  run(args) {
    const { path, output, overwrite = false } = args;
    if (existsSync(output) && !overwrite) throw new Error(`${output} already exists. Pass overwrite: true to replace it.`);
    if (path === output) throw new Error("output must differ from the input file.");
    return withLas(path, (fd, header) => {
      if (WAVEFORM_FORMATS.includes(header.pointFormat)) throw new Error(`Point format ${header.pointFormat} carries waveform data and is not supported.`);
      const keep = chooser(args, header);
      const preamble = Buffer.from(readAt(fd, 0, header.offsetToPoints));
      const out = openSync(output, "w");
      try {
        const buffer = Buffer.alloc(Math.max(4 * 1024 * 1024, header.recordLength));
        let used = 0;
        let position = header.offsetToPoints;
        let count = 0;
        const byReturn = new Array(15).fill(0);
        const min = [Infinity, Infinity, Infinity];
        const max = [-Infinity, -Infinity, -Infinity];
        const flush = () => {
          writeSync(out, buffer, 0, used, position);
          position += used;
          used = 0;
        };
        forEachPoint(fd, header, (record, index) => {
          if (!keep(record, index)) return;
          const p = decodePoint(record, header);
          [p.x, p.y, p.z].forEach((v, i) => {
            if (v < min[i]) min[i] = v;
            if (v > max[i]) max[i] = v;
          });
          if (p.returnNumber >= 1) byReturn[p.returnNumber - 1]++;
          if (used + record.length > buffer.length) flush();
          record.copy(buffer, used);
          used += record.length;
          count++;
        });
        flush();
        let evlrStart = 0;
        if (header.evlrCount > 0 && header.evlrStart > 0) {
          const tail = readAt(fd, header.evlrStart, header.fileSize - header.evlrStart);
          writeSync(out, tail, 0, tail.length, position);
          evlrStart = position;
        }
        const empty = count === 0;
        patchHeader(preamble, header, { count, byReturn, min: empty ? [0, 0, 0] : min, max: empty ? [0, 0, 0] : max, evlrStart });
        writeSync(out, preamble, 0, preamble.length, 0);
        return { output, pointsIn: header.pointCount, pointsOut: count, kept: header.pointCount ? Number((count / header.pointCount).toFixed(4)) : 0 };
      } finally {
        closeSync(out);
      }
    });
  },
};

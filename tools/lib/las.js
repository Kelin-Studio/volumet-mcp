// LAS 1.0 to 1.4 reader, written from the ASPRS LAS specification.
// LAZ files share the LAS header and VLRs, so they can be inspected but not decoded here.
import { closeSync, fstatSync, openSync, readSync } from "node:fs";

/** Offset of the red channel inside a point record, by point data format. */
const RGB_OFFSET = { 2: 20, 3: 28, 5: 28, 7: 30, 8: 30, 10: 30 };

/**
 * Read `length` bytes at `position`.
 * @param {number} fd
 * @param {number} position
 * @param {number} length
 */
export function readAt(fd, position, length) {
  const buffer = Buffer.alloc(length);
  const read = readSync(fd, buffer, 0, length, position);
  return buffer.subarray(0, read);
}

const text = (buffer, start, length) => buffer.toString("latin1", start, start + length).replace(/\0[\s\S]*$/, "").trim();

/**
 * Parse the public header block and variable length records.
 * @param {number} fd open file descriptor
 */
export function readLasHeader(fd) {
  const size = fstatSync(fd).size;
  const head = readAt(fd, 0, Math.min(375, size));
  if (head.length < 227 || head.toString("latin1", 0, 4) !== "LASF") throw new Error("Not a LAS or LAZ file (missing LASF signature).");
  const minor = head.readUInt8(25);
  const headerSize = head.readUInt16LE(94);
  const rawFormat = head.readUInt8(104);
  const modern = minor >= 4 && head.length >= 375;
  const legacyCount = head.readUInt32LE(107);
  const header = {
    version: `${head.readUInt8(24)}.${minor}`,
    minor,
    systemId: text(head, 26, 32),
    software: text(head, 58, 32),
    created: { dayOfYear: head.readUInt16LE(90), year: head.readUInt16LE(92) },
    headerSize,
    offsetToPoints: head.readUInt32LE(96),
    vlrCount: head.readUInt32LE(100),
    compressed: (rawFormat & 0x80) !== 0,
    pointFormat: rawFormat & 0x3f,
    recordLength: head.readUInt16LE(105),
    pointCount: modern ? Number(head.readBigUInt64LE(247)) || legacyCount : legacyCount,
    scale: [131, 139, 147].map((at) => head.readDoubleLE(at)),
    offset: [155, 163, 171].map((at) => head.readDoubleLE(at)),
    max: [179, 195, 211].map((at) => head.readDoubleLE(at)),
    min: [187, 203, 219].map((at) => head.readDoubleLE(at)),
    evlrStart: modern ? Number(head.readBigUInt64LE(235)) : 0,
    evlrCount: modern ? head.readUInt32LE(243) : 0,
    fileSize: size,
    vlrs: /** @type {{userId: string, recordId: number, data: Buffer}[]} */ ([]),
  };
  let at = headerSize;
  for (let i = 0; i < header.vlrCount && at + 54 <= header.offsetToPoints; i++) {
    const record = readAt(fd, at, 54);
    const length = record.readUInt16LE(20);
    header.vlrs.push({ userId: text(record, 2, 16), recordId: record.readUInt16LE(18), data: readAt(fd, at + 54, length) });
    at += 54 + length;
  }
  at = header.evlrStart;
  for (let i = 0; i < header.evlrCount && at > 0 && at + 60 <= size; i++) {
    const record = readAt(fd, at, 60);
    const length = Number(record.readBigUInt64LE(20));
    header.vlrs.push({ userId: text(record, 2, 16), recordId: record.readUInt16LE(18), data: readAt(fd, at + 60, Math.min(length, 1 << 20)) });
    at += 60 + length;
  }
  return header;
}

/**
 * Coordinate reference system declared in the file, or null.
 * @param {ReturnType<typeof readLasHeader>} header
 */
export function lasCrs(header) {
  const projection = header.vlrs.filter((v) => v.userId === "LASF_Projection");
  const wkt = projection.find((v) => v.recordId === 2112);
  if (wkt) {
    const value = wkt.data.toString("utf8").replace(/\0+$/, "");
    return { kind: "wkt", name: /^[A-Z_]+\["([^"]+)"/.exec(value)?.[1] ?? "unnamed", value };
  }
  const keys = projection.find((v) => v.recordId === 34735);
  if (!keys) return null;
  for (let at = 8; at + 8 <= keys.data.length; at += 8) {
    const id = keys.data.readUInt16LE(at);
    if (id === 3072 || id === 2048) return { kind: "geotiff", name: `EPSG:${keys.data.readUInt16LE(at + 6)}`, value: "" };
  }
  return { kind: "geotiff", name: "unnamed", value: "" };
}

/**
 * Call `visit` with every raw point record, reading the file in chunks.
 * @param {number} fd
 * @param {ReturnType<typeof readLasHeader>} header
 * @param {(record: Buffer, index: number) => void} visit
 */
export function forEachPoint(fd, header, visit) {
  if (header.compressed) throw new Error("This is a LAZ (compressed) file. Decompress it to LAS first; only the header can be inspected here.");
  const length = header.recordLength;
  if (length < 20) throw new Error(`Invalid point record length ${length}.`);
  const available = Math.floor((header.fileSize - header.offsetToPoints) / length);
  const count = Math.min(header.pointCount, available);
  const perChunk = Math.max(1, Math.floor((4 * 1024 * 1024) / length));
  for (let done = 0; done < count; done += perChunk) {
    const chunk = readAt(fd, header.offsetToPoints + done * length, Math.min(perChunk, count - done) * length);
    for (let at = 0; at + length <= chunk.length; at += length) visit(chunk.subarray(at, at + length), done + at / length);
  }
}

/**
 * Decode the fields most tools need from one record.
 * @param {Buffer} record
 * @param {ReturnType<typeof readLasHeader>} header
 */
export function decodePoint(record, header) {
  const { scale, offset, pointFormat } = header;
  const rgb = RGB_OFFSET[pointFormat];
  const modern = pointFormat >= 6;
  return {
    x: record.readInt32LE(0) * scale[0] + offset[0],
    y: record.readInt32LE(4) * scale[1] + offset[1],
    z: record.readInt32LE(8) * scale[2] + offset[2],
    intensity: record.readUInt16LE(12),
    returnNumber: record.readUInt8(14) & (modern ? 0x0f : 0x07),
    classification: modern ? record.readUInt8(16) : record.readUInt8(15) & 0x1f,
    rgb: rgb === undefined ? null : [record.readUInt16LE(rgb), record.readUInt16LE(rgb + 2), record.readUInt16LE(rgb + 4)],
  };
}

/**
 * Open a LAS or LAZ file, run `work`, always close it.
 * @template T
 * @param {string} path
 * @param {(fd: number, header: ReturnType<typeof readLasHeader>) => T} work
 */
export function withLas(path, work) {
  const fd = openSync(path, "r");
  try {
    return work(fd, readLasHeader(fd));
  } finally {
    closeSync(fd);
  }
}

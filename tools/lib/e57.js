// E57 metadata reader, written from the ASTM E2807 file layout:
// a 48 byte header, then 1024 byte pages whose last 4 bytes are a checksum.
// Only the XML section is read (scan list, point counts, bounds, fields).
import { closeSync, openSync } from "node:fs";
import { readAt } from "./las.js";

/** @typedef {{name: string, attrs: Record<string, string>, text: string, children: XmlNode[]}} XmlNode */

/**
 * Minimal XML parser for the E57 XML section (elements, attributes, text, CDATA).
 * @param {string} source
 * @returns {XmlNode}
 */
export function parseXml(source) {
  /** @type {XmlNode} */
  const root = { name: "#root", attrs: {}, text: "", children: [] };
  const stack = [root];
  const token = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=]+\s*=\s*"[^"]*")*)\s*(\/?)>|([^<]+)/g;
  for (let m = token.exec(source); m; m = token.exec(source)) {
    const [, cdata, closing, opening, attrs, selfClosing, plain] = m;
    const current = stack[stack.length - 1];
    if (cdata !== undefined) current.text += cdata;
    else if (closing) {
      if (stack.length > 1) stack.pop();
    } else if (opening) {
      const node = { name: opening, attrs: {}, text: "", children: [] };
      for (const a of attrs.matchAll(/([^\s=]+)\s*=\s*"([^"]*)"/g)) node.attrs[a[1]] = a[2];
      current.children.push(node);
      if (!selfClosing) stack.push(node);
    } else if (plain && plain.trim()) current.text += plain.trim();
  }
  return root;
}

const child = (node, name) => node?.children.find((c) => c.name === name);

/** @param {XmlNode | undefined} node numeric value; an empty element means zero in E57 */
const number = (node) => (node ? Number(node.text || 0) : undefined);

/**
 * Read the XML section of an E57 file, skipping page checksums.
 * @param {string} path
 */
export function readE57Xml(path) {
  const fd = openSync(path, "r");
  try {
    const head = readAt(fd, 0, 48);
    if (head.length < 48 || head.toString("latin1", 0, 8) !== "ASTM-E57") throw new Error("Not an E57 file (missing ASTM-E57 signature).");
    const version = `${head.readUInt32LE(8)}.${head.readUInt32LE(12)}`;
    let at = Number(head.readBigUInt64LE(24));
    let remaining = Number(head.readBigUInt64LE(32));
    const pageSize = Number(head.readBigUInt64LE(40));
    if (pageSize < 16 || pageSize > 65536 || remaining > 64 * 1024 * 1024) throw new Error("E57 header is damaged or the XML section is unreasonably large.");
    const payload = pageSize - 4;
    const parts = [];
    while (remaining > 0) {
      const take = Math.min(remaining, payload - (at % pageSize));
      const part = readAt(fd, at, take);
      if (part.length === 0) throw new Error("E57 file is truncated inside the XML section.");
      parts.push(part);
      remaining -= part.length;
      at += part.length;
      if (at % pageSize === payload) at += 4;
    }
    return { version, xml: Buffer.concat(parts).toString("utf8") };
  } finally {
    closeSync(fd);
  }
}

/**
 * Summarise the scans and images in an E57 file.
 * @param {string} path
 */
export function readE57(path) {
  const { version, xml } = readE57Xml(path);
  const root = child(parseXml(xml), "e57Root");
  if (!root) throw new Error("E57 XML has no e57Root element.");
  const scans = (child(root, "data3D")?.children ?? []).map((scan, index) => {
    const points = child(scan, "points");
    const bounds = child(scan, "cartesianBounds");
    const pose = child(child(scan, "pose"), "translation");
    return {
      name: child(scan, "name")?.text || `scan ${index + 1}`,
      pointCount: Number(points?.attrs.recordCount ?? 0),
      fields: child(points, "prototype")?.children.map((c) => c.name) ?? [],
      bounds: bounds
        ? {
            min: ["x", "y", "z"].map((a) => number(child(bounds, `${a}Minimum`))),
            max: ["x", "y", "z"].map((a) => number(child(bounds, `${a}Maximum`))),
          }
        : null,
      position: pose ? ["x", "y", "z"].map((a) => number(child(pose, a))) : null,
      sensor: [child(scan, "sensorVendor")?.text, child(scan, "sensorModel")?.text].filter(Boolean).join(" ") || null,
    };
  });
  return {
    version,
    crs: child(root, "coordinateMetadata")?.text || null,
    scans,
    imageCount: child(root, "images2D")?.children.length ?? 0,
    pointCount: scans.reduce((sum, s) => sum + s.pointCount, 0),
  };
}

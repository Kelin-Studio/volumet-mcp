// Builds small LAS and IFC fixtures in memory so tests need no binary files.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const tempDir = () => mkdtempSync(join(tmpdir(), "volumet-tools-"));

/**
 * Write a LAS file. Version 1.2 point format 3 by default; minor 4 uses format 6.
 * @param {string} path
 * @param {{x: number, y: number, z: number, classification?: number, returnNumber?: number}[]} points
 * @param {{minor?: number, withCrs?: boolean}} [options]
 */
export function writeLas(path, points, { minor = 2, withCrs = false } = {}) {
  const modern = minor >= 4;
  const format = modern ? 6 : 3;
  const recordLength = modern ? 30 : 34;
  const headerSize = modern ? 375 : 227;
  const vlr = withCrs ? Buffer.concat([Buffer.alloc(54), Buffer.from('PROJCS["SVY21",GEOGCS["WGS 84"]]\0')]) : Buffer.alloc(0);
  if (withCrs) {
    vlr.write("LASF_Projection", 2, "latin1");
    vlr.writeUInt16LE(2112, 18);
    vlr.writeUInt16LE(vlr.length - 54, 20);
  }
  const header = Buffer.alloc(headerSize);
  header.write("LASF", 0, "latin1");
  header.writeUInt8(1, 24);
  header.writeUInt8(minor, 25);
  header.write("test", 26, "latin1");
  header.writeUInt16LE(headerSize, 94);
  header.writeUInt32LE(headerSize + vlr.length, 96);
  header.writeUInt32LE(withCrs ? 1 : 0, 100);
  header.writeUInt8(format, 104);
  header.writeUInt16LE(recordLength, 105);
  const scale = 0.001;
  [131, 139, 147].forEach((at) => header.writeDoubleLE(scale, at));
  const axis = ["x", "y", "z"];
  const min = axis.map((a) => Math.min(...points.map((p) => p[a])));
  const max = axis.map((a) => Math.max(...points.map((p) => p[a])));
  [179, 195, 211].forEach((at, i) => header.writeDoubleLE(max[i], at));
  [187, 203, 219].forEach((at, i) => header.writeDoubleLE(min[i], at));
  if (modern) header.writeBigUInt64LE(BigInt(points.length), 247);
  else header.writeUInt32LE(points.length, 107);
  const body = Buffer.alloc(points.length * recordLength);
  points.forEach((p, i) => {
    const at = i * recordLength;
    body.writeInt32LE(Math.round(p.x / scale), at);
    body.writeInt32LE(Math.round(p.y / scale), at + 4);
    body.writeInt32LE(Math.round(p.z / scale), at + 8);
    body.writeUInt16LE(100, at + 12);
    body.writeUInt8(p.returnNumber ?? 1, at + 14);
    body.writeUInt8(p.classification ?? 0, at + (modern ? 16 : 15));
    if (!modern) for (let c = 0; c < 3; c++) body.writeUInt16LE(65535, at + 28 + c * 2); // format 3 colour
  });
  writeFileSync(path, Buffer.concat([header, vlr, body]));
}

/** A 10 x 10 x 1 grid of points one centimetre apart in x and y. */
export function gridPoints(columns = 10, rows = 10) {
  const points = [];
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) points.push({ x: 100 + i * 0.01, y: 200 + j * 0.01, z: 5, classification: j % 2 ? 2 : 6 });
  return points;
}

/** A small but complete IFC4 file. Pass overrides to break it. */
export function ifcText({ schema = "IFC4", crs = "EPSG:3414", proxies = 0, duplicateGuid = false } = {}) {
  const guid = (n) => `'${String(n).padStart(22, "0")}'`;
  const lines = [
    "ISO-10303-21;",
    "HEADER;",
    `FILE_SCHEMA(('${schema}'));`,
    "ENDSEC;",
    "DATA;",
    `#1=IFCPROJECT(${guid(1)},$,'Test; project',$,$,$,$,$,#2);`,
    "#2=IFCUNITASSIGNMENT((#3));",
    "#3=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);",
    `#4=IFCSITE(${guid(2)},$,'Site',$,$,$,$,$,.ELEMENT.,$,$,$,$,$);`,
    `#5=IFCBUILDING(${guid(duplicateGuid ? 2 : 3)},$,'Block A',$,$,$,$,$,.ELEMENT.,$,$,$);`,
    `#6=IFCBUILDINGSTOREY(${guid(4)},$,'Level 1',$,$,$,$,$,.ELEMENT.,0.);`,
    `#7=IFCSPACE(${guid(5)},$,'Office',$,$,$,$,$,.ELEMENT.,.INTERNAL.,$);`,
    `#8=IFCWALL(${guid(6)},$,'Wall',$,$,$,$,$,$);`,
    `#9=IFCRELCONTAINEDINSPATIALSTRUCTURE(${guid(7)},$,$,$,(#8),#6);`,
    `#10=IFCPROJECTEDCRS('${crs}',$,$,$,$,$,#3);`,
    "#11=IFCMAPCONVERSION(#12,#10,30000.,30000.,0.,1.,0.,1.);",
    "#12=IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,#13,$);",
    "#13=IFCAXIS2PLACEMENT3D(#14,$,$);",
    "#14=IFCCARTESIANPOINT((0.,0.,0.));",
    `#15=IFCPROPERTYSET(${guid(8)},$,'SGPset_Wall',$,());`,
  ];
  for (let i = 0; i < proxies; i++) lines.push(`#${20 + i}=IFCBUILDINGELEMENTPROXY(${guid(100 + i)},$,'Thing',$,$,$,$,$,$);`);
  lines.push("ENDSEC;", "END-ISO-10303-21;");
  return lines.join("\n");
}

export function writeIfc(path, options) {
  writeFileSync(path, ifcText(options));
}

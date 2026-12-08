import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import convertPointCloud from "../convert_point_cloud.js";
import inspectPointCloud from "../inspect_point_cloud.js";
import thinPointCloud from "../thin_point_cloud.js";
import { gridPoints, tempDir, writeLas } from "./helpers.js";

test("inspect reads a LAS 1.2 header", () => {
  const dir = tempDir();
  const file = join(dir, "a.las");
  writeLas(file, gridPoints());
  const result = inspectPointCloud.run({ path: file });
  assert.equal(result.format, "LAS");
  assert.equal(result.version, "1.2");
  assert.equal(result.pointCount, 100);
  assert.deepEqual(result.bounds.min, [100, 200, 5]);
  assert.deepEqual(result.bounds.max, [100.09, 200.09, 5]);
  assert.match(result.warnings[0], /No coordinate reference system/);
});

test("inspect reads the CRS and classifications", () => {
  const dir = tempDir();
  const file = join(dir, "crs.las");
  writeLas(file, gridPoints(), { withCrs: true });
  const result = inspectPointCloud.run({ path: file, read_points: true });
  assert.equal(result.crs, "SVY21");
  assert.deepEqual(result.classifications, { 2: 50, 6: 50 });
  assert.equal(result.hasColour, true);
  assert.deepEqual(result.warnings, []);
});

test("inspect reads LAS 1.4 with a 64 bit point count", () => {
  const dir = tempDir();
  const file = join(dir, "modern.las");
  writeLas(file, gridPoints(), { minor: 4 });
  const result = inspectPointCloud.run({ path: file, read_points: true });
  assert.equal(result.version, "1.4");
  assert.equal(result.pointCount, 100);
  assert.equal(result.pointFormat, 6);
});

test("inspect warns when the file is truncated", () => {
  const dir = tempDir();
  const file = join(dir, "cut.las");
  writeLas(file, gridPoints());
  writeFileSync(file, readFileSync(file).subarray(0, 227 + 34 * 40));
  assert.match(inspectPointCloud.run({ path: file }).warnings.join(" "), /truncated/);
});

test("inspect rejects files that are not LAS", () => {
  const file = join(tempDir(), "x.las");
  writeFileSync(file, "hello world, this is not a point cloud at all".repeat(10));
  assert.throws(() => inspectPointCloud.run({ path: file }), /LASF/);
});

test("thin by voxel keeps one point per cube", () => {
  const dir = tempDir();
  const input = join(dir, "in.las");
  const output = join(dir, "out.las");
  writeLas(input, gridPoints());
  const result = thinPointCloud.run({ path: input, output, voxel_size: 1 });
  assert.equal(result.pointsIn, 100);
  assert.equal(result.pointsOut, 1, "all points sit inside one 1 m cube");
  const fine = thinPointCloud.run({ path: input, output: join(dir, "fine.las"), voxel_size: 0.001 });
  assert.equal(fine.pointsOut, 100, "every point is in its own 1 mm cube");
});

test("thin by every_nth writes a valid LAS with correct header", () => {
  const dir = tempDir();
  const input = join(dir, "in.las");
  const output = join(dir, "out.las");
  writeLas(input, gridPoints());
  const result = thinPointCloud.run({ path: input, output, every_nth: 10 });
  assert.equal(result.pointsOut, 10);
  const check = inspectPointCloud.run({ path: output, read_points: true });
  assert.equal(check.pointCount, 10);
  assert.equal(check.warnings.filter((w) => /truncated/.test(w)).length, 0);
  assert.equal(check.bounds.min[0], 100);
});

test("thin works on LAS 1.4 and keeps the 64 bit count", () => {
  const dir = tempDir();
  const input = join(dir, "in.las");
  const output = join(dir, "out.las");
  writeLas(input, gridPoints(), { minor: 4 });
  thinPointCloud.run({ path: input, output, every_nth: 4 });
  assert.equal(inspectPointCloud.run({ path: output }).pointCount, 25);
});

test("thin refuses to overwrite and to replace its input", () => {
  const dir = tempDir();
  const input = join(dir, "in.las");
  writeLas(input, gridPoints());
  assert.throws(() => thinPointCloud.run({ path: input, output: input, every_nth: 2 }), /already exists/);
  assert.throws(() => thinPointCloud.run({ path: input, output: input, every_nth: 2, overwrite: true }), /differ/);
  assert.throws(() => thinPointCloud.run({ path: input, output: join(dir, "o.las") }), /voxel_size/);
});

test("convert writes CSV, XYZ and PLY", () => {
  const dir = tempDir();
  const input = join(dir, "in.las");
  writeLas(input, gridPoints(2, 2));
  const csv = join(dir, "o.csv");
  convertPointCloud.run({ path: input, output: csv });
  const rows = readFileSync(csv, "utf8").trim().split("\n");
  assert.equal(rows[0], "x,y,z,intensity,classification,red,green,blue");
  assert.equal(rows.length, 5);
  assert.equal(rows[1], "100.000,200.000,5.000,100,6,255,255,255");
  const xyz = join(dir, "o.xyz");
  convertPointCloud.run({ path: input, output: xyz });
  assert.equal(readFileSync(xyz, "utf8").trim().split("\n")[0], "100.000 200.000 5.000");
  const ply = join(dir, "o.ply");
  convertPointCloud.run({ path: input, output: ply });
  assert.match(readFileSync(ply, "utf8"), /^ply\nformat ascii 1\.0\nelement vertex 4\n/);
  assert.equal(existsSync(ply), true);
  assert.throws(() => convertPointCloud.run({ path: input, output: ply }), /already exists/);
  assert.throws(() => convertPointCloud.run({ path: input, output: join(dir, "o.obj") }), /must end in/);
});

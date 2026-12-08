import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import checkIfc from "../check_ifc.js";
import convertCoordinates, { toSvy21, toWgs84 } from "../convert_coordinates.js";
import convertUnits from "../convert_units.js";
import { TOOLS } from "../index.js";
import planScan from "../plan_scan.js";
import { handle } from "../server.js";
import { tempDir, writeIfc } from "./helpers.js";

test("SVY21 origin maps to its false easting and northing", () => {
  const { easting, northing } = toSvy21(1 + 22 / 60, 103 + 50 / 60);
  assert.ok(Math.abs(easting - 28001.642) < 1e-6);
  assert.ok(Math.abs(northing - 38744.572) < 1e-6);
});

test("SVY21 matches PROJ (pyproj, EPSG:4326 to EPSG:3414) to under a millimetre", () => {
  const cases = [
    [1.2834, 103.8607, 31047.32639923869, 29537.38747048614],
    [1.4043, 103.793, 23513.094997383945, 42905.9137282861],
  ];
  for (const [lat, lon, easting, northing] of cases) {
    const got = toSvy21(lat, lon);
    assert.ok(Math.abs(got.easting - easting) < 1e-3 && Math.abs(got.northing - northing) < 1e-3);
  }
});

test("SVY21 round trip is accurate to a millimetre", () => {
  for (const [lat, lon] of [[1.2834, 103.8607], [1.4043, 103.793], [1.3521, 103.8198], [1.2494, 103.6303]]) {
    const { easting, northing } = toSvy21(lat, lon);
    const back = toWgs84(easting, northing);
    assert.ok(Math.abs(back.latitude - lat) < 1e-8, `lat ${lat}`);
    assert.ok(Math.abs(back.longitude - lon) < 1e-8, `lon ${lon}`);
  }
});

test("convert_coordinates handles lists and warns outside Singapore", () => {
  const out = convertCoordinates.run({ from: "wgs84", points: [[1.3521, 103.8198]] });
  assert.equal(out.to, "svy21");
  assert.ok(out.results[0].easting > 20000 && out.results[0].easting < 40000);
  const swapped = convertCoordinates.run({ from: "svy21", points: [[100, 200]] });
  assert.match(swapped.warnings[0], /outside Singapore/);
  assert.throws(() => convertCoordinates.run({ from: "svy21", points: [] }), /non-empty/);
});

test("convert_units converts and rejects mixed kinds", () => {
  assert.equal(convertUnits.run({ value: 1000, from: "ft2", to: "m2" }).result, 92.90304);
  assert.equal(convertUnits.run({ value: 1, from: "acre", to: "hectare" }).result, 0.404685642240);
  assert.equal(convertUnits.run({ value: 2, from: "m", to: "mm" }).result, 2000);
  assert.throws(() => convertUnits.run({ value: 1, from: "m", to: "m2" }), /Cannot convert/);
  assert.throws(() => convertUnits.run({ value: 1, from: "mile", to: "m" }), /Unknown unit/);
});

test("plan_scan picks scanners and returns labelled assumptions", () => {
  const indoor = planScan.run({ area_m2: 1000 });
  assert.equal(indoor.scanner.id, "lixel-k2");
  assert.ok(indoor.onSiteHours > 0 && indoor.estimatedPoints > 0 && indoor.averagePointSpacingMm > 0);
  assert.equal(indoor.assumptions.walking_speed_ms, 0.6);
  assert.equal(planScan.run({ area_m2: 200, accuracy_mm: 3 }).scanner.id, "leica-blk360-g2");
  assert.equal(planScan.run({ area_m2: 200, accuracy_mm: 3 }).stations, 5);
  assert.equal(planScan.run({ area_m2: 5000, environment: "outdoor" }).scanner.id, "lixel-l2-pro");
  assert.equal(planScan.run({ area_m2: 100, deliverable: "virtual-tour" }).scanner.id, "matterport-pro3");
  const slower = planScan.run({ area_m2: 1000, walking_speed_ms: 0.3 });
  assert.ok(slower.onSiteHours > indoor.onSiteHours);
  assert.throws(() => planScan.run({ area_m2: 0 }), /greater than 0/);
});

test("check_ifc passes a clean model", () => {
  const file = join(tempDir(), "ok.ifc");
  writeIfc(file);
  const result = checkIfc.run({ path: file });
  assert.equal(result.summary.fail, 0, JSON.stringify(result.findings.filter((f) => f.level === "fail")));
  assert.ok(result.findings.some((f) => f.check === "georeference" && f.level === "pass"));
  assert.ok(result.findings.some((f) => f.check === "property_sets" && f.level === "pass"));
  assert.equal(result.entities > 10, true);
});

test("check_ifc reports a bad schema, proxies, wrong CRS and duplicate ids", () => {
  const file = join(tempDir(), "bad.ifc");
  writeIfc(file, { schema: "IFC2X3", crs: "Local grid", proxies: 3, duplicateGuid: true });
  const { findings } = checkIfc.run({ path: file });
  const level = (check) => findings.filter((f) => f.check === check).map((f) => f.level);
  assert.deepEqual(level("schema"), ["fail"]);
  assert.deepEqual(level("proxies"), ["warn"]);
  assert.ok(level("georeference").includes("warn"));
  assert.deepEqual(level("guids"), ["fail"]);
});

test("check_ifc is not fooled by semicolons inside names", () => {
  const file = join(tempDir(), "semi.ifc");
  writeIfc(file);
  const { findings } = checkIfc.run({ path: file });
  assert.ok(findings.some((f) => f.check === "structure" && /1 project/.test(f.detail)));
});

test("MCP server answers initialize, tools/list and tools/call", () => {
  const init = handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.equal(init.result.serverInfo.name, "volumet-tools");
  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  const list = handle({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(list.result.tools.length, TOOLS.length);
  for (const tool of list.result.tools) {
    assert.match(tool.name, /^[a-z_]+$/);
    assert.ok(tool.description.length > 20);
    assert.equal(tool.inputSchema.type, "object");
    assert.equal(typeof tool.annotations.readOnlyHint, "boolean");
  }
  const call = handle({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "convert_units", arguments: { value: 1, from: "m", to: "cm" } } });
  assert.equal(call.result.structuredContent.result, 100);
  const failed = handle({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "convert_units", arguments: { value: 1, from: "m", to: "kg" } } });
  assert.equal(failed.result.isError, true);
  assert.equal(handle({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "nope" } }).error.code, -32602);
  assert.equal(handle({ jsonrpc: "2.0", id: 6, method: "nope" }).error.code, -32601);
});

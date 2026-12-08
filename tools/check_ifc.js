// Pre-submission hygiene check for an IFC model. It is not the CORENET X
// validation and does not check the IFC-SG object and property requirements.
import { readFileSync, statSync } from "node:fs";
import { readStep } from "./lib/step.js";

const MAX_BYTES = 400 * 1024 * 1024;
const ref = (value) => (value && typeof value === "object" && "ref" in value ? value.ref : null);

/** @typedef {{level: "fail" | "warn" | "pass", check: string, detail: string}} Finding */

function checkSchema(model, add) {
  const schema = model.schema.toUpperCase();
  if (schema.startsWith("IFC4")) add("pass", "schema", `Schema is ${model.schema}.`);
  else add("fail", "schema", `Schema is ${model.schema || "not declared"}. IFC-SG is built on IFC4, so re-export as IFC4.`);
}

function checkStructure(model, add) {
  for (const [type, label] of [["IFCPROJECT", "project"], ["IFCSITE", "site"], ["IFCBUILDING", "building"], ["IFCBUILDINGSTOREY", "storey"]]) {
    const count = model.byType.get(type)?.length ?? 0;
    if (count === 0) add("fail", "structure", `No ${label} (${type}) in the model.`);
    else if (type === "IFCPROJECT" && count > 1) add("fail", "structure", `${count} projects; a file must have exactly one.`);
    else add("pass", "structure", `${count} ${label} entit${count === 1 ? "y" : "ies"}.`);
  }
}

function checkUnits(model, add) {
  const length = model.entities("IFCSIUNIT").find((u) => u.args[1] === ".LENGTHUNIT.");
  if (!length) return add("warn", "units", "No SI length unit found. Confirm the model is metric.");
  const prefix = typeof length.args[2] === "string" ? length.args[2].replaceAll(".", "").toLowerCase() : "";
  add("pass", "units", `Length unit is ${prefix}metre.`);
}

function checkGeoreference(model, add) {
  const conversion = model.entities("IFCMAPCONVERSION")[0];
  const crs = model.entities("IFCPROJECTEDCRS")[0];
  if (!conversion || !crs) {
    return add("fail", "georeference", "No IfcMapConversion and IfcProjectedCRS pair. Set SVY21 (EPSG:3414) survey coordinates before export.");
  }
  const name = String(crs.args[0] ?? "");
  if (!/3414|SVY ?21/i.test(name)) add("warn", "georeference", `Projected CRS is "${name}", not SVY21 (EPSG:3414).`);
  const unit = Math.abs(Number(conversion.args[2])) > 200000 ? 0.001 : 1;
  const easting = Number(conversion.args[2]) * unit;
  const northing = Number(conversion.args[3]) * unit;
  if (easting > 0 && easting < 60000 && northing > 15000 && northing < 55000) {
    add("pass", "georeference", `Origin at E ${easting.toFixed(3)}, N ${northing.toFixed(3)} (${name}).`);
  } else add("warn", "georeference", `Origin E ${easting}, N ${northing} is outside the usual SVY21 range for Singapore.`);
}

function checkSpaces(model, add) {
  const spaces = model.entities("IFCSPACE");
  const unnamed = spaces.filter((s) => !s.args[2] && !s.args[7]);
  if (unnamed.length) add("warn", "spaces", `${unnamed.length} of ${spaces.length} spaces have no name.`);
  else if (spaces.length) add("pass", "spaces", `${spaces.length} named spaces.`);
  else add("warn", "spaces", "No IfcSpace entities. Area based checks need spaces.");
}

function checkElements(model, add) {
  const proxies = model.byType.get("IFCBUILDINGELEMENTPROXY")?.length ?? 0;
  if (proxies) add("warn", "proxies", `${proxies} IfcBuildingElementProxy elements. Map them to real IFC classes.`);
  else add("pass", "proxies", "No building element proxies.");
  const placed = new Set();
  for (const rel of model.entities("IFCRELCONTAINEDINSPATIALSTRUCTURE")) for (const item of rel.args[4] ?? []) placed.add(ref(item));
  for (const type of ["IFCRELAGGREGATES", "IFCRELNESTS"]) {
    for (const rel of model.entities(type)) for (const item of rel.args[5] ?? []) placed.add(ref(item));
  }
  const elements = [...model.byType.keys()]
    .filter((t) => /^IFC(WALL|WALLSTANDARDCASE|SLAB|DOOR|WINDOW|COLUMN|BEAM|ROOF|STAIR|RAILING|COVERING|BUILDINGELEMENTPROXY)$/.test(t))
    .flatMap((t) => model.byType.get(t) ?? []);
  const loose = elements.filter((e) => !placed.has(e.id)).length;
  if (loose) add("warn", "containment", `${loose} of ${elements.length} main elements are not assigned to a storey or parent.`);
  else add("pass", "containment", `${elements.length} main elements are all assigned.`);
}

function checkGuids(model, add) {
  const seen = new Set();
  let duplicates = 0;
  for (const list of model.byType.values()) {
    for (const { raw } of list) {
      // Rooted entities start with a 22 character GlobalId.
      const guid = /^\(\s*'([0-9A-Za-z_$]{22})'/.exec(raw)?.[1];
      if (!guid) continue;
      if (seen.has(guid)) duplicates++;
      seen.add(guid);
    }
  }
  if (duplicates) add("fail", "guids", `${duplicates} duplicate GlobalIds.`);
  else add("pass", "guids", `${seen.size} GlobalIds, no duplicates.`);
}

function checkPropertySets(model, add) {
  const names = model.entities("IFCPROPERTYSET").map((p) => String(p.args[2] ?? ""));
  const sg = names.filter((n) => n.startsWith("SGPset_")).length;
  if (sg) add("pass", "property_sets", `${sg} of ${names.length} property sets are SGPset_ sets.`);
  else add("warn", "property_sets", "No SGPset_ property sets. IFC-SG submissions carry Singapore property sets; check the export mapping.");
}

export default {
  name: "check_ifc",
  title: "Check an IFC model before submission",
  description:
    "Check a local .ifc file for common problems before a Singapore CORENET X submission: schema, project structure, units, SVY21 georeferencing, spaces, proxies, containment, duplicate IDs and SGPset property sets. Not an official validation.",
  readOnly: true,
  inputSchema: {
    type: "object",
    properties: { path: { type: "string", description: "Path to an .ifc file." } },
    required: ["path"],
  },
  /** @param {{path: string}} args */
  run({ path }) {
    if (statSync(path).size > MAX_BYTES) throw new Error("File is over 400 MB. Split the model by discipline and check each part.");
    const model = readStep(readFileSync(path, "utf8"));
    const findings = /** @type {Finding[]} */ ([]);
    const add = (level, check, detail) => findings.push({ level, check, detail });
    for (const check of [checkSchema, checkStructure, checkUnits, checkGeoreference, checkSpaces, checkElements, checkGuids, checkPropertySets]) {
      check(model, add);
    }
    const count = (level) => findings.filter((f) => f.level === level).length;
    return {
      schema: model.schema,
      entities: model.count,
      summary: { fail: count("fail"), warn: count("warn"), pass: count("pass") },
      findings,
      note: "Hygiene check only. Use the CORENET X model checker and buildingSMART validation for the official result.",
    };
  },
};

import checkIfc from "./check_ifc.js";
import convertCoordinates from "./convert_coordinates.js";
import convertPointCloud from "./convert_point_cloud.js";
import convertUnits from "./convert_units.js";
import inspectPointCloud from "./inspect_point_cloud.js";
import planScan from "./plan_scan.js";
import thinPointCloud from "./thin_point_cloud.js";

export const VERSION = "1.1.0";

/** Every free tool, in the order clients list them. */
export const TOOLS = [inspectPointCloud, thinPointCloud, convertPointCloud, checkIfc, planScan, convertCoordinates, convertUnits];

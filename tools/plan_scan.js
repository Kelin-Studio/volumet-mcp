// Planning arithmetic for scan time, point spacing and scanner choice.
// Point rates are manufacturer figures. Walking speed, line spacing, area per
// tripod station and the surface factor are rules of thumb that callers can override.

const SCANNERS = {
  "lixel-k2": { name: "XGRIDS Lixel K2", type: "handheld", pointsPerSecond: 200000 },
  "lixel-l2-pro": { name: "XGRIDS Lixel L2 Pro (32 channel)", type: "handheld", pointsPerSecond: 640000 },
  "leica-blk360-g2": { name: "Leica BLK360 G2", type: "tripod", pointsPerSecond: 680000 },
  "matterport-pro3": { name: "Matterport Pro3", type: "tripod", pointsPerSecond: 100000 },
};

function recommend({ accuracy_mm, deliverable, environment }) {
  if (accuracy_mm !== undefined && accuracy_mm < 10) {
    return { id: "leica-blk360-g2", why: "Tolerances under 10 mm call for a tripod scanner; handheld SLAM is centimetre class." };
  }
  if (deliverable === "virtual-tour") return { id: "matterport-pro3", why: "A navigable virtual tour is what the Pro3 produces." };
  if (environment === "corridor" || environment === "outdoor") {
    return { id: "lixel-l2-pro", why: "Long linear or open sites benefit from longer range and a higher point rate." };
  }
  return { id: "lixel-k2", why: "Interiors and building-scale capture at centimetre accuracy are fastest on a handheld SLAM scanner." };
}

const round = (value, places = 1) => Number(value.toFixed(places));

export default {
  name: "plan_scan",
  title: "Plan a laser scan",
  description:
    "Estimate on-site scan time, point count, average point spacing and a suitable scanner for a floor area. A planning aid with stated assumptions, not a quote.",
  readOnly: true,
  inputSchema: {
    type: "object",
    properties: {
      area_m2: { type: "number", description: "Floor or site area in square metres." },
      environment: { type: "string", enum: ["indoor", "outdoor", "corridor"], description: "Default indoor." },
      deliverable: { type: "string", enum: ["point-cloud", "as-built", "bim", "virtual-tour"] },
      accuracy_mm: { type: "number", description: "Required tolerance in millimetres." },
      scanner: { type: "string", enum: Object.keys(SCANNERS), description: "Override the recommended scanner." },
      walking_speed_ms: { type: "number", description: "Handheld walking speed, default 0.6 m/s." },
      line_spacing_m: { type: "number", description: "Handheld distance between walked lines, default 5 m indoors and 12 m outdoors." },
      area_per_station_m2: { type: "number", description: "Tripod area covered per station, default 40 m2 indoors and 150 m2 outdoors." },
      minutes_per_station: { type: "number", description: "Tripod scan plus move time, default 3 minutes." },
    },
    required: ["area_m2"],
  },
  /**
   * @param {Record<string, any>} args
   * @returns {any}
   */
  run(args) {
    const { area_m2, environment = "indoor", accuracy_mm, deliverable, scanner } = args;
    if (!(area_m2 > 0)) throw new Error("area_m2 must be greater than 0.");
    const pick = scanner ? { id: scanner, why: "Chosen by you." } : recommend({ accuracy_mm, deliverable, environment });
    const device = SCANNERS[pick.id];
    if (!device) throw new Error(`Unknown scanner. Use one of: ${Object.keys(SCANNERS).join(", ")}.`);
    const open = environment !== "indoor";
    let minutes;
    let assumptions;
    let stations = null;
    let capturingSeconds;
    if (device.type === "handheld") {
      const speed = args.walking_speed_ms ?? 0.6;
      const spacing = args.line_spacing_m ?? (open ? 12 : 5);
      if (!(speed > 0 && spacing > 0)) throw new Error("walking_speed_ms and line_spacing_m must be greater than 0.");
      // 1.3 allows for loop closures and doubling back.
      capturingSeconds = ((area_m2 / spacing) * 1.3) / speed;
      minutes = capturingSeconds / 60 + 15;
      assumptions = { walking_speed_ms: speed, line_spacing_m: spacing, loop_closure_factor: 1.3, setup_minutes: 15 };
    } else {
      const perStation = args.area_per_station_m2 ?? (open ? 150 : 40);
      const each = args.minutes_per_station ?? 3;
      if (!(perStation > 0 && each > 0)) throw new Error("area_per_station_m2 and minutes_per_station must be greater than 0.");
      stations = Math.max(1, Math.ceil(area_m2 / perStation));
      minutes = stations * each + 15;
      capturingSeconds = stations * 30;
      assumptions = { area_per_station_m2: perStation, minutes_per_station: each, capture_seconds_per_station: 30, setup_minutes: 15 };
    }
    // Half of emitted points are taken to survive range and noise filtering.
    const points = device.pointsPerSecond * capturingSeconds * 0.5;
    const surface = area_m2 * (open ? 1.5 : 3.5);
    return {
      scanner: { id: pick.id, name: device.name, why: pick.why },
      onSiteHours: round(minutes / 60),
      onSiteDays: Math.max(1, Math.ceil(minutes / 360)),
      stations,
      estimatedPoints: Math.round(points),
      averagePointSpacingMm: round(Math.sqrt(surface / points) * 1000),
      assumptions: { ...assumptions, usable_point_fraction: 0.5, surface_area_factor: open ? 1.5 : 3.5, scan_hours_per_day: 6 },
      note: "Planning estimate only. Access, clutter and control survey change the real figure. For rental rates or a quote use the Volumet hosted tools or https://www.volumet.net/contact.",
    };
  },
};

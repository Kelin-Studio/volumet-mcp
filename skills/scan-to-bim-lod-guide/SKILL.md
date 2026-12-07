---
name: scan-to-bim-lod-guide
description: Choose a level of development (LOD 200, 300 or 350) for a Scan-to-BIM or as-built Revit or IFC model, and write the LOD, tolerance and coordinate-system lines of a brief. Use when someone asks what LOD they need, how accurate a scan model is, or how to specify a Scan-to-BIM job.
---

# Choosing a LOD for Scan-to-BIM

Start from what the model is for, then pick the lowest level that serves it.

| LOD | What it means | Typical use |
| --- | --- | --- |
| 200 | Approximate geometry: generic elements with roughly the right size, shape and position | Early design basis, massing, facilities location finding |
| 300 | Accurate geometry: specific objects, true in size, shape, location and orientation to the stated tolerance | Renovation and as-built work, the usual choice |
| 350 | LOD 300 plus how elements connect and interface: supports, connections, penetrations | Coordination-grade models, only for the element groups where interfaces matter |

How to apply it:

1. Call `recommend_scan_service` with `deliverable: "revit_or_ifc_model"` and the `lod` the user is leaning towards. The reply includes `lod_guide` and `scan_to_bim_tips` and says which levels have a published price (LOD 200) and which are quoted per project (300 and above).
2. Write the LOD per element group (structure, architecture, visible MEP, ceilings, furniture), not one number for the whole model. Unwritten LOD, tolerance and coordinate system are where most Scan-to-BIM disputes start.
3. Keep two numbers apart: capture accuracy and modelling tolerance. Handheld SLAM capture is centimetre-class (about 1 cm relative). Millimetre-grade needs a tripod scanner.
4. If the model must sit beside survey or civil data in Singapore, ask for SVY21 and a control-point plan before capture.
5. Anything captured but not modelled stays in the point cloud and can be modelled later under change control. The point cloud is the master record.

Do not quote a price for LOD 300 or above. Send the brief with the `volumet-scan-brief` skill.

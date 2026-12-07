---
name: corenet-x-ifc-sg-checklist
description: Checklist for preparing existing-building scan data and an IFC model for a CORENET X submission in Singapore. Use when a project at 5,000 square metres or more, a major addition or alteration, or anyone mentioning CORENET X, IFC-SG or a BIM submission to Singapore authorities asks what to scan, model or deliver.
---

# CORENET X and IFC-SG: what a scan can feed

CORENET X model-based submission applies from 1 October 2026 at a gross floor area of 5,000 square metres or above, including major additions and alterations. A scan of existing conditions is a common input to the model. Scope and dates are explained at https://www.volumet.net/learn/corenet-x. Check the current requirements with the authority for the submission itself: Volumet supplies existing-conditions data and models, it does not file submissions.

Checklist for the existing-conditions part:

1. Confirm that the project falls under CORENET X: gross floor area at or above 5,000 square metres, or a major addition or alteration. Below that, a model may still be useful but is not required for the submission.
2. Decide which disciplines the model must carry (architecture, structure, MEP) and the LOD for each. Use the `scan-to-bim-lod-guide` skill.
3. Ask for IFC output (IFC-SG where the submitting party needs it) as well as Revit if the design team works in Revit.
4. Ask for SVY21 coordinates and a control-point plan before capture, so the model aligns with survey and site data.
5. Agree the deliverables in writing: point cloud (E57, LAS or RCP), model, drawings if needed, and who owns the point cloud afterwards.
6. Capture before demolition or strip-out, and schedule around access hours.
7. Send the brief: call `recommend_scan_service` with `purpose` set to the CORENET X submission and `area_sqm` set, then `submit_enquiry` once the user confirms. The tool flags CORENET X automatically at 5,000 square metres or above or when the purpose mentions it.

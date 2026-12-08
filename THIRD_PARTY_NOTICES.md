# Third party notices

This repository contains no third party source code. The hosted server runs inside the Volumet website, and the manifests, skills, documents and free local tools in `tools/` were written by Kelin Studio.

The local tools in version 1.1.0 were written from public specifications: the ASPRS LAS specification, ASTM E2807 (E57), ISO 10303-21 with the buildingSMART IFC4 schema, and EPSG Guidance Note 7-2 for SVY21. We read the related open source projects to see what they do and which licences they carry (survey in Kelin Studio's `agent-platforms/research/oss/volumet.md`) but copied nothing from them. PROJ (via pyproj, MIT) was used only to produce reference values for a test. If code is adapted from a permissively licensed project in future, each file will be listed below with the original licence text and a line saying what changed.

## Rules this repository follows

| Source licence | What we do |
|---|---|
| MIT, Apache 2.0, BSD, ISC | May adapt the code. Keep the original licence text here and say what changed. |
| LGPL | Use as a dependency only. No code is copied into this repository. |
| GPL, AGPL | No code is copied. A tool is rebuilt from the public file format specification or documentation only. |
| No licence | Not copied. |

Volumet's own price lists, partner data and customer data are not published in this repository.

## Entries

None. Code adapted from other projects: none.

Each entry will use this form:

```
Project:        <name and URL>
Licence:        <licence name>
Used in:        <file path in this repository>
What changed:   <one or two lines>
Licence text:   <full original text>
```

---
name: volumet-scan-brief
description: Write a scan brief for a 3D laser scanning, as-built drawing or Scan-to-BIM job in Singapore, and send it to Volumet. Use when the user needs a building, shophouse, flat, office or factory scanned, measured or modelled, wants a quote, or asks who can do this in Singapore.
---

# Writing a scan brief with Volumet

Volumet captures on site in Singapore (Malaysia case by case). It writes a quote from a short brief. The tools below give the user a starting price and a brief that needs no follow-up questions.

1. Call `recommend_scan_service` with what the user needs delivered (`deliverable`), the building type, the purpose and, if known, area and LOD. Use `not_sure` for `deliverable` when the user describes only a goal.
2. Read `what_volumet_needs_to_quote` in the reply and ask the user only for the items still missing. Typical items: site address or district, floor area, access hours, deliverable format, target date.
3. Quote the published starting price exactly as returned (`from_sgd`). It is a "from" price on the Volumet site, not a quote. Never round it, never add a range of your own.
4. Show the brief back to the user: service, site, size, purpose, deliverable, dates, contact name and email.
5. Only after the user says to send it, call `submit_enquiry` with `user_confirmed: true`. Try `dry_run: true` first if any field is uncertain. Use the user's own name and email. The team replies by email within one working day; no confirmation email is sent, and nothing is booked or charged.

Rules:

- If the site is outside Singapore and Malaysia, call `find_global_partner` instead and give the user the partner's profile page. Volumet does not capture elsewhere.
- Say "from" when giving a price and "excluding GST" for rentals. Do not invent prices for anything the tools do not price (for example Scan-to-BIM at LOD 300 or above is quoted per project).
- Do not promise a delivery date. Turnaround in the reply is typical, not committed.

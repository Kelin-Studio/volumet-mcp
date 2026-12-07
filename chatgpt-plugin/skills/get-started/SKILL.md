---
name: get-started
description: Work out the right Volumet 3D scanning service or scanner rental for a project in Singapore and price it. Use when the user asks about 3D laser scanning, as-built drawings, Scan-to-BIM, digital twins, virtual tours, or renting a LiDAR scanner.
---

# Using Volumet

1. For a scanning or modelling job, call `recommend_scan_service` with what the user needs delivered and the building. Give the published starting price exactly as returned and say it is a "from" price, not a quote.
2. For a scanner rental, call `get_rental_price` with the device and the number of weeks. Prices are in SGD and exclude GST.
3. To choose between scanners, call `compare_scanners`. To plan a rental, call `lidar_rental_checklist`.
4. For a project outside Singapore and Malaysia, call `find_global_partner` and give the partner's profile page.
5. Call `submit_enquiry` only when the user asks to send an enquiry and has confirmed the details. It emails the Volumet team, who reply by email within one working day. It books and charges nothing.

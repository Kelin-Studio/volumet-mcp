---
name: rental-decision-guide
description: Decide between renting a handheld SLAM scanner, a tripod laser scanner or a 360 camera, or hiring Volumet to scan, and price the rental. Use when someone asks whether to rent or hire, which scanner suits a job, how much a week of Lixel K2, BLK360, Matterport Pro3 or similar costs, or how to prepare for a rental in Singapore.
---

# Rent a scanner or hire a scan

1. Start from the deliverable and the tolerance. The deliverable decides the device. Handheld SLAM (Lixel K2) is centimetre-class, about 1 cm relative. Millimetre-grade needs a tripod scanner such as the Leica BLK360 G2. A navigable tour is a Matterport Pro3 job.
2. For two candidates, call `compare_scanners` with `a` and `b`. It returns the written head-to-head and, with no arguments, the list of comparisons available. Prices are deliberately not in it.
3. For the cost, call `get_rental_price` with the `device` and `weeks`. Rentals bill by the week; the Lixel K2 also has a published day rate (`days`). The reply is a priced breakdown in SGD excluding GST: rental, onboarding (or delivery and onboarding), support and return. It is indicative; the written quote follows an enquiry.
4. Renting means the user captures and someone processes the data (LixelStudio is Windows-only and wants a powerful PC). If they do not have that, point out that hiring Volumet to scan is the other route and use `recommend_scan_service`.
5. Walk the user through `lidar_rental_checklist` for the stage they are at. Add the `industry` for construction, renovation, facilities, heritage, industrial, surveying or real estate.
6. When the user wants to go ahead, send the enquiry with `submit_enquiry` (`enquiry_type: "equipment_rental"`, with `device`), only after they confirm. Dry rental needs experience approval, so first-time users should keep the onboarding session.

Do not state a price that `get_rental_price` did not return.

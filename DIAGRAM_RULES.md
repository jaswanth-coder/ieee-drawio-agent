# Diagram Quality Rules & Calibration Log

Persistent design rules learned from user reviews so the same mistake is never repeated.

## Active Rules
1. **Visually Distinct, Standard Icons:** Never use `iot_sensor` (security camera) or identical-looking boxes for different devices. Use Cisco-standard distinct stencils (`router`, `switch`, `firewall`, `database`), render `cloud_network` with a clean light fill + dark outline (never a dark solid blob), and keep device icons distinct (`mobile_ue`, `laptop`, `access_point`, `base_station`, `server`).
2. **Zero Arrow-Through-Text Overlaps:** Always set `labelPlacement` (`left`, `right`, `top`, `bottom`) on icon nodes so labels sit away from ALL incoming AND outgoing arrows (including feedback loops entering the bottom!).
3. **Readable Typography:** Use large, crisp IEEE-legible font sizes: group headers `14–15px`, node labels `14px`, sublabels `12px`, arrow labels `13px`, equations `14px`, captions `13.5px`.
4. **Bold, Spacious Arrows:** Give generous horizontal/vertical spacing so arrows are long enough to hold their labels cleanly without mixing with boxes or borders; use thicker strokes (`strokeWidth: 1.8–2.2`) and clear arrowheads (`endSize=8`).
5. **Domain-Accurate Custom Structures:** For specialized wireless elements like an **RIS (Reconfigurable Intelligent Surface)**, draw a **tabularised rectangular patch grid** (e.g., 3×5 reflective elements) instead of a plain text box, and ensure arrows terminate cleanly on the **outer frame border** (never penetrating inside the grid).
6. **Straight Primary Data Paths:** Align main horizontal/vertical flows on shared centerlines so primary links are straight without unnecessary jogs.

## 5-Diagram Networking / 5G / Wireless Calibration Series
- [x] **1/5:** 5G Standalone (SA) End-to-End Architecture (Control Plane & User Plane) — **Rated 10/10** (Saved in `showcase/01-5g-sa-architecture.*`)
- [x] **2/5:** RIS-Assisted 6G / 5G Wireless Communication System — **Rated 9/10** (Saved in `showcase/02-ris-6g-wireless.*`)
- [x] **3/5:** Multi-Hop Enterprise LAN/WAN Packet Routing Topology — **Rated 9/10** (Saved in `showcase/03-enterprise-routing.*`)
- [x] **4/5:** 5G Network Slicing Architecture (eMBB, URLLC, mMTC) — **Rated 8.5/10** (Saved in `showcase/04-5g-network-slicing.*`; improved cloud fill rule)
- [x] **5/5:** OFDM / MIMO Baseband Transmitter–Channel–Receiver Signal Chain — **Rated 9/10** (Saved in `showcase/05-ofdm-transceiver-chain.*`)

**Calibration Series Average Score:** **9.1 / 10** across 5 Networking, 5G & Wireless Communication diagrams (all exported as crisp vector PDFs in `showcase/`).

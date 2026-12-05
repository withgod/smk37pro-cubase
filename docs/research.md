# Design references

This release uses a small standalone ES5 driver and configuration file. No third-party driver framework or device firmware is bundled.

- Stock-preset numerical fields and BLE control captures establish the bank-1 mapping and the bank-2 button/composite structure.
- A seven-bit-wrapped MCU/Pitch Bend interpretation is enabled as a hypothesis for bank-2 knobs, with marker gating and Pickup. Physical slot correspondence is provisional.
- Published Bitwig/Reaper/Ableton material was consulted for numerical mappings and operating assumptions. Some examples require modified presets or USB routes; those requirements are not silently generalized to stock BLE behavior.
- SDK API member names were checked against a locally installed Steinberg declaration and examples. Tests dynamically read the developer's installed declaration instead of redistributing it.

The numerical mapping and remaining uncertainty are documented in [midi-mapping.md](midi-mapping.md). Repository license checks, pinned reference revisions and non-incorporation scope are in [provenance.md](provenance.md). Native package distribution is discussed in [distribution.md](distribution.md).

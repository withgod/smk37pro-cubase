# Changelog

## 0.1.0 — release candidate

Initial standalone public-source package of the existing SysEx-2 implementation.

- Input-only Bluetooth MIDI driver for M-VAVE SMK-37 PRO, developed with stock firmware v16 and Cubase Elements 16 on macOS/Apple Silicon.
- Preserves keyboard, drum, pitch/modulation and existing CC mappings.
- Enables all 16 bank-2 pads using captured/inferred private SysEx and full composite sequences.
- Enables eight provisional absolute MCU-like bank-2 pan slots with marker gating and Pickup.
- Includes backup/restore/idempotent installer, regression tests, minimized protocol fixtures, English/Japanese READMEs and MIT license.
- Maintainer reports intended behavior in an existing Cubase project; exhaustive per-control and SysEx Record/Thru validation remain unverified.
- Source distribution only. No native `.midiremote` asset has been export/import-tested.

The runtime and installer are unchanged from the prepared SysEx-2 implementation. This extraction adds no new controller features or firmware behavior.

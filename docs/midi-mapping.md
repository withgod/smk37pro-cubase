# MIDI mapping and evidence

Human-facing channels are 1–16; the API subtracts one exactly once. CC/Note identifiers remain 0–127. The firmware-specific BLE SysEx path is separate from ordinary channel messages.

Evidence labels: **captured** = a maintainer-provided BLE trace; **factory** = selected numerical fields from the stock preset; **inferred** = a documented interpretation not independently verified on every physical control. Host actions are application choices, not proof of factory intent.

## Existing performance and CC mappings

| Control | Input | Mapping | Evidence |
|---|---|---|---|
| Knob bank 1 K1 | Ch6 CC48 | Focus QC1 | Captured; corroborated by prior GUI mapping |
| Knob bank 1 K2–8 | Ch6 CC49–55 | Focus QC2–8 | Factory; some public PRO reports |
| Fader bank 1 F1 | Ch1 CC64 | Selected volume | Captured |
| Fader bank 1 F2–4 | Ch1 CC65–67 | Selected pan, send 1, send 2 | Factory and public PRO reports |
| Fader bank 2 F1–4 | Ch1 CC68–71 | Four mixer-channel volumes | Factory |
| Pad bank 1 top | Ch10 Note 40,41,42,43,48,49,50,51 | Drum pass-through | P1 captured; other notes from factory/public reports |
| Pad bank 1 bottom | Ch10 Note 36,37,38,39,44,45,46,47 | Drum pass-through | P9 captured; other notes from factory/public reports |
| Keyboard | Ch1 Note | Performance only | Captured example |
| Pitch / modulation | Ch1 Pitch Bend / CC1 | Pass-through | Existing configuration; channel is configurable |

Continuous controls use Pickup. Drum notes, pitch and modulation are non-consuming. DAW CC bindings are consuming. CC64 from F1 and sustain with the same message cannot be distinguished.

## Pad bank 2

Pad numbers below are within bank 2 (P1–16), rather than global P17–32. All 16 are enabled. There are no bank-2 ordinary CC/Note bindings.

The top row uses the complete four-frame composite `C(n)`:

```text
F0 35 59 10 48 7F F7
F0 35 59 10 nn 7F F7
F0 35 59 10 nn 00 F7
F0 35 59 10 48 00 F7
```

Factory composite triplets are `90 48 7F / 90 nn 7F / 90 nn 00 / 90 48 00`, with nn=0–7. Wrapping the status with its high bit cleared matches the captured P1 sequence. The same rule is inferred for P2–8.

| Pad | Factory MCP number | SysEx body / sequence | Host action | Input evidence |
|---|---:|---|---|---|
| P1 | 64 | C(00) | Selected mute | Captured envelope + factory |
| P2 | 65 | C(01) | Selected solo | Factory + inference |
| P3 | 66 | C(02) | Selected record enable | Factory + inference |
| P4 | 67 | C(03) | Cycle | Factory + inference |
| P5 | 68 | C(04) | Metronome | Factory + inference |
| P6 | 69 | C(05) | Previous mixer bank | Factory + inference |
| P7 | 70 | C(06) | Next mixer bank | Factory + inference |
| P8 | 71 | C(07) | QC focus lock | Factory + inference |
| P9 | 94 | 10 5E 7F/00 | Play | Captured + factory |
| P10 | 93 | 10 5D 7F/00 | Stop | Captured + factory |
| P11 | 95 | 10 5F 7F/00 | Record | Factory + inference |
| P12 | 91 | 10 5B 7F/00 | Rewind while held | Factory + inference |
| P13 | 92 | 10 5C 7F/00 | Forward while held | Factory + inference |
| P14 | 46 | 10 2E 7F/00 | Previous track | Factory + inference |
| P15 | 47 | 10 2F 7F/00 | Next track | Factory + inference |
| P16 | 76 | 10 4C 7F/00 | Undo | Factory + inference |

Single-frame bodies are enclosed by `F0 35 59` and `F7`; 7F is press and 00 is release. MCP identifiers are not MIDI channels. Instant actions filter for value 1. Rewind/forward must also receive release value 0. Duplicate presses and orphan releases are rejected per active device.

Composites commit one 1/0 pulse only after the final modifier release. Partial, malformed, interleaved-selector and cross-device sequences cannot be combined. Their host actions preserve this script's application mapping; they are not a full Mackie Control emulation.

## Knob bank 2: provisional logical slots

Hypothesis: restore the high bit of operations 60–67 to obtain E0–E7, then interpret their two data bytes as absolute MIDI Pitch Bend style LSB/MSB. The factory's channel fields 0–7 and captured 68/69 marker pairs are consistent with that interpretation, but do not prove it.

| Logical slot | Value operation | Marker identifier | Host mapping |
|---|---|---|---|
| 1 | 60 | 68 | Mixer pan 1 |
| 2 | 61 | 69 | Mixer pan 2 |
| 3 | 62 | 6A | Mixer pan 3 |
| 4 | 63 | 6B | Mixer pan 4 |
| 5 | 64 | 6C | Mixer pan 5 |
| 6 | 65 | 6D | Mixer pan 6 |
| 7 | 66 | 6E | Mixer pan 7 |
| 8 | 67 | 6F | Mixer pan 8 |

```text
F0 35 59 10 <marker> 7F F7
F0 35 59 <operation> <LSB> <MSB> F7
F0 35 59 10 <marker> 00 F7
```

The normalized value is `(LSB + 128 * MSB) / 16383`, following the standard MIDI LSB/MSB order. Applying that order to this private envelope remains an inference. Data is accepted only inside its matching marker interval; duplicates are removed and Pickup is applied. No relative increments are guessed.

**The physical K1 trace contains both 60/68 and 61/69.** Logical slot identity is therefore not a verified physical knob identity. The test intentionally preserves that ambiguity. Correct `operation`, `touchIdentifier`, `mixerIndex` or `enabled` per affected entry if needed.

The public Bitwig setup changes bank 2 to ordinary CC first. Its CC56–63 settings are not evidence that a stock BLE device sends those CCs.

## Routing and consumption

Only exact seven-byte private-envelope messages are processed. Header, trailer, byte types/ranges and operations are checked. Ordinary keyboard Note, drum Note and Pitch Bend are not reinterpreted as bank-2 control traffic.

`DeviceMidiInput.mOnSysex` is a receive callback with a void signature in the locally inspected declarations. No selective SysEx-consumption API was established. Receiving a message is not proof that it will be excluded from instrument tracks or recording.

Cubase provides separate Record/Thru MIDI filters: checked SysEx means excluded. These are global settings and can affect other devices. They are not changed by this package. Recording/Thru leakage remains unverified; do not claim that the Node simulation establishes host routing behavior.

Left/right MMC candidates remain disabled because the BLE association is insufficiently supported. Firmware, device presets and MIDI output are not modified.

References: [Steinberg API](https://steinbergmedia.github.io/midiremote_api_doc/codedoc_api_reference/), [Cubase MIDI filters](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/settings_dialog/settings_dialog_midi_filter_tab_r.html), [provenance](provenance.md).

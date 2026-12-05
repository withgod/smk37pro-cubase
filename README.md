# SMK-37 PRO for Cubase

[日本語](README.ja.md) · [Mapping](docs/midi-mapping.md) · [Verification](docs/verification.md)

An unofficial, input-only Cubase MIDI Remote script for **M-VAVE SMK-37 PRO over Bluetooth MIDI**. Keep keyboard/drum performance input while using knobs, faders and pads for DAW control. No firmware changes, device preset writes or MIDI output.

**v0.1.0 / SysEx-2** is an experimental personal-use release. Captured messages, factory-preset evidence and inferred behavior are distinguished in the documentation. Individual logs for every control are not an installation requirement.

## Compatibility

Development environment: macOS on Apple Silicon, Cubase Elements **16.0.5 Build 174**, stock SMK-37 PRO firmware **v16**, MidiSuite **1.15.0**. Other Cubase editions, Windows, USB routing, the non-PRO SMK-37 and Elite have not been validated.

The maintainer reports that the setup behaved as intended in an existing Cubase project. This is a user report, not independent or exhaustive verification of every control.

## Controls

| Controls | Mapping | Evidence |
|---|---|---|
| Knob bank 1 | Focus Quick Controls 1–8 | Existing CC mapping; K1 captured |
| Fader bank 1 | Selected-track volume, pan, send 1, send 2 | Existing CC mapping; F1 captured |
| Fader bank 2 | Four mixer-channel volumes | Factory-preset evidence |
| Pad bank 1 | Drum notes with velocity, passed through | Captures + factory evidence |
| Pad bank 2, bottom row | Play, Stop, Record, Rewind, Forward, previous track, next track, Undo | Play/Stop captured; remaining six inferred |
| Pad bank 2, top row | Mute, Solo, record enable, cycle, metronome, previous/next mixer bank, QC focus lock | Complete factory composite sequences; P1 envelope captured |
| Knob bank 2 | Eight logical mixer-pan slots, with Pickup | Inferred absolute MCU-like decoding |
| Keyboard, pitch and modulation | Performance input retained | No bank-2 bindings on ordinary Note/CC/Pitch Bend messages |

Top-row actions are this script's application mapping, not claims about the manufacturer's intended DAW commands. **Knob bank 2 physical positions remain provisional:** the captured physical K1 trace contains two logical message slots. Adjust `operation`, `touchIdentifier` and `mixerIndex` in `src/config.js` if a position differs; individual entries can be disabled.

## Install on macOS

Install/open Cubase's MIDI Remote once, connect the controller through macOS Bluetooth MIDI, then run from the downloaded/cloned directory:

```sh
sh scripts/install.sh --dry-run
sh scripts/install.sh
```

The script detects exactly `SMK-37 Pro_BLE Bluetooth`. Driver identity: `MWAVE / SMK37Pro / withgod`. There is **no output port** and no USB fallback.

```text
~/Documents/Steinberg/Cubase/MIDI Remote/Driver Scripts/Local/MWAVE/SMK37Pro/
  MWAVE_SMK37Pro.js
  config.js
```

Reload Scripts or restart Cubase normally when convenient. The installer never quits Cubase. The console load marker is `[SMK37Pro] ready SysEx-2`.

The installer backs up changed files under `MIDI Remote/SMK37Pro Backups/`, is idempotent, and archives the old GUI-generated `MWAVE/SMK37 Pro/MWAVE_SMK37 Pro.json` if present. It does not remove unrelated drivers or edit User Settings. Avoid assigning a second surface to the same input.

```sh
sh scripts/install.sh --restore "<backup-directory>" --dry-run
sh scripts/install.sh --restore "<backup-directory>"
```

Restore refuses to overwrite files edited after installation. Python 3 is required. A non-default MIDI Remote directory can be supplied with `--root`.

## Performance input and limitations

- Use the BLE port explicitly on a performance track when checking routing; its inclusion in All MIDI Inputs is a separate setting.
- Drum notes and the existing pitch/modulation bindings are non-consuming. Existing DAW CC bindings are consuming. Bank 2 handles only its SysEx envelope and adds no ordinary Note/CC/Pitch Bend bindings.
- **SysEx reception is not SysEx consumption.** Recording/Thru leakage has not been independently checked. The callback has no documented selective-consumption return value. See [routing notes](docs/midi-mapping.md#routing-and-consumption).
- Cubase's Record/Thru SysEx filters can exclude those messages; a checked filter means exclusion. These settings affect other devices too. The installer does not change them.
- Fader 1 uses channel 1 CC64 and cannot be distinguished from sustain on that same message.
- Absolute controls use Pickup: cross the current host value before expecting movement. Bank-2 knob decoding requires the matching marker interval.
- Left/right MMC candidates remain disabled. No LED feedback or device writes are implemented.

Detailed mapping, uncertainty and per-control configuration are in [docs/midi-mapping.md](docs/midi-mapping.md). Report a problem with the affected operation; exhaustive MIDI Learn/log collection is not required.

## Distribution

v0.1.0 is prepared as source plus the macOS installer. A native `.midiremote` asset is **not included or import-tested**. Cubase supports native script export/import, but a native package must be exported by Cubase, checked for private mappings and unwanted files, and import-tested before release. See [distribution notes](docs/distribution.md). Renaming a ZIP to `.midiremote` is not supported.

## Development tests

No npm or pip packages are required. Tests use Node.js built-ins and Python's standard library; tested with Node.js 22 and Python 3.11. API validation reads the declaration file from the developer's own Cubase installation, **not a bundled SDK**.

```sh
node --check src/MWAVE_SMK37Pro.js
node --check src/config.js
node tests/validate.js
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
```

Set `MIDI_REMOTE_API` to your installed `midiremote_api_v1.d.ts` if it is elsewhere. Without that declaration, the API test cannot run; Node-only mocks are not proof of Cubase operation. Optional Swift/CoreMIDI monitoring requires the local Apple toolchain.

## License and provenance

[MIT](LICENSE) for this project's original code and documentation. Cubase, its API implementation/declarations, device firmware and third-party projects are not relicensed or bundled. No other-DAW implementation has been incorporated. See [the provenance review](docs/provenance.md), including the two references without an identified project license.

Not affiliated with or endorsed by M-VAVE or Steinberg.

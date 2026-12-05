# Verification status — v0.1.0 candidate

## Implementation preservation

The two runtime JS files, installer, utilities and existing test sources are byte-for-byte unchanged from the prepared SysEx-2 implementation. This extraction only changes publication-facing documentation/metadata and reduces the factory-data fixture. No controller feature or runtime refactor is included.

| Runtime file | SHA-256 |
|---|---|
| `src/MWAVE_SMK37Pro.js` | `b06c8b23aae48556c4064c6b81ce6860394a0855d93006ecf9da373f87de2d65` |
| `src/config.js` | `b031ac12daadb72881550d908b82b2132eb8b500d364e8c9411a3f17294b4aff` |

The minimized factory fixture preserves the numerical fields and array positions consumed by the original tests. Full preset binaries, dump fingerprints, unknown padding and local byte-offset bookkeeping are not distributed.

## Checks completed on the publication candidate

| Check | Result |
|---|---|
| JS syntax, both runtime files | Passed `node --check` |
| Local installed API declaration validation | Passed; declaration not bundled |
| Captured BLE regression | Passed, using the original 23-frame fixture |
| Independent factory-derived pad inputs | Passed for all 16 bank-2 pads, including complete composites and held/instant behavior |
| Eight inferred logical knob slots | Passed marker gating, absolute endpoints/byte order, duplicate rejection and device isolation in the simulation |
| Bank-1/performance invariants | Existing channel, note safety, non-consumption and mapping checks retained |
| CommonJS runtime difference | Entry executes without module/exports; helper config uses a separate CommonJS scope |
| Installer tests | Three existing Python tests passed, including backup/restore/idempotence behavior |
| Installer dry run | Matches the current local installation; no files changed |
| Public file set | No SDK declarations, device preset binaries, firmware, upstream implementations, caches, logs or workstation paths are intended for publication |

Tests use Node.js built-ins, Python's standard library and a developer-local Cubase API declaration. Simulation validates the code path and bindings; it does not emulate actual Cubase transport, Pickup or MIDI routing.

## Maintainer report

The maintainer reports that the setup worked as intended in an existing Cubase project. Reported environment: macOS / Apple Silicon, Cubase Elements 16.0.5 Build 174, stock SMK-37 PRO firmware v16, MidiSuite 1.15.0.

This is a user report, not independent certification or evidence that every physical control was tested. It does not remove the captured/inferred distinction or resolve the two logical slots present in the physical-K1 trace.

## Remaining limits

- Bank-2 knob value interpretation and physical-slot correspondence are provisional.
- Most bank-2 pad forms are inferred from factory data and the captured envelope, rather than individually captured.
- SysEx Record/Thru leakage and selective consumption remain unverified.
- No native `.midiremote` export/import round trip has been performed for this candidate.
- Windows, USB routing, other Cubase editions and left/right MMC behavior are not validated. MMC candidates remain disabled.
- This verification does not certify a public release. Device writes, firmware updates and native-package import testing were not performed. Private review staging is separate from the final public-visibility/release gate.

These limits are documented rather than requiring exhaustive per-control user testing before installation. See [mapping](midi-mapping.md), [provenance](provenance.md) and [distribution](distribution.md).

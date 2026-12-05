# v0.1.0 publication review

Status: **independent pre-release review completed; documentation updated to address its findings**. This checklist records the v0.1.0 source-distribution scope and its verification limits.

## Review scope

- Source file set and English/Japanese READMEs.
- MIT for original project material with public copyright handle `withgod`.
- Captured/inferred split, provisional knob slots and unverified native package/routing behavior.
- `release/github-metadata.json` (Description, Topics, release tag/name) and `release/v0.1.0.md` (release notes).
- Source-only v0.1.0 distribution; no `.midiremote` asset is currently import-tested.

## Source-distribution files

```text
.gitignore
CHANGELOG.md
LICENSE
README.ja.md
README.md
VERSION
docs/distribution.md
docs/midi-mapping.md
docs/provenance.md
docs/research.md
docs/verification.md
presets/README.md
presets/factory-preset1.mapping.json
release/github-metadata.json
release/v0.1.0.md
scripts/inspect-preset.py
scripts/install.py
scripts/install.sh
scripts/monitor-midi.swift
src/MWAVE_SMK37Pro.js
src/config.js
tests/fixtures/bank2-ble.json
tests/test_install.py
tests/validate.js
RELEASE_CHECKLIST.md
```

## Excluded from publication

- Original working-repository history, private work logs, local backup paths, names, machine identifiers, credentials and user/project mappings.
- `.git/`, Python caches, runtime logs, installed SDK declarations, device preset binaries and firmware.
- Third-party DAW code/presets and unreviewed `.midiremote` exports.
- Local `dist/` artifacts are ignored by Git; source ZIPs are separate release assets.

## License considerations

No upstream implementation was identified as incorporated. Two reference repositories have no identified project license and remain facts-only references; their source cannot be assumed available for MIT relicensing. The reviewed MCU framework is MIT but is not included. Cubase/Apple toolchains and device firmware remain separate prerequisites/properties. Details and pinned reference commits are in `docs/provenance.md`.

## Release integrity

Independent pre-release review has been completed. The source archive must contain only the tracked release files and match the release commit byte for byte. Check the archive checksum, metadata and file list when preparing release assets. The captured/inferred distinction and unverified behavior documented in this release remain unchanged.

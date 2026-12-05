# v0.1.0 publication review

Status: **private review staging approved; public visibility and final release publication await independent review**. Treat all committed files, history, metadata and assets as future-public content. The repository already exists; do not recreate it or change visibility during staging.

## Review scope

- Approve the file set below and the English/Japanese READMEs.
- Approve MIT for original project material with public copyright handle `withgod`.
- Acknowledge the captured/inferred split, provisional knob slots and unverified native package/routing behavior.
- Review `release/github-metadata.json` (Description, Topics, release tag/name) and `release/v0.1.0.md` (release-note draft).
- Choose a source-only v0.1.0 release; no `.midiremote` asset is currently import-tested.

## Files intended for source publication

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
- Local `dist/` artifacts are ignored by Git; a reviewed source ZIP may be attached separately after approval.

## License considerations

No upstream implementation was identified as incorporated. Two reference repositories have no identified project license and remain facts-only references; their source cannot be assumed available for MIT relicensing. The reviewed MCU framework is MIT but is not included. Cubase/Apple toolchains and device firmware remain separate prerequisites/properties. Details and pinned reference commits are in `docs/provenance.md`.

## Remaining publication gate

The maintainer has approved committing/pushing this candidate to the private repository, applying Description/Topics and preparing a draft release. Keep the repository private and the release as a draft until independent review is complete. Before changing visibility or publishing, recheck the exact committed files, history, identity metadata and assets against public-distribution standards. Do not bypass this gate merely because private staging succeeded.

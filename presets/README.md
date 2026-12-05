# Minimal factory-preset evidence

`factory-preset1.mapping.json` is a reduced numerical fixture, not an importable device preset. It contains selected knob/fader fields and pad records needed to cross-check mappings and build independent test frames. Pad composites retain their twelve message bytes; unknown padding, full-dump fingerprints and offsets are omitted.

No `.smk37` binary, device firmware, modified third-party preset or SDK is included. The read-only `scripts/inspect-preset.py` can inspect a locally supplied export whose size/anchors match its supported layout. Its full output is local diagnostic data: review/minimize it before sharing.

The release does not require changing the device's stock preset. The raw fixture does not prove the entire firmware format, and predicted frames are not recategorized as captures.

# Distribution formats

## v0.1.0 candidate

The prepared deliverable is a source ZIP containing the two JS files, installer, tests, minimal protocol fixtures, documentation and MIT license. GitHub's source archives are another source distribution option after the approved tag exists. No `.midiremote` asset is included in this candidate.

## Native `.midiremote`

Cubase supports **Export Script / Import Script**. Its official documentation describes `.midiremote` as a bundle that can contain scripts, mappings and supporting files. That establishes a supported distribution route; it does not establish that this candidate has already been exported or imported successfully.

For a future native asset:

1. Load the exact release JS/config in Cubase and use the host's **Export Script** action for `MWAVE / SMK37Pro`.
2. Review what the host exports. Ensure `config.js` is included and that personal project/global mappings, unrelated scripts, preset dumps, private names, paths and screenshots are absent. Do not share a complete User Settings directory.
3. Verify the native package in a clean or isolated Cubase setup, including loading its helper module and the expected mapping page. Do not overwrite a working user's mappings to conduct the test.
4. Keep MIT and provenance documentation alongside the asset; record its hash, exporter host version, import result and limitations before attaching it to a release.

Do not guess the private archive structure, rename an ordinary ZIP to `.midiremote`, or label an untested package as compatible. Native export work is optional for v0.1.0 and does not block the source release.

Official references: [Steinberg MIDI Remote import/export documentation](https://www.steinberg.help/api/khub/documents/T5ttKObCpFWiKd6dZ6c9fw/content#page=824), [MIDI Remote info line](https://www.steinberg.help/r/cubase-pro/16.0/en/cubase_nuendo/topics/midi_remote/midi_remote_toolbar_r.html).

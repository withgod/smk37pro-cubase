# Provenance and license review

## Release scope

The proposed license is **MIT**, copyright holder **withgod**. It applies to this project's original driver, configuration, utilities, tests and documentation. The distribution contains no npm/pip dependency, downloaded third-party implementation, bundled SDK declaration, firmware, complete device preset or proprietary native package.

The controller traces and the minimal factory fixture describe numerical protocol facts. The fixture retains only the fields needed for mapping/tests and omits dump hashes, byte offsets, unknown padding and full binary exports. It is not firmware or an importable preset.

The original development record states that this implementation was written for this project and that upstream software was consulted rather than incorporated. The publication review checked imports, files, headers, provenance comments and runtime dependencies; no upstream framework or copied implementation was identified. This is a bounded provenance review, not a proof of uniqueness against every public source.

MIT is appropriate for the project's original material **provided the publisher has the rights to license it**. An absent upstream license is not permission to copy, and this project's MIT grant cannot relicense external software. The public handle is used in the copyright notice; private names and workstation paths are not needed.

## Reference repositories rechecked

GitHub metadata and complete default-branch trees were rechecked for project licenses; tree responses were not truncated. These are references, not bundled dependencies.

| Reference | Reviewed revision | License finding | Treatment |
|---|---|---|---|
| [kartun83/M-Vave](https://github.com/kartun83/M-Vave/tree/6a6706bd8254930d47b7f107f839391498773b6d) | `6a6706bd8254930d47b7f107f839391498773b6d` | No project license identified | Only a nested typed-bitwig-api dependency license was found; it does not license the parent project. |
| [shalafidragon/smk37-ableton-session](https://github.com/shalafidragon/smk37-ableton-session/tree/25f2168ecbb608ab2762a614bfdd4b12e621149b) | `25f2168ecbb608ab2762a614bfdd4b12e621149b` | No project license identified | No LICENSE/COPYING/NOTICE file found in the complete tree. |
| [bjoluc/cubase-mcu-midiremote](https://github.com/bjoluc/cubase-mcu-midiremote/tree/b457b036653e956edb6ddc7cd47ed832209ccf2a) | `b457b036653e956edb6ddc7cd47ed832209ccf2a` | MIT (license.md checked) | Permissive reuse would require retaining its notices; no framework code is included here. |

The [MIT text in cubase-mcu-midiremote](https://github.com/bjoluc/cubase-mcu-midiremote/blob/b457b036653e956edb6ddc7cd47ed832209ccf2a/license.md) was read, not inferred from a filename. The two projects without an identified project license were used for factual mapping/assumption checks only; no code, preset binary, images or documentation passages were imported. A nested dependency license is not treated as a license for its containing repository.

## Host and toolchain

- `midiremote_api_v1` is provided by the user's Cubase installation. Its implementation and declaration are not distributed or relicensed by this project.
- Tests use Node.js built-ins and the Python standard library. The optional monitor uses the locally supplied Apple Foundation/CoreMIDI frameworks. The toolchains/frameworks are prerequisites, not bundled components.
- Steinberg examples were used to check API usage; sample files and SDK declarations are not copied into this release.
- No third-party artwork, fonts, songs, recordings, screenshots, firmware images or package-manager trees are included.

## Review limits and publication gate

No incorporated GPL/LGPL or file-level copyleft component was identified in the file/import review. There is no package lockfile to match against a vulnerability database; this is not a claim of zero vulnerabilities in Cubase or the toolchains.

The maintainer has approved the file set, MIT grant/copyright handle and preparation of a private review candidate. Private staging must meet the same content and identity standards as public distribution. Changing repository visibility or publishing the final release remains gated on independent review.

Sources: [OSI MIT license](https://opensource.org/license/mit), [GitHub licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository), [Steinberg API](https://steinbergmedia.github.io/midiremote_api_doc/).

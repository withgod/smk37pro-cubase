#!/usr/bin/env python3
"""Read-only inspection of the supplied v1.15.0 SMK37 export; never writes it."""
import argparse
import hashlib
import json
from pathlib import Path


def inspect(path):
    data = Path(path).read_bytes()
    # Anchors cross-check the user's captured K1, P1, P9 and F1. This is not
    # a complete file-format decoder or an encoder for arbitrary .smk37 files.
    anchors = {182: bytes([0,2,5,48,0,127]), 278: bytes([0,9,40,0,127]),
               870: bytes([0,9,36,0,127]), 2646: bytes([0,0,64,0,127])}
    if len(data) != 18915 or any(data[o:o+len(v)] != v for o,v in anchors.items()):
        raise ValueError('Unsupported export: size or confirmed anchors differ; no decoding attempted')
    result = {'formatStatus':'partial read-only interpretation, not an importable preset',
              'sha256':hashlib.sha256(data).hexdigest(), 'size':len(data),
              'knobs':[], 'pads':[], 'faders':[]}
    for i in range(16):
        o=182+6*i; raw=list(data[o:o+6])
        result['knobs'].append({'index':i+1,'offset':o,'raw':raw,
            'channelCandidate':raw[2]+1,'numberCandidate':raw[3],
            'encoding':'absolute CC (captured K1 / bank1 corroboration)' if i<8 else 'raw type-like field 2 / wire and CW correspondence unverified'})
    for i in range(32):
        o=278+74*i; raw=list(data[o:o+74])
        result['pads'].append({'index':i+1,'offset':o,'raw':raw,
            'typeCandidate':['Note' if i<16 else 'Comb MCP' if i<24 else 'MCP'][0],
            'channelField':raw[1]+1,'numberField':raw[2],
            'wireStatus':'Note (P1/P9 captured; other notes corroborated)' if i<16 else 'unverified; fields are not wire messages'})
    for i in range(8):
        o=2646+5*i; raw=list(data[o:o+5])
        result['faders'].append({'index':i+1,'offset':o,'raw':raw,
            'channelCandidate':raw[1]+1,'ccCandidate':raw[2]})
    result['leftRightCandidate']={'leftMMC':[240,127,127,6,1,247],
        'rightMMC':[240,127,127,6,2,247], 'wireStatus':'export bytes; not captured over BLE'}
    return result


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('preset',type=Path)
    args=parser.parse_args()
    print(json.dumps(inspect(args.preset),ensure_ascii=False,indent=2))

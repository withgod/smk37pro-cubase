// Channels are HUMAN 1..16. The driver subtracts 1 exactly once.
// Captured and inferred BLE inputs are explicitly distinguished below.
'use strict';

module.exports = {
    vendor: 'MWAVE', model: 'SMK37Pro', creator: 'withgod',
    bluetoothInput: 'SMK-37 Pro_BLE Bluetooth',
    // No output port: no LEDs, SysEx writes, firmware or preset changes.
    takeover: 'pickup',
    knobs: [
        {channel:6, cc:48}, {channel:6, cc:49},
        {channel:6, cc:50}, {channel:6, cc:51},
        {channel:6, cc:52}, {channel:6, cc:53},
        {channel:6, cc:54}, {channel:6, cc:55}
    ],
    // Inferred 7-bit-wrapped MCU Pitch Bend: operation + 0x80 = E0..E7.
    // Absolute LSB/MSB decoding, gated by matching 68..6F down/up markers.
    // These are logical slots, NOT confirmed physical knob identities.
    knobBank2: [
        {enabled:true,operation:0x60,touchIdentifier:0x68,mixerIndex:0,encoding:'mcuPitchBend14',evidence:'inferred'},
        {enabled:true,operation:0x61,touchIdentifier:0x69,mixerIndex:1,encoding:'mcuPitchBend14',evidence:'inferred'},
        {enabled:true,operation:0x62,touchIdentifier:0x6A,mixerIndex:2,encoding:'mcuPitchBend14',evidence:'inferred'},
        {enabled:true,operation:0x63,touchIdentifier:0x6B,mixerIndex:3,encoding:'mcuPitchBend14',evidence:'inferred'},
        {enabled:true,operation:0x64,touchIdentifier:0x6C,mixerIndex:4,encoding:'mcuPitchBend14',evidence:'inferred'},
        {enabled:true,operation:0x65,touchIdentifier:0x6D,mixerIndex:5,encoding:'mcuPitchBend14',evidence:'inferred'},
        {enabled:true,operation:0x66,touchIdentifier:0x6E,mixerIndex:6,encoding:'mcuPitchBend14',evidence:'inferred'},
        {enabled:true,operation:0x67,touchIdentifier:0x6F,mixerIndex:7,encoding:'mcuPitchBend14',evidence:'inferred'}
    ],
    faders: [
        {channel:1,cc:64}, {channel:1,cc:65},
        {channel:1,cc:66}, {channel:1,cc:67},
        {channel:1,cc:68}, {channel:1,cc:69},
        {channel:1,cc:70}, {channel:1,cc:71}
    ],
    keyboardChannel:1, drumChannel:10,
    // Physical top row 1..8, bottom row 9..16. Never mapped to DAW actions.
    drumNotes:[40,41,42,43,48,49,50,51,36,37,38,39,44,45,46,47],
    // No Bank 2 CC/Note binding. Factory composite triplets become pairs
    // inside the observed F0 35 59 10 ... F7 envelope. Host actions retain
    // our existing application mapping; they are not claims about MCU intent.
    dawPads: [
        {enabled:true,type:'combSysex',mcpNumberCandidate:64,sequence:[[72,127],[0,127],[0,0],[72,0]],action:'mute',evidence:'captured'},
        {enabled:true,type:'combSysex',mcpNumberCandidate:65,sequence:[[72,127],[1,127],[1,0],[72,0]],action:'solo',evidence:'inferred'},
        {enabled:true,type:'combSysex',mcpNumberCandidate:66,sequence:[[72,127],[2,127],[2,0],[72,0]],action:'arm',evidence:'inferred'},
        {enabled:true,type:'combSysex',mcpNumberCandidate:67,sequence:[[72,127],[3,127],[3,0],[72,0]],action:'cycle',evidence:'inferred'},
        {enabled:true,type:'combSysex',mcpNumberCandidate:68,sequence:[[72,127],[4,127],[4,0],[72,0]],action:'metronome',evidence:'inferred'},
        {enabled:true,type:'combSysex',mcpNumberCandidate:69,sequence:[[72,127],[5,127],[5,0],[72,0]],action:'mixerPrev',evidence:'inferred'},
        {enabled:true,type:'combSysex',mcpNumberCandidate:70,sequence:[[72,127],[6,127],[6,0],[72,0]],action:'mixerNext',evidence:'inferred'},
        {enabled:true,type:'combSysex',mcpNumberCandidate:71,sequence:[[72,127],[7,127],[7,0],[72,0]],action:'focusLock',evidence:'inferred'},
        {enabled:true,type:'sysex',identifier:94,mcpNumberCandidate:94,action:'play',evidence:'captured'},
        {enabled:true,type:'sysex',identifier:93,mcpNumberCandidate:93,action:'stop',evidence:'captured'},
        {enabled:true,type:'sysex',identifier:95,mcpNumberCandidate:95,action:'record',evidence:'inferred'},
        {enabled:true,type:'sysex',identifier:91,mcpNumberCandidate:91,action:'rewind',evidence:'inferred'},
        {enabled:true,type:'sysex',identifier:92,mcpNumberCandidate:92,action:'forward',evidence:'inferred'},
        {enabled:true,type:'sysex',identifier:46,mcpNumberCandidate:46,action:'prevTrack',evidence:'inferred'},
        {enabled:true,type:'sysex',identifier:47,mcpNumberCandidate:47,action:'nextTrack',evidence:'inferred'},
        {enabled:true,type:'sysex',identifier:76,mcpNumberCandidate:76,action:'undo',evidence:'inferred'}
    ],
    // Bounded per activation; 0 disables raw diagnostic logging.
    sysexLogLimit:64,
    // Visual/pass-through only; channel 1 and CC1 are configurable hypotheses.
    pitchChannel:1, modChannel:1, modCC:1,
    // Do not capture MMC automatically: this hook cannot selectively consume it.
    extraButtons: [
        {name:'Left / MMC Stop', enabled:false},
        {name:'Right / MMC Play', enabled:false}
    ]
};

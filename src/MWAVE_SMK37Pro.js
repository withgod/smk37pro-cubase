'use strict';

var api = require('midiremote_api_v1');
var config = require('./config');

function channel(value) {
    if (value !== Math.floor(value) || value < 1 || value > 16) {
        throw new Error('MIDI channel must be 1..16');
    }
    return value - 1;
}
function number(value) {
    if (value !== Math.floor(value) || value < 0 || value > 127) {
        throw new Error('MIDI identifier must be 0..127');
    }
    return value;
}

// Reject ambiguous definitions before registering a driver with the host.
function validate(c) {
    var seen = {};
    function add(type, ch, id, owner) {
        var key = type + ':' + channel(ch) + ':' + number(id);
        if (seen[key]) throw new Error('Duplicate MIDI binding: ' + owner + ' / ' + seen[key]);
        seen[key] = owner;
    }
    if (c.knobs.length !== 8 || c.knobBank2.length !== 8 ||
        c.faders.length !== 8 || c.drumNotes.length !== 16 || c.dawPads.length !== 16) {
        throw new Error('Expected 16 knobs, 8 faders and 32 pads');
    }
    c.knobs.forEach(function(x,i) { add('cc',x.channel,x.cc,'K'+(i+1)); });
    var knobOperations = {};
    c.knobBank2.forEach(function(x,i) {
        if (!x.enabled) return;
        if (x.encoding !== 'mcuPitchBend14' || x.evidence !== 'inferred' ||
            number(x.operation) < 0x60 || x.operation > 0x67 ||
            x.touchIdentifier !== x.operation+8 ||
            x.mixerIndex !== Math.floor(x.mixerIndex) || x.mixerIndex < 0 || x.mixerIndex > 7) {
            throw new Error('Invalid inferred Bank 2 knob SysEx definition');
        }
        if (knobOperations[x.operation]) throw new Error('Duplicate knob SysEx operation');
        knobOperations[x.operation] = true;
    });
    c.faders.forEach(function(x,i) { add('cc',x.channel,x.cc,'F'+(i+1)); });
    c.drumNotes.forEach(function(x,i) { add('note',c.drumChannel,x,'Drum'+(i+1)); });
    var sysexIds = {}, combSelectors = {};
    c.dawPads.forEach(function(x,i) {
        if (!x.enabled) return;
        if (['sysex','combSysex'].indexOf(x.type) < 0 || ['captured','inferred'].indexOf(x.evidence) < 0) {
            throw new Error('Bank 2 DAW pads require evidenced SysEx; no CC/keyboard notes');
        }
        if (x.type === 'combSysex') {
            var s = x.sequence;
            if (!Array.isArray(s) || s.length !== 4) throw new Error('Invalid Comb MCP sequence');
            s.forEach(function(pair) {
                if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Invalid Comb MCP step');
                number(pair[0]);
                if (pair[1] !== 0 && pair[1] !== 127) throw new Error('Invalid Comb MCP value');
            });
            var selector = s[1][0];
            if (s[0][0] !== 72 || s[0][1] !== 127 || selector > 7 || s[1][1] !== 127 ||
                s[2][0] !== selector || s[2][1] !== 0 || s[3][0] !== 72 || s[3][1] !== 0) {
                throw new Error('Invalid factory Comb MCP sequence');
            }
            if (combSelectors['s'+selector]) throw new Error('Duplicate Comb MCP selector');
            combSelectors['s'+selector] = true;
            return;
        }
        var id = number(x.identifier);
        if (id === 0x48 || id <= 7 || (id >= 0x68 && id <= 0x6F)) {
            throw new Error('Do not bind composite/knob events as standalone pads');
        }
        if (sysexIds[id]) throw new Error('Duplicate SysEx identifier');
        sysexIds[id] = true;
    });
    if (c.sysexLogLimit !== Math.floor(c.sysexLogLimit) || c.sysexLogLimit < 0 || c.sysexLogLimit > 256) {
        throw new Error('Invalid SysEx diagnostic limit');
    }
    add('cc',c.modChannel,c.modCC,'Mod wheel');
    channel(c.pitchChannel);
    channel(c.keyboardChannel);
    if (['pickup','scaled','jump'].indexOf(c.takeover) < 0) throw new Error('Unknown takeover');
}
validate(config);

var driver = api.makeDeviceDriver(config.vendor, config.model, config.creator);
var input = driver.mPorts.makeMidiInput('Bluetooth MIDI');
driver.makeDetectionUnit().detectSingleInput(input)
    .expectInputNameEquals(config.bluetoothInput);
var surface = driver.mSurface;
var page = driver.mMapping.makePage('Bluetooth / Safe Factory');
var selected = page.mHostAccess.mTrackSelection.mMixerChannel;
var transport = page.mHostAccess.mTransport.mValue;
var zone = page.mHostAccess.mMixConsole.makeMixerBankZone('Tracks 1-8');
zone.includeAudioChannels().includeInstrumentChannels().includeMIDIChannels();
var mixer = [];
for (var m = 0; m < 8; m++) mixer.push(zone.makeMixerBankChannel());
var sysexValues = [];
var knobSysexValues = [];

function label(text,x,y,w) {
    page.setLabelFieldText(surface.makeLabelField(x,y,w,0.7),text);
}
function bindCC(value, definition, consuming) {
    var binding=value.mMidiBinding.setInputPort(input).setIsConsuming(consuming)
        .bindToControlChange(channel(definition.channel),number(definition.cc));
    if (definition.encoding==='relativeSignedBit') binding.setTypeRelativeSignedBit();
    else if (definition.encoding==='relativeBinaryOffset') binding.setTypeRelativeBinaryOffset();
    else if (definition.encoding==='relativeTwosComplement') binding.setTypeRelativeTwosComplement();
    else binding.setTypeAbsolute();
}
function continuous(value,target) {
    var binding = page.makeValueBinding(value,target);
    if (config.takeover === 'pickup') binding.setValueTakeOverModePickup();
    else if (config.takeover === 'scaled') binding.setValueTakeOverModeScaled();
    else binding.setValueTakeOverModeJump();
}
function action(value,name) {
    var values = {
        play:transport.mStart, stop:transport.mStop, record:transport.mRecord,
        rewind:transport.mRewind, forward:transport.mForward,
        cycle:transport.mCycleActive, metronome:transport.mMetronomeActive,
        mute:selected.mValue.mMute, solo:selected.mValue.mSolo,
        arm:selected.mValue.mRecordEnable,
        focusLock:page.mHostAccess.mFocusedQuickControls.mFocusLockedValue
    };
    if (name === 'undo') { page.makeCommandBinding(value,'Edit','Undo').filterByValue(1); return; }
    var actions = {
        prevTrack:page.mHostAccess.mTrackSelection.mAction.mPrevTrack,
        nextTrack:page.mHostAccess.mTrackSelection.mAction.mNextTrack,
        mixerPrev:zone.mAction.mPrevBank, mixerNext:zone.mAction.mNextBank
    };
    if (actions[name]) { page.makeActionBinding(value,actions[name]).filterByValue(1); return; }
    if (!values[name]) throw new Error('Unknown DAW action: '+name);
    var b = page.makeValueBinding(value,values[name]);
    if (name !== 'rewind' && name !== 'forward') b.setTypeToggle();
    // Instant/toggle actions accept presses only. Held rewind/forward MUST
    // receive zero on release to stop winding.
    if (name !== 'rewind' && name !== 'forward') b.filterByValue(1);
}

// Observed BLE envelope; 60..67 absolute MCU-like payloads are an explicit
// inference. Do not decode ordinary keyboard Pitch Bend as control traffic.
function decodeSysex(message) {
    if (!message || message.length !== 7) return null;
    for (var i = 0; i < 7; i++) {
        if (typeof message[i] !== 'number' || message[i] !== Math.floor(message[i]) ||
            message[i] < 0 || message[i] > 255) return null;
        if (i > 0 && i < 6 && message[i] > 127) return null;
    }
    if (message[0] !== 0xF0 || message[1] !== 0x35 || message[2] !== 0x59 || message[6] !== 0xF7) return null;
    if (message[3] === 0x10 && (message[5] === 0 || message[5] === 127)) {
        return {kind:'button',identifier:message[4],value:message[5]};
    }
    if (message[3] >= 0x60 && message[3] <= 0x67) {
        return {kind:'knobRaw',operation:message[3],data1:message[4],data2:message[5]};
    }
    return null;
}
function diagnostic(activeDevice,text) {
    var count = Number(activeDevice.getState('smk.sysex.logs')) || 0;
    if (count >= config.sysexLogLimit) return;
    console.log('[SMK37Pro SysEx] '+text);
    activeDevice.setState('smk.sysex.logs',String(count+1));
}
function handleSysex(activeDevice,message) {
    var event = decodeSysex(message);
    if (!event) {
        config.dawPads.forEach(function(pd,p) { activeDevice.setState('smk.comb.'+p,'0'); });
        return; // Callback is void: this is NOT a MIDI-consumption decision.
    }
    var hex = [];
    for (var h = 0; h < message.length; h++) hex.push(('0'+message[h].toString(16)).slice(-2).toUpperCase());
    diagnostic(activeDevice,hex.join(' '));

    // All eight factory composites share a modifier but have distinct selectors.
    // Commit only after the full release sequence, never from a partial prefix.
    config.dawPads.forEach(function(pd,p) {
        if (!pd.enabled || pd.type !== 'combSysex') return;
        var key = 'smk.comb.'+p;
        var step = Number(activeDevice.getState(key)) || 0;
        var expected = pd.sequence[step];
        if (event.kind === 'button' && event.identifier === expected[0] && event.value === expected[1]) step++;
        else step = event.kind === 'button' && event.identifier === pd.sequence[0][0] &&
            event.value === pd.sequence[0][1] ? 1 : 0;
        if (step === pd.sequence.length) {
            sysexValues[p].setProcessValue(activeDevice,1);
            sysexValues[p].setProcessValue(activeDevice,0);
            diagnostic(activeDevice,'Pad Bank 2 P'+(p+1)+': complete Comb MCP -> '+pd.action+' ['+pd.evidence+']');
            step = 0;
        }
        activeDevice.setState(key,String(step));
    });
    config.knobBank2.forEach(function(kd,k) {
        if (!kd.enabled) return;
        var key = 'smk.knob.'+kd.operation;
        if (event.kind === 'button' && event.identifier === kd.touchIdentifier) {
            activeDevice.setState(key+'.touch',event.value === 127 ? 'down' : 'up');
            if (event.value === 127) activeDevice.setState(key+'.last','');
        }
        if (event.kind !== 'knobRaw' || event.operation !== kd.operation ||
            activeDevice.getState(key+'.touch') !== 'down') return;
        // Hypothesis: wrapped E0..E7 Pitch Bend, standard MIDI LSB then MSB.
        // Absolute + Pickup (no guessed relative increments / host readback).
        var raw = event.data1 + event.data2*128;
        if (activeDevice.getState(key+'.last') === String(raw)) return;
        activeDevice.setState(key+'.last',String(raw));
        knobSysexValues[k].setProcessValue(activeDevice,raw/16383);
    });
    if (event.kind !== 'button') return;
    config.dawPads.forEach(function(pd,p) {
        if (!pd.enabled || pd.type !== 'sysex' || pd.identifier !== event.identifier) return;
        var key = 'smk.pad.'+event.identifier;
        var wasDown = activeDevice.getState(key) === 'down';
        var down = event.value === 127;
        if (down === wasDown) return; // duplicate press / orphan release
        activeDevice.setState(key,down ? 'down' : 'up');
        sysexValues[p].setProcessValue(activeDevice,down ? 1 : 0);
        if (down) diagnostic(activeDevice,pd.action+' press -> surface value 1');
    });
}
input.mOnSysex = handleSysex;
driver.mOnActivate = function(activeDevice) {
    activeDevice.setState('smk.sysex.logs','0');
    config.dawPads.forEach(function(pd,p) {
        activeDevice.setState('smk.comb.'+p,'0');
        if (pd.enabled) {
            activeDevice.setState('smk.pad.'+pd.identifier,'up');
            sysexValues[p].setProcessValue(activeDevice,0);
        }
    });
    config.knobBank2.forEach(function(kd) {
        activeDevice.setState('smk.knob.'+kd.operation+'.touch','up');
        activeDevice.setState('smk.knob.'+kd.operation+'.last','');
    });
};

// A separate depiction of each hardware bank avoids pretending that the bank
// buttons transmit MIDI. Both banks refer to the same physical controls.
for (var bank = 0; bank < 2; bank++) {
    var y = bank * 18;
    label(bank === 0 ? 'BANK 1: drums + focus quick controls' :
        'BANK 2: SysEx pads / inferred absolute MCU-like knobs',0,y,48);
    for (var k = 0; k < 8; k++) {
        var knob = surface.makeKnob(12+k*3,y+1,2.3,2.3);
        var kd = bank === 0 ? config.knobs[k] : config.knobBank2[k];
        label(bank === 0 ? 'QC '+(k+1) : 'Pan '+(kd.mixerIndex+1)+' [est]',12+k*3,y+3.4,3);
        if (bank === 0) {
            bindCC(knob.mSurfaceValue,kd,true);
            continuous(knob.mSurfaceValue,page.mHostAccess.mFocusedQuickControls.getByIndex(k));
        } else if (kd.enabled) {
            knobSysexValues[k] = knob.mSurfaceValue;
            continuous(knob.mSurfaceValue,mixer[kd.mixerIndex].mValue.mPan);
        }
    }
    for (var f = 0; f < 4; f++) {
        var fi = bank*4+f;
        var fader = surface.makeFader(37+f*2.6,y+1,1.8,6);
        bindCC(fader.mSurfaceValue,config.faders[fi],true);
        var targets = [selected.mValue.mVolume,selected.mValue.mPan,
            selected.mSends.getByIndex(0).mLevel,selected.mSends.getByIndex(1).mLevel];
        continuous(fader.mSurfaceValue,bank === 0 ? targets[f] : mixer[f].mValue.mVolume);
        label(bank === 0 ? ['Volume','Pan','Send 1','Send 2'][f] : 'Track '+(f+1),37+f*2.6,y+7.1,2.6);
    }
    for (var p = 0; p < 16; p++) {
        var x = 1+(p%8)*4.3;
        var py = y+6+Math.floor(p/8)*4.4;
        var pad = surface.makeTriggerPad(x,py,3.4,3.1);
        if (bank === 0) {
            pad.mSurfaceValue.mMidiBinding.setInputPort(input).setIsConsuming(false)
                .bindToNote(channel(config.drumChannel),number(config.drumNotes[p]));
            label('P'+(p+1)+' N'+config.drumNotes[p],x,py+3.2,4.2);
        } else {
            var pd = config.dawPads[p];
            label(pd.action+(pd.enabled ? pd.evidence === 'inferred' ? ' [est]' : ' [SysEx]' : ' [off]'),x,py+3.2,4.2);
            if (pd.enabled) {
                sysexValues[p] = pad.mSurfaceValue;
                action(pad.mSurfaceValue,pd.action);
            }
        }
    }
}
var pitch = surface.makePitchBend(1,37,1.5,4);
pitch.mSurfaceValue.mMidiBinding.setInputPort(input).setIsConsuming(false)
    .bindToPitchBend(channel(config.pitchChannel));
var mod = surface.makeModWheel(3,37,1.5,4);
bindCC(mod.mSurfaceValue,{channel:config.modChannel,cc:config.modCC},false);
surface.makePianoKeys(6,37,40,5,0,36); // Depiction only; no keyboard Note bindings.
label('Keys / pitch / modulation pass through; no MIDI output',1,43,47);
config.extraButtons.forEach(function(d,i) {
    surface.makeButton(1+i*5,1,4,2);
    label(d.name+' [pending]',1+i*5,3.2,5);
});
console.log('[SMK37Pro] ready SysEx-2: 16 pads + 8 inferred MCU-like knob slots; SysEx consumption unverified');

// Node-only test exports. Cubase's entry scope has require, but no module.
// Required helpers (config.js) have a separate CommonJS module scope.
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {driver:driver,config:config,validate:validate,channel:channel,
        input:input,decodeSysex:decodeSysex,handleSysex:handleSysex};
}

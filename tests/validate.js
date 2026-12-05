'use strict';
// No downloaded SDK/mock dependency. Read the installed Steinberg declarations
// and reject accesses to methods/properties absent from those declarations.
var fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('assert');
var root=path.resolve(__dirname,'..');
var apiPath=process.env.MIDI_REMOTE_API || path.join(require('os').homedir(),
    'Documents/Steinberg/Cubase/MIDI Remote/Driver Scripts/.api/v1/midiremote_api_v1.d.ts');
var text=fs.readFileSync(apiPath,'utf8'), classes={};
var starts=Array.from(text.matchAll(/^class (\w+)(?: extends (\w+))?\s*\{/gm));
starts.forEach(function(match,i){
    var body=text.slice(match.index, i+1<starts.length ? starts[i+1].index : text.length);
    var info={parent:match[2],properties:{},methods:{},callbacks:{}};
    Array.from(body.matchAll(/^\s*(mOn\w+): function/gm)).forEach(function(x){info.callbacks[x[1]]=true;});
    Array.from(body.matchAll(/^\s*(m\w+): (MR_\w+);/gm)).forEach(function(x){info.properties[x[1]]=x[2];});
    Array.from(body.matchAll(/^\s*(\w+) \(([^\n]*)\): (MR_\w+|void|number|string|boolean)/gm))
        .forEach(function(x){info.methods[x[1]]={args:x[2],returns:x[3]};});
    classes[match[1]]=info;
});
var calls=[],bindings=[],hosts=[],elements=[],processed=[],logs=[];
function member(type,key,kind){
    var c=classes[type];
    return c && (c[kind][key] || (c.parent && member(c.parent,key,kind)));
}
function object(type,context){
    var cache={};
    return new Proxy({}, {
        get:function(_,key){
            if (key==='__type') return type;
            if (key==='__context') return context;
            if (typeof key==='symbol') return undefined;
            if (cache[key])return cache[key];
            if(member(type,key,'callbacks'))return cache[key];
            var prop=member(type,key,'properties');
            if(prop)return cache[key]=object(prop,context);
            var method=member(type,key,'methods');
            if(!method)throw new Error('API has no '+type+'.'+key);
            return function(){
                var args=Array.from(arguments);
                var required=method.args.split(',').filter(function(a){return a.trim() && a.indexOf('=')<0;}).length;
                assert(args.length>=required,type+'.'+key+' requires '+required+' arguments');
                calls.push({type:type,key:key,args:args});
                if(type==='MR_ActiveDevice' && key==='getState')return context.state[args[0]] || '';
                if(type==='MR_ActiveDevice' && key==='setState') {
                    assert.strictEqual(typeof args[1],'string');context.state[args[0]]=args[1];
                }
                if(key==='setProcessValue') {
                    assert.strictEqual(args[0].__type,'MR_ActiveDevice');
                    assert(args[1]>=0 && args[1]<=1);
                    processed.push({surface:context,activeDevice:args[0],value:args[1]});
                    bindings.filter(function(b){return b.value===context &&
                        (b.filter===undefined || b.filter===args[1]);}).forEach(function(b){
                        hosts.push({binding:b,activeDevice:args[0],value:args[1]});
                    });
                }
                var next=context;
                if(type==='MR_DeviceSurface' && /^make/.test(key) && key!=='makeLabelField') {
                    next={kind:key,consuming:null,midi:null};elements.push(next);
                }
                if(key==='setIsConsuming')context.consuming=args[0];
                if(key==='bindToControlChange')context.midi={type:'cc',channel:args[0],number:args[1]};
                if(key==='bindToNote')context.midi={type:'note',channel:args[0],number:args[1]};
                if(key==='bindToPitchBend')context.midi={type:'pitch',channel:args[0]};
                if(key==='makeValueBinding' || key==='makeCommandBinding' || key==='makeActionBinding') {
                    next={kind:key,value:args[0].__context,target:args[1],extra:args[2]};bindings.push(next);
                }
                if(key==='setValueTakeOverModePickup')context.pickup=true;
                if(key==='setTypeToggle')context.toggle=true;
                if(key==='filterByValue')context.filter=args[0];
                if(method.returns==='void')return undefined;
                if(!classes[method.returns])return 0;
                return object(method.returns,next);
            };
        },
        set:function(_,key,value){
            if(!member(type,key,'callbacks'))throw new Error('Unsupported API mutation '+type+'.'+key);
            cache[key]=value;return true;
        }
    });
}
var config=require('../src/config');
var sandbox={console:{log:function(t){logs.push(t);}},module:{exports:{}},require:function(name){
    if(name==='midiremote_api_v1')return object('MR_MidiRemoteAPI',{});
    if(name==='./config')return config;
    throw new Error('Unexpected dependency '+name);
}};
vm.runInNewContext(fs.readFileSync(path.join(root,'src/MWAVE_SMK37Pro.js'),'utf8'),sandbox,{filename:'MWAVE_SMK37Pro.js'});
var exported=sandbox.module.exports;
assert.strictEqual(exported.channel(6),5);assert.strictEqual(exported.channel(10),9);
assert.throws(function(){exported.channel(0);});assert.throws(function(){exported.channel(17);});
assert.strictEqual(elements.filter(function(x){return x.kind==='makeKnob';}).length,16);
assert.strictEqual(elements.filter(function(x){return x.kind==='makeFader';}).length,8);
assert.strictEqual(elements.filter(function(x){return x.kind==='makeTriggerPad';}).length,32);
assert.strictEqual(calls.filter(function(x){return x.key==='makeMidiOutput';}).length,0);
assert.strictEqual(calls.filter(function(x){return x.key==='detectSingleInput';}).length,1);
assert(calls.some(function(x){return x.key==='expectInputNameEquals' && x.args[0]===config.bluetoothInput;}));
var musical=elements.filter(function(x){return x.midi && (x.midi.type==='note' || x.midi.type==='pitch' || (x.midi.type==='cc' && x.midi.number===1));});
assert.strictEqual(musical.length,18);musical.forEach(function(x){assert.strictEqual(x.consuming,false);});
assert(!elements.some(function(x){return x.midi && x.midi.type==='note' && x.midi.channel===0;}));
assert.strictEqual(bindings.filter(function(x){return x.pickup;}).length,24);
['play','stop'].forEach(function(name){
    var pd=config.dawPads.filter(function(x){return x.action===name;})[0];
    assert(pd && pd.enabled && pd.type==='sysex' && pd.evidence==='captured',name+' must have a captured SysEx binding');
});
var pads=elements.filter(function(x){return x.kind==='makeTriggerPad';});
assert.strictEqual(bindings.filter(function(b){return b.value===pads[24] && b.filter===1 && b.toggle;}).length,1);
assert.strictEqual(bindings.filter(function(b){return b.value===pads[25] && b.filter===1 && b.toggle;}).length,1);
assert.strictEqual(config.dawPads.filter(function(pd){return pd.enabled;}).length,16);
assert(pads.slice(16).every(function(p){return p.midi===null;}),'Bank 2 must not bind legacy CC/Note candidates');
assert.strictEqual(typeof exported.input.mOnSysex,'function');
var duplicate=JSON.parse(JSON.stringify(config));duplicate.faders[0]={channel:6,cc:48};
assert.throws(function(){exported.validate(duplicate);},/Duplicate/);
var unsafe=JSON.parse(JSON.stringify(config));unsafe.dawPads[0]={enabled:true,type:'note',channel:1,number:72};
assert.throws(function(){exported.validate(unsafe);},/keyboard notes/);
var cw=JSON.parse(JSON.stringify(config));cw.knobBank2[0].encoding='relativeSignedBit';
assert.throws(function(){exported.validate(cw);},/knob SysEx/);
var duplicateSysex=JSON.parse(JSON.stringify(config));duplicateSysex.dawPads[9].identifier=0x5E;
assert.throws(function(){exported.validate(duplicateSysex);},/Duplicate SysEx/);
var unconfirmed=JSON.parse(JSON.stringify(config));delete unconfirmed.dawPads[10].evidence;
assert.throws(function(){exported.validate(unconfirmed);},/evidenced SysEx/);
var unsafeComb=JSON.parse(JSON.stringify(config));unsafeComb.dawPads[0].sequence[2][1]=127;
assert.throws(function(){exported.validate(unsafeComb);},/factory Comb/);
var duplicateComb=JSON.parse(JSON.stringify(config));duplicateComb.dawPads[1].sequence=duplicateComb.dawPads[0].sequence;
assert.throws(function(){exported.validate(duplicateComb);},/Duplicate Comb/);
var duplicateKnob=JSON.parse(JSON.stringify(config));duplicateKnob.knobBank2[1]=duplicateKnob.knobBank2[0];
assert.throws(function(){exported.validate(duplicateKnob);},/Duplicate knob/);
var reserved=JSON.parse(JSON.stringify(config));reserved.dawPads[8].identifier=0x48;
assert.throws(function(){exported.validate(reserved);},/composite/);

// Replay the actual BLE log through the registered callback, not a substitute.
// hosts models the explicit filter only; it does NOT simulate transport/Pickup.
var fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/bank2-ble.json'),'utf8'));
function bytes(s){return s.split(' ').map(function(b){return parseInt(b,16);});}
var active=object('MR_ActiveDevice',{state:{}}), other=object('MR_ActiveDevice',{state:{}});
function receive(s,device){return exported.input.mOnSysex(device || active,bytes(s));}
assert.strictEqual(receive(fixture.play[1]),undefined,'orphan release is a void callback, not consumption');
assert.strictEqual(processed.length,0);
fixture.knob.forEach(function(s){receive(s);});
assert.strictEqual(fixture.knobPhysicalNumber,1);
var knobs=elements.filter(function(x){return x.kind==='makeKnob';});
assert.strictEqual(processed.length,9,'captured K1 trace is now interpreted with the explicit MCU-like hypothesis');
assert.deepStrictEqual(processed.map(function(p){return p.value;}),[1,2,3,2,1,0,1,2,3].map(function(v){return v*128/16383;}));
processed.slice(0,6).forEach(function(p){assert.strictEqual(p.surface,knobs[9]);});
processed.slice(6).forEach(function(p){assert.strictEqual(p.surface,knobs[8]);});
// The user's physical K1 trace spans TWO logical slots; keep that ambiguity visible.
processed.length=0;hosts.length=0;
var raw=exported.decodeSysex(bytes(fixture.knob[1]));
assert.strictEqual(raw.kind,'knobRaw');assert.strictEqual(raw.data1,0);assert.strictEqual(raw.data2,1);
receive(fixture.play[0]);receive(fixture.play[0]);receive(fixture.play[1]);receive(fixture.play[1]);
fixture.stop.forEach(function(s){receive(s);});
assert.deepStrictEqual(processed.map(function(p){return p.value;}),[1,0,1,0]);
assert.strictEqual(processed[0].surface,pads[24]);assert.strictEqual(processed[2].surface,pads[25]);
assert.strictEqual(hosts.length,2,'one allowed host input per press, none for release/duplicates');
fixture.play.forEach(function(s){receive(s);});
assert.strictEqual(hosts.length,3,'a second complete press must work');
var before=processed.length;
fixture.combTopLeft.forEach(function(s){receive(s);});
assert.strictEqual(processed.length,before+2,'complete P1 composite emits one application-action pulse');
assert.strictEqual(processed[before].surface,pads[16]);
assert.deepStrictEqual(processed.slice(before).map(function(p){return p.value;}),[1,0]);
assert.strictEqual(logs.filter(function(s){return s.indexOf('complete Comb MCP')>=0;}).length,1);
receive(fixture.combTopLeft[0]);receive(fixture.combTopLeft[2]);receive(fixture.combTopLeft[3]);
assert.strictEqual(logs.filter(function(s){return s.indexOf('complete Comb MCP')>=0;}).length,1,'wrong order must not complete');
receive(fixture.combTopLeft[0]);
exported.input.mOnSysex(active,[0xF0,0x35,0x59]);
fixture.combTopLeft.slice(1).forEach(function(s){receive(s);});
assert.strictEqual(logs.filter(function(s){return s.indexOf('complete Comb MCP')>=0;}).length,1,'malformed frame resets partial sequence');
var valid=bytes(fixture.play[0]);
var invalid=[null,[],valid.slice(0,6),valid.concat([0]),'F03559105E7FF7'];
[0,1,2,3,4,5,6].forEach(function(i){
    var bad=valid.slice();bad[i]=i===3 ? 0x11 : i===4 ? 0x80 : i===5 ? 0x40 : 0;invalid.push(bad);
});
[NaN,1.5,-1,256,'127',undefined].forEach(function(v){var bad=valid.slice();bad[5]=v;invalid.push(bad);});
invalid.forEach(function(message){
    assert.strictEqual(exported.decodeSysex(message),null);
    assert.doesNotThrow(function(){exported.input.mOnSysex(active,message);});
});
receive('F0 35 59 10 50 7F F7');receive('F0 35 59 10 50 00 F7');
assert.strictEqual(processed.length,before+2,'unconfigured identifiers must stay inactive');
before=processed.length;
receive(fixture.play[0],active);receive(fixture.play[1],other);
assert.strictEqual(processed.length,before+1,'another device cannot release the first device');
receive(fixture.play[0],other);assert.strictEqual(processed.length,before+2);
receive(fixture.play[1],active);receive(fixture.play[1],other);
exported.driver.mOnActivate(active); // also resets held/partial state on reconnect
var count=processed.length;
fixture.stop.forEach(function(s){receive(s);});assert.strictEqual(processed.length,count+2);
// Independent fixture: derive all predicted pad frames from the actual Export,
// not from config or decoder logic. Do not relabel generated frames as captures.
var factory=JSON.parse(fs.readFileSync(path.join(root,'presets/factory-preset1.mapping.json'),'utf8'));
factory.pads.slice(16).forEach(function(record,p){
    var pd=config.dawPads[p], messages;
    if (p<8) {
        assert.strictEqual(record.raw[0],6);assert.strictEqual(record.raw[9],12);
        var triples=record.raw.slice(10,22), pairs=[];
        for(var i=0;i<triples.length;i+=3){
            assert.strictEqual(triples[i],0x90);pairs.push([triples[i+1],triples[i+2]]);
        }
        assert.deepStrictEqual(JSON.parse(JSON.stringify(pd.sequence)),pairs);
        messages=pairs.map(function(pair){return [0xF0,0x35,0x59,0x10,pair[0],pair[1],0xF7];});
    } else {
        assert.strictEqual(record.raw[0],4);assert.strictEqual(pd.identifier,record.raw[2]);
        messages=[127,0].map(function(v){return [0xF0,0x35,0x59,0x10,record.raw[2],v,0xF7];});
    }
    processed.length=0;hosts.length=0;
    var device=object('MR_ActiveDevice',{state:{}});
    messages.forEach(function(message,i){
        exported.input.mOnSysex(device,message);
        if(p<8 && i<3)assert.strictEqual(processed.length,0,'partial composite cannot trigger');
        if(p>=8)exported.input.mOnSysex(device,message); // duplicate edge
    });
    assert.deepStrictEqual(processed.map(function(x){return x.value;}),[1,0],'Pad '+(p+1));
    processed.forEach(function(x){assert.strictEqual(x.surface,pads[p+16]);});
    if(['rewind','forward'].indexOf(pd.action)>=0) {
        assert.deepStrictEqual(hosts.map(function(x){return x.value;}),[1,0],'held winding needs release');
    } else assert.strictEqual(hosts.length,1,'one host input for '+pd.action);
    assert(bindings.some(function(b){return b.value===pads[p+16];}));
});
// Composite interruption and per-device prefixes must not cross-trigger.
processed.length=0;hosts.length=0;
var combDevice=object('MR_ActiveDevice',{state:{}}), combOther=object('MR_ActiveDevice',{state:{}});
function seqMessage(pair){return [0xF0,0x35,0x59,0x10,pair[0],pair[1],0xF7];}
config.dawPads[0].sequence.slice(0,2).forEach(function(pair){exported.input.mOnSysex(combDevice,seqMessage(pair));});
config.dawPads[0].sequence.slice(2).forEach(function(pair){exported.input.mOnSysex(combOther,seqMessage(pair));});
assert.strictEqual(processed.length,0,'composite cannot span devices');
config.dawPads[1].sequence.forEach(function(pair){exported.input.mOnSysex(combDevice,seqMessage(pair));});
assert.strictEqual(hosts.length,1);assert.strictEqual(processed[0].surface,pads[17]);

// Inferred knob channels: absolute endpoints, LSB/MSB order, matching marker,
// duplicates, isolation, unknown operations and ordinary MIDI rejection.
config.knobBank2.forEach(function(kd,k){
    processed.length=0;hosts.length=0;
    var device=object('MR_ActiveDevice',{state:{}});
    function frame(lo,hi){return [0xF0,0x35,0x59,kd.operation,lo,hi,0xF7];}
    exported.input.mOnSysex(device,frame(0,64));assert.strictEqual(processed.length,0);
    exported.input.mOnSysex(other,[0xF0,0x35,0x59,0x10,kd.touchIdentifier,127,0xF7]);
    exported.input.mOnSysex(device,frame(0,64));assert.strictEqual(processed.length,0,'another device marker is not enough');
    exported.input.mOnSysex(device,[0xF0,0x35,0x59,0x10,kd.touchIdentifier,127,0xF7]);
    [[0,0],[1,0],[0,64],[127,127]].forEach(function(pair){
        exported.input.mOnSysex(device,frame(pair[0],pair[1]));
        exported.input.mOnSysex(device,frame(pair[0],pair[1]));
    });
    assert.deepStrictEqual(processed.map(function(p){return p.value;}),[0,1/16383,8192/16383,1]);
    processed.forEach(function(p){assert.strictEqual(p.surface,knobs[k+8]);});
    assert(bindings.some(function(b){return b.value===knobs[k+8] && b.pickup;}));
    exported.input.mOnSysex(device,[0xF0,0x35,0x59,0x10,kd.touchIdentifier,0,0xF7]);
    exported.input.mOnSysex(device,frame(2,0));assert.strictEqual(processed.length,4,'release closes marker gate');
    exported.input.mOnSysex(device,[0xE0,0,64]);assert.strictEqual(processed.length,4,'ordinary pitch wheel is not SysEx');
    assert.strictEqual(exported.decodeSysex([0xF0,0x35,0x59,0x68,0,64,0xF7]),null);
});
console.log('PASS: captured BLE replay + factory-derived 16-pad tests; momentary release, instant press-only, 8 inferred absolute knob slots/markers/endpoints, composite isolation, malformed rejection');
// Cubase executes the entry script without Node's module/exports globals.
// Required helpers have their own CommonJS scope (as in Steinberg's helper.js).
var helperModule={exports:{}};
var helperScope={module:helperModule,exports:helperModule.exports};
vm.runInNewContext(fs.readFileSync(path.join(root,'src/config.js'),'utf8'),helperScope,{filename:'config.js'});
assert.deepStrictEqual(JSON.parse(JSON.stringify(helperModule.exports)),JSON.parse(JSON.stringify(config)));
var cubaseScope={console:sandbox.console,require:function(name){
    if(name==='midiremote_api_v1')return object('MR_MidiRemoteAPI',{});
    if(name==='./config')return helperModule.exports;
    throw new Error('Unexpected Cubase dependency '+name);
}};
assert.strictEqual('module' in cubaseScope,false);
assert.strictEqual('exports' in cubaseScope,false);
var driversBefore=calls.filter(function(x){return x.key==='makeDeviceDriver';}).length;
assert.doesNotThrow(function(){
    vm.runInNewContext(fs.readFileSync(path.join(root,'src/MWAVE_SMK37Pro.js'),'utf8'),cubaseScope,{filename:'Cubase-entry.js'});
},'Cubase entry must finish without module/exports globals');
assert.strictEqual(calls.filter(function(x){return x.key==='makeDeviceDriver';}).length,driversBefore+1);
assert.strictEqual(cubaseScope.config,helperModule.exports);
console.log('PASS: module-free Cubase entry and separately scoped CommonJS config helper');
console.log('PASS: syntax execution, installed API members/signatures, 56 controls, BLE input-only, channel conversion, pickup, drum/keyboard safety, duplicate/unsafe rejection');
console.log('NOTE: API consistency and simulated bindings do not prove Cubase or hardware operation.');

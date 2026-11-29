import { validateCableCompatibility } from './commands';
import { physicalPort } from './hardware';
import type { TraceOrigin } from './interactive-trace';
import { signals, type Endpoint, type Page } from './model';
import { signalEndpointKey, type SignalAddress, type SignalEdge, type SignalIndex } from './signal-graph';

export const severities=['error','warning','information'] as const;
export type Severity=typeof severities[number];
export type DiagnosticTarget=TraceOrigin | {kind:'device'; id:string};
export type Diagnostic={id:string;severity:Severity;title:string;detail:string;action:string;target:DiagnosticTarget;trace:TraceOrigin};
const portTarget=(endpoint:Endpoint):TraceOrigin=>({kind:'port',endpoint});
const cableTarget=(id:string):TraceOrigin=>({kind:'cable',id});
const addressKey=signalEndpointKey;
const audio=(edge:SignalEdge)=>edge.kind==='fixed' && edge.processing.kind==='embedding' && edge.processing.contribution==='audio';
const alternate=(edge:SignalEdge)=>edge.kind==='fixed' && 'selection' in edge.processing ? edge.processing.selection : undefined;

const bySignalIndex=new WeakMap<SignalIndex,Diagnostic[]>();

export function collectSignalDiagnostics(page:Page,index:SignalIndex):Diagnostic[] {
  const cached=bySignalIndex.get(index);
  if(cached) return cached;
  const findings=deriveDiagnostics(page,index);
  bySignalIndex.set(index,findings);
  return findings;
}

function deriveDiagnostics(page:Page,index:SignalIndex):Diagnostic[] {
  const findings=new Map<string,Diagnostic>();
  function add(id:string,severity:Severity,title:string,detail:string,action:string,target:DiagnosticTarget,trace?:TraceOrigin) {
    if (!findings.has(id) && (trace || target.kind!=='device'))
      findings.set(id,{id,severity,title,detail,action,target,trace:trace ?? target as TraceOrigin});
  }
  const devices=new Map(page.devices.map(device=>[device.id,device]));
  const accepted=new Set<string>(), attachedInputs=new Set<string>();
  const patchIns=new Map<string,Set<string>>(), patchOuts=new Map<string,Set<string>>();
  const roots:Endpoint[]=[];
  function record(map:Map<string,Set<string>>,key:string,signal:string) {
    const known=map.get(key) ?? new Set<string>();
    known.add(signal==='sdi3ga' ? 'sdi3g' : signal);
    map.set(key,known);
  }
  for (const cable of page.cables) {
    const fromKey=addressKey(cable.from),toKey=addressKey(cable.to);
    const source=index.physical.get(fromKey),target=index.physical.get(toKey);
    const where=cableTarget(cable.id);
    attachedInputs.add(toKey);
    const verdict=validateCableCompatibility(cable,source,target);
    if (!verdict.ok) {
      const unverified=verdict.code==='optical' && /verified optical modules|pairing has not been verified/.test(verdict.message) ||
        verdict.code==='connector' && [source,target].some(port=>port?.connector.startsWith('Custom:'));
      add('cable/'+cable.id,unverified?'warning':'error',
        unverified?'Cable compatibility unverified':verdict.code==='format'?'Video format conflict':
        verdict.code==='missing'?'Cable endpoint missing':'Cable signal or interface conflict',
        verdict.message,'Review the planned cable endpoints, formats and hardware specifications.',where);
      continue;
    }
    if (cable.signal==='unknown' || verdict.provisional) {
      add('cable/'+cable.id,'warning','Cable signal unknown','This connected cable has no verified signal profile.',
        'Verify the endpoint specifications and choose a supported signal profile.',where);
    } else if (verdict.conditional) {
      add('cable/'+cable.id,'information','Passive assembly is conditional','The HDMI plan does not declare a video format.',
        'Declare the planned format and check the assembly rating.',where);
    }
    if(!index.cables.has(cable.id)) continue;
    accepted.add(cable.id);
    roots.push(cable.from);
    record(patchIns,toKey,cable.signal);
    record(patchOuts,fromKey,cable.signal);
  }

  function inspect(address:SignalAddress):SignalEdge[] {
    const key=addressKey(address);
    const incoming=index.incoming.get(key) ?? [];
    const physicalIn=incoming.filter(edge=>edge.kind==='cable' && accepted.has(edge.cableId));
    const internal=incoming.filter(edge=>edge.kind!=='cable');
    if ('busKey' in address) {
      const dependent=index.outgoing.get(key)?.find(edge=>edge.kind==='aux-assignment' && patchOuts.has(addressKey(edge.to)));
      if (dependent?.kind==='aux-assignment') {
        const where=portTarget(dependent.to);
        if (!internal.length) add('bus-route/'+key,'warning','ATEM bus source unconfigured',
          'A connected AUX output uses a bus without a selected input.',
          'Choose a planned Program or Preview source in Edit ATEM Routing.',where);
        else add('bus-composition/'+key,'information','Partial ATEM provenance',
          'The planned bus input is known. Mixing, keying and final composition are outside the model.',
          'Review the bus composition on the switcher before relying on the plan.',where);
      }
      return internal;
    }

    const where=portTarget(address), port=index.ports.get(key);
    if (!port) return physicalIn;
    const wiredOut=patchOuts.has(key);
    if (port.role==='input' || (!wiredOut && port.role==='bidirectional')) {
      if (!attachedInputs.has(key))
        add('missing-source/'+key,'warning','Required signal source missing','A connected output depends on this input, which has no planned feed.',
          'Connect the intended source or review the output assignment.',where);
      return physicalIn;
    }
    const blockedPaths=index.blockedProcessing.get(key) ?? [];
    const outputSignals=patchOuts.get(key);
    const blocked=blockedPaths.filter(path=>{
      const inputs=patchIns.get(addressKey(path.from));
      return inputs && !inputs.has('unknown') && outputSignals && !outputSignals.has('unknown');
    });
    if (wiredOut && blocked.some(path=>!('selection' in path.processing) && !('inputChannels' in path.processing))) {
      add('processing-conflict/'+key,'error','Internal signal or format conflict',
        'The connected input and output declarations do not match this documented processing path.',
        'Review both endpoint formats and choose a supported conversion or distribution path.',where);
    }
    if (wiredOut && blocked.some(path=>'inputChannels' in path.processing))
      add('audio-conflict/'+key,'error','Audio contribution incompatible','A connected audio input does not match the planned embedding path.',
        'Check the embedder audio mode, input channels and output signal.',where);

    const redundant=internal.filter(edge=>!!alternate(edge));
    const alternatives=redundant.filter(edge=>patchIns.has(addressKey(edge.from)));
    const conditional=redundant.length>0 || blockedPaths.some(path=>'selection' in path.processing);
    if (conditional) {
      const isEmbedder=redundant.some(edge=>edge.kind==='fixed' && edge.processing.kind==='embedding') ||
        blockedPaths.some(path=>path.processing.kind==='embedding');
      if (!alternatives.length) add('video-feed/'+key,'warning',isEmbedder?'Incomplete audio/video contribution':'Planned video feed missing',
        isEmbedder?'The connected embedded output has no compatible planned SDI video feed. Audio alone cannot supply video.':
          'Neither primary nor backup input provides a compatible planned feed for this output.',
        'Verify the primary or backup SDI feed and its format.',where);
      else if (alternatives.length>1 || alternatives.some(edge=>alternate(edge)?.priority==='backup'))
        add('redundant/'+key,'information','Conditional redundant input',
          alternatives.length>1?'Both feeds are planned. The backup is an alternative to the primary.':
            'Only the backup input has a compatible planned feed.',
          'Confirm input priority and live failover separately.',where);
    }

    if (wiredOut && index.issues.get(key)?.has('configuration-unknown')) {
      add('processing-unknown/'+address.deviceId,'information','Hardware processing not modeled',
        'This connected path depends on hardware behavior or settings outside the model.',
        'Verify the processing mode in the equipment documentation or on the device.',{kind:'device',id:address.deviceId},where);
    } else if (wiredOut && !internal.length && !physicalIn.length && !blocked.length && !conditional) {
      if (port.configurable) add('unconfigured/'+key,'warning','Internal route unconfigured',
        'This connected output has no planned input or bus assignment.',
        'Set the output assignment in the device routing editor.',where);
      else {
        const device=devices.get(address.deviceId), socket=index.physical.get(key);
        const families=new Set(socket?.capabilities.map(signal=>signals[signal]?.domain).filter(Boolean));
        const couldReceive=device?.ports.some(input=>physicalPort(input)&&input.role!=='output'&&
          input.id!==socket?.id&&input.capabilities.some(signal=>families.has(signals[signal]?.domain)));
        const cameraSource=device?.hardware?.profileId==='studio-camera-4k-pro-g2' &&
          (socket?.key==='sdi-out'||socket?.key==='hdmi-out');
        if ((couldReceive&&!cameraSource) || port.role==='bidirectional') add('unknown-source/'+address.deviceId,'information','Signal source unverified',
          'The connected output has no documented upstream path in this model.',
          'Confirm whether the device generates the signal or needs an internal route.',{kind:'device',id:address.deviceId},where);
      }
    }

    let incompatibleCrosspoint:SignalEdge|undefined;
    for (const edge of internal) if (edge.kind==='crosspoint') {
      const inputKey=addressKey(edge.from), inputs=patchIns.get(inputKey), outputs=patchOuts.get(key);
      const inputFormat=index.physical.get(inputKey)?.format,outputFormat=index.physical.get(key)?.format;
      if (inputs && outputs && (inputFormat && outputFormat && inputFormat!==outputFormat ||
          !inputs.has('unknown') && !outputs.has('unknown') && [...outputs].some(signal=>!inputs.has(signal)))) {
        incompatibleCrosspoint=edge;
        add('crosspoint-conflict/'+key,'error','Crosspoint signal or format conflict',
          'The connected input and routed output declare different signals or formats on this pass-through route.',
          'Match the signal formats on the Videohub route or plan a verified converter.',where);
      }
    }
    return [...physicalIn,...internal.filter(edge=>{
      if (edge===incompatibleCrosspoint) return false;
      if (alternate(edge)) return alternatives.includes(edge);
      return !audio(edge) || attachedInputs.has(addressKey(edge.from));
    })];
  }

  // Walk upstream once from connected outputs, recording finish order for strongly connected components.
  const upstream=new Map<string,SignalEdge[]>(), downstream=new Map<string,SignalEdge[]>(), finished:string[]=[];
  for (const root of roots) {
    const stack:{address:SignalAddress;complete:boolean}[]=[{address:root,complete:false}];
    while (stack.length) {
      const {address,complete}=stack.pop()!;
      const key=addressKey(address);
      if (complete) { finished.push(key);continue; }
      if (upstream.has(key)) continue;
      const edges=inspect(address);
      upstream.set(key,edges);
      stack.push({address,complete:true});
      for (const edge of edges) {
        const from=addressKey(edge.from);
        const reversed=downstream.get(from) ?? [];
        reversed.push(edge);
        downstream.set(from,reversed);
        stack.push({address:edge.from,complete:false});
      }
    }
  }
  const seen=new Set<string>();
  for (const start of finished.reverse()) {
    if (seen.has(start)) continue;
    const component=new Set([start]), stack=[start];
    seen.add(start);
    while (stack.length) for (const edge of downstream.get(stack.pop()!) ?? []) {
      const next=addressKey(edge.to);
      if (!seen.has(next)) { seen.add(next);component.add(next);stack.push(next); }
    }
    const loop=[...component].flatMap(key=>upstream.get(key) ?? []).find(edge=>edge.kind==='cable'&&
      component.has(addressKey(edge.from))&&(component.size>1||addressKey(edge.from)===addressKey(edge.to)));
    if(loop?.kind==='cable') add('feedback/'+loop.cableId,'information','Planned signal feedback',
      'This connected component can feed back into itself through modeled paths. It may be intentional.',
      'Trace the cycle and confirm the loop is required for the planned operation.',cableTarget(loop.cableId));
  }
  return [...findings.values()];
}

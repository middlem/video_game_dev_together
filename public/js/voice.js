// Proximity voice: a direct WebRTC link between each pair, volume follows distance in the office.
// Only the player with the lower id ever makes an offer, so two people pressing V at once cannot collide.
// Each link has one two-way audio line for its whole life; the mic just swaps its track in and out.
import { audio } from './audio.js';
const cfg = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
export class Voice {
  constructor(send) { this.send = send; this.peers = new Map(); this.stream = null; this.me = 0; }
  get on() { return !!this.stream; }
  get track() { return this.stream?.getAudioTracks()[0] || null; }
  async toggle(ids) {
    if (this.stream) { for (const t of this.stream.getTracks()) t.stop(); this.stream = null; this.swap(); this.send({ t: 'voice', on: false }); return false; }
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Voice needs an https:// address or localhost.');
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    this.swap(); this.send({ t: 'voice', on: true }); for (const id of ids) this.link(id); return true;
  }
  swap() { for (const p of this.peers.values()) p.line?.sender.replaceTrack(this.track).catch(e => console.warn('voice', e)); }
  peer(id) {
    let p = this.peers.get(id); if (p) return p; const pc = new RTCPeerConnection(cfg); p = { pc, line: null, el: null, an: null, early: [], tries: 0, queue: Promise.resolve() }; this.peers.set(id, p);
    pc.onicecandidate = e => e.candidate && this.send({ t: 'sig', to: id, d: { c: e.candidate } });
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && this.me < id && p.tries++ < 3) this.run(p, () => this.offer(id, p, true)); };
    pc.ontrack = e => { p.el ||= new Audio(); const s = new MediaStream([e.track]); p.el.srcObject = s; p.el.play().catch(() => {}); if (audio.ctx) { p.an = audio.ctx.createAnalyser(); p.an.fftSize = 256; audio.ctx.createMediaStreamSource(s).connect(p.an); } };
    return p;
  }
  // One step at a time per link, in the order the messages arrived.
  run(p, f) { return p.queue = p.queue.then(f).catch(e => { if (p.pc.signalingState !== 'closed') console.warn('voice', e); }); }
  async offer(id, p, iceRestart = false) {
    if (!p.line) { p.line = p.pc.addTransceiver('audio', { direction: 'sendrecv' }); await p.line.sender.replaceTrack(this.track); }
    await p.pc.setLocalDescription(await p.pc.createOffer({ iceRestart })); this.send({ t: 'sig', to: id, d: { s: p.pc.localDescription } });
  }
  link(id) {
    if (!this.stream || id === this.me || this.peers.get(id)) return;
    if (this.me < id) { const p = this.peer(id); this.run(p, () => this.offer(id, p)); } else this.send({ t: 'sig', to: id, d: { please: 1 } });
  }
  signal(from, d) {
    if (!d) return; if (d.please) { if (this.me < from && !this.peers.has(from)) { const p = this.peer(from); this.run(p, () => this.offer(from, p)); } return; }
    const p = this.peer(from), pc = p.pc;
    return this.run(p, async () => {
      if (d.c) { if (pc.remoteDescription) await pc.addIceCandidate(d.c); else p.early.push(d.c); return; }
      if (!d.s) return; await pc.setRemoteDescription(d.s);
      if (d.s.type === 'offer') { if (!p.line) { p.line = pc.getTransceivers()[0]; p.line.direction = 'sendrecv'; await p.line.sender.replaceTrack(this.track); } await pc.setLocalDescription(await pc.createAnswer()); this.send({ t: 'sig', to: from, d: { s: pc.localDescription } }); }
      for (const c of p.early.splice(0)) await pc.addIceCandidate(c);
    });
  }
  drop(id) { const p = this.peers.get(id); if (p) { p.pc.close(); if (p.el) p.el.srcObject = null; this.peers.delete(id); } }
  reset() { for (const id of [...this.peers.keys()]) this.drop(id); }
  level(id, dist) { const p = this.peers.get(id); if (!p) return 0; if (p.el) p.el.volume = Math.max(0, Math.min(1, 1.15 - dist / 17)); if (!p.an) return 0; const a = p.buf ||= new Float32Array(256); p.an.getFloatTimeDomainData(a); let s = 0; for (const x of a) s += x * x; return Math.sqrt(s / 256); }
}

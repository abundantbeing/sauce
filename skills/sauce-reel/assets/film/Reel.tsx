import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, Freeze, Img, OffthreadVideo, staticFile, useCurrentFrame } from 'remotion';
import tl from './tl.json';

const TAKES: Record<string, { pointer: { t: number; x: number; y: number; down?: boolean }[] }> = {};

const FPS = tl.fps;
const W = 1920;
const BG = tl.look.bg;
const DISPLAY = tl.look.display;
const MONO = tl.look.mono;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const out = (k: number) => 1 - Math.pow(1 - k, 4);
const prog = (T: number, from: number, dur: number) => clamp((T - from) / dur);
const bump = (T: number, at: number, half: number) => clamp(1 - Math.abs(T - at) / half);

const FontGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [handle] = useState(() => delayRender('fonts'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const faces = tl.look.fonts.map(f => new FontFace(f.family, `url(${staticFile(f.file)})`, { weight: String(f.weight) }));
    Promise.all(faces.map(f => f.load().then(l => document.fonts.add(l)))).then(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return ready ? <>{children}</> : null;
};

const CUTS = tl.shots.slice(1).map(s => s.from);
const Bloom: React.FC<{ T: number }> = ({ T }) => {
  let a = 0;
  for (const c of CUTS) a = Math.max(a, Math.pow(bump(T, c, 0.2), 1.6));
  return a > 0.001 ? <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 48%, #FFFFFF 0%, ${tl.look.glow} 60%, ${BG} 100%)`, opacity: a }} /> : null;
};
const cutBlur = (T: number) => { let b = 0; for (const c of CUTS) b = Math.max(b, bump(T, c, 0.22)); return 34 * b * b; };

type Key = { T: number; s: number; fx: number; fy: number; sx: number; sy: number };
const camAt = (keys: Key[], T: number): Key => {
  if (T <= keys[0].T) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (T <= keys[i].T) {
      const a = keys[i - 1], b = keys[i];
      const k = inOut(prog(T, a.T, b.T - a.T));
      return { T, s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)), fx: lerp(a.fx, b.fx, k), fy: lerp(a.fy, b.fy, k), sx: lerp(a.sx, b.sx, k), sy: lerp(a.sy, b.sy, k) };
    }
  }
  return keys[keys.length - 1];
};
const pointerAt = (take: string, t: number) => {
  const p = TAKES[take]?.pointer;
  if (!p?.length) return null;
  if (t <= p[0].t) return { x: p[0].x, y: p[0].y, press: 0 };
  let lo = 0, hi = p.length - 1;
  while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (p[mid].t <= t) lo = mid; else hi = mid; }
  const a = p[lo], b = p[hi];
  const k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t)) : 0;
  let press = 0;
  for (const q of p) if (q.down && t >= q.t) press = Math.max(press, 1 - clamp((t - q.t) / 0.45));
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), press };
};
const Pointer: React.FC<{ x: number; y: number; press: number }> = ({ x, y, press }) => (
  <>
    {press > 0.01 && <div style={{ position: 'absolute', left: x * 2 - 60, top: y * 2 - 60, width: 120, height: 120, borderRadius: 60, border: '5px solid rgba(220,230,255,.9)', opacity: press, transform: `scale(${0.35 + (1 - press) * 0.9})` }} />}
    <svg width={56} height={56} viewBox="0 0 24 24" style={{ position: 'absolute', left: x * 2 - 6, top: y * 2 - 4, filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.55))' }}>
      <path d="M4 2.5 L4 19 L8.6 14.9 L11.6 21.6 L14.4 20.3 L11.5 13.8 L17.6 13.6 Z" fill="#FFFFFF" stroke="#0A0B2A" strokeWidth={1.3} strokeLinejoin="round" />
    </svg>
  </>
);
const Shot: React.FC<{ T: number; shot: (typeof tl.shots)[number] }> = ({ T, shot }) => {
  const t = shot.t0 + (T - shot.from) * shot.speed;
  const frame = Math.round(clamp(t * FPS, 0, shot.frames - 1));
  const c = camAt(shot.cam as Key[], T);
  const k = 0.75 * c.s;
  const p = pointerAt(shot.take, t);
  const blur = cutBlur(T);
  if ((shot as { phone?: boolean }).phone) {
    const rise = 1 - out(prog(T, shot.from, 0.9));
    return (
      <AbsoluteFill style={{ background: BG, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
        <div style={{ position: 'absolute', left: W / 2 - 212, top: 60 + rise * 60, width: 424, height: 918, borderRadius: 54, overflow: 'hidden', border: '10px solid #0B0B10' }}>
          <Freeze frame={frame}><OffthreadVideo src={staticFile(`scenes/${shot.take}.mp4`)} muted style={{ width: 404, height: 874, objectFit: 'cover' }} /></Freeze>
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: BG, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
      <div style={{ position: 'absolute', width: 2560, height: 1440, transformOrigin: '0 0', transform: `translate(${(c.sx - c.fx * k).toFixed(2)}px, ${(c.sy - c.fy * k).toFixed(2)}px) scale(${k.toFixed(5)})` }}>
        <Freeze frame={frame}><OffthreadVideo src={staticFile(`scenes/${shot.take}.mp4`)} muted style={{ width: 2560, height: 1440 }} /></Freeze>
        {p && <Pointer {...p} />}
      </div>
    </AbsoluteFill>
  );
};

const Line: React.FC<{ T: number; line: (typeof tl.lines)[number] }> = ({ T, line }) => {
  if (T < line.from - 0.02 || T > line.to + 0.4) return null;
  const a = out(prog(T, line.from, 0.55));
  const z = inOut(prog(T, line.to, 0.35));
  const o = a * (1 - z);
  const base: React.CSSProperties = { position: 'absolute', left: 0, width: W, top: 978, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: 62, lineHeight: 1, color: '#FFFFFF', whiteSpace: 'nowrap', textShadow: '0 2px 18px rgba(3,4,20,.95)' };
  const v = line.voice === 'rise' ? { opacity: o, transform: `translateY(${(1 - a) * 34 - z * 14}px)`, filter: `blur(${((1 - a) * 10 + z * 8).toFixed(1)}px)` }
    : line.voice === 'track' ? { opacity: o, letterSpacing: `${(0.05 + (1 - a) * 0.22).toFixed(3)}em`, filter: `blur(${((1 - a) * 6 + z * 8).toFixed(1)}px)` }
    : { opacity: 1 - z, clipPath: `inset(-20% ${((1 - a) * 100).toFixed(1)}% -20% 0)`, filter: `blur(${(z * 8).toFixed(1)}px)` };
  return <div style={{ ...base, ...v }}>{line.text}</div>;
};
const Scrim: React.FC<{ T: number }> = ({ T }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(4,5,22,0) 64%, rgba(4,5,22,.82) 80%, rgba(4,5,22,.98) 100%)', opacity: prog(T, tl.shots[0].from + 0.6, 0.8) * (1 - prog(T, tl.end.from - 0.4, 0.4)) }} />
);

const EndCard: React.FC<{ T: number }> = ({ T }) => {
  const E = tl.end;
  const a = out(prog(T, E.from, 0.9)), b = out(prog(T, E.from + 1.2, 0.7));
  const creep = 1 + 0.035 * prog(T, E.from, E.to - E.from);
  return (
    <AbsoluteFill style={{ background: BG, transform: `scale(${creep.toFixed(5)})`, opacity: 1 - inOut(prog(T, E.to - 0.9, 0.9)) }}>
      {(E as { mark?: string }).mark && <Img src={staticFile((E as { mark?: string }).mark!)} style={{ position: 'absolute', left: W / 2 - 80, top: 150, width: 160, height: 160, opacity: a, transform: `scale(${(0.92 + 0.08 * a).toFixed(4)})` }} />}
      <div style={{ position: 'absolute', width: W, top: 372, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: 200, color: '#FFFFFF', letterSpacing: `${(0.02 + (1 - a) * 0.16).toFixed(3)}em`, opacity: a, filter: `blur(${((1 - a) * 16).toFixed(1)}px)` }}>{E.name}</div>
      <div style={{ position: 'absolute', width: W, top: 668, textAlign: 'center', opacity: b, transform: `translateY(${(1 - b) * 20}px)`, fontFamily: MONO, fontSize: 32, color: '#EEF1FF' }}>{E.install}</div>
      <div style={{ position: 'absolute', width: W, top: 790, textAlign: 'center', fontFamily: MONO, fontSize: 20, letterSpacing: '0.42em', color: '#B9C2E8', opacity: b * 0.9 }}>{E.fact}</div>
    </AbsoluteFill>
  );
};

export const Reel: React.FC = () => {
  const T = useCurrentFrame() / FPS;
  const shot = tl.shots.find(s => T >= s.from && T < s.to);
  const bars = tl.bars * (1 - out(prog(T, tl.shots[0].from, 0.9)));
  return (
    <FontGate>
      <AbsoluteFill style={{ background: BG }}>
        {shot && <Shot T={T} shot={shot} />}
        {T >= tl.end.from && <EndCard T={T} />}
        <Scrim T={T} />
        {tl.lines.map(l => <Line key={l.text} T={T} line={l} />)}
        {bars > 0.5 && <><div style={{ position: 'absolute', top: 0, width: W, height: bars, background: '#000' }} /><div style={{ position: 'absolute', bottom: 0, width: W, height: bars, background: '#000' }} /></>}
        <Bloom T={T} />
        <Audio src={staticFile('audio/soundtrack.wav')} />
      </AbsoluteFill>
    </FontGate>
  );
};

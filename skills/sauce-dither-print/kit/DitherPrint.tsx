'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { ditherPrint } from './dither-print.js';

export type DitherPrintHandle = { set: (p: number) => void; smile: (on: boolean) => void; hop: () => void };

type Props = {
  calm?: string;
  happy?: string;
  text?: string;
  ink: string;
  light?: boolean;
  zoom?: number;
  seed?: number;
  name?: string;
  idle?: string;
  done?: string;
  className?: string;
};

export const DitherPrint = forwardRef<DitherPrintHandle, Props>(function DitherPrint(
  { calm, happy, text, ink, light, zoom, seed, name, idle = 'Developing', done = 'Done', className },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const print = useRef<DitherPrintHandle | null>(null);
  useEffect(() => {
    if (!host.current) return;
    const p = ditherPrint(host.current, { calm, happy, text, ink, light, zoom, seed });
    print.current = p;
    return () => {
      p.destroy();
      print.current = null;
    };
  }, [calm, happy, text, ink, light, zoom, seed]);
  useImperativeHandle(
    ref,
    () => ({
      set: (p) => print.current?.set(p),
      smile: (on) => print.current?.smile(on),
      hop: () => print.current?.hop(),
    }),
    [],
  );
  return (
    <div ref={host} className={['dp', className].filter(Boolean).join(' ')} aria-hidden style={{ ['--ink' as string]: ink }}>
      <span className="dp__marks" />
      {name ? (
        <span className="dp__cap">
          <span>{name}</span>
          <span className="dp__state">
            <b data-when="forming">{idle}</b>
            <b data-when="happy">{done}</b>
          </span>
        </span>
      ) : null}
    </div>
  );
});

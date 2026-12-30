import type { Figure, HairlineOptions } from '@lucasmarkes/hairline';
import { cn } from 'cn';
import { useEffect, useRef } from 'react';

interface LineFigureProps {
  draw: (element: HTMLElement, options?: HairlineOptions) => Figure;
  play?: boolean;
  className?: string;
}

/**
 * A decorative line drawing that answers the pointer. It takes the drawing function itself because
 * the package's React entry would bundle all of its figures to use one.
 */
export const LineFigure = ({ draw, play = false, className }: LineFigureProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const figure = draw(ref.current, { play });
    return () => figure.destroy();
  }, [draw, play]);

  return <div ref={ref} aria-hidden className={cn('line-figure aspect-5/4 w-full', className)} />;
};

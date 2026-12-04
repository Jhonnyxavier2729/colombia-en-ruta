import type { ImgHTMLAttributes } from 'react';
import imageManifest from '../imageManifest.json';

type Variant = { src: string; width: number };
const manifest: Record<string, Variant[]> = imageManifest;

/**
 * Renders a JPEG from public/images with responsive WebP candidates generated
 * by `npm run images`. A plain <img srcset> is used instead of <picture>:
 * React assigns `src` before the <img> is attached to a <picture>, which makes
 * eager images download the JPEG fallback as well as the WebP.
 */
export default function Photo({ src, sizes, ...img }: ImgHTMLAttributes<HTMLImageElement> & { src: string; sizes: string; alt: string }) {
  const variants = manifest[src];
  const srcSet = variants?.map(({ src: file, width }) => `${file} ${width}w`).join(', ');
  return <img {...img} srcSet={srcSet} sizes={srcSet ? sizes : undefined} src={src} />;
}

// The parts of Fallboard's glass renderer (fbglass.js) the app uses.
export type GlassBackdropOptions = {
  // The element the glass and its scene are measured against.
  root?: () => HTMLElement;
  // How often it redraws while nothing else asks it to (Infinity: every update).
  fps?: number;
  reducedTransparency?: () => boolean;
  record?: (step: string, ms: number) => void;
};

export interface GlassBackdrop {
  options: GlassBackdropOptions;
  // Draws every registered piece of glass over `paint`'s scene: `paint`
  // draws what is under the glass (in CSS pixels, over black), and is called
  // again only when `sceneVersion` changes. Returns early when nothing moved.
  update(
    width: number,
    height: number,
    timeMs: number,
    paint: (context: CanvasRenderingContext2D) => boolean | void,
    sceneVersion?: string,
  ): void;
  invalidate(): void;
}

export const GlassBackdrop: new (options?: GlassBackdropOptions) => GlassBackdrop;
// Gives every element matching GLASS_SELECTOR under `root` a refraction
// canvas, now and as they come and go. Returns a function that detaches.
export function attachGlassMaterials(glass: GlassBackdrop, root?: ParentNode): () => void;
export const GLASS_SELECTOR: string;

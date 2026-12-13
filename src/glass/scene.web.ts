// Fallboard's glass on the web (dist/js/library.js initGlass, kick, frame,
// paint): every piece of glass in the app ([data-material="glass"]) is drawn
// by Fallboard's own renderer (./fbglass.js), which refracts a scene of what
// is under it. WebGL can't read the page, so the scene is drawn here, as
// Fallboard draws its library's: every box, gradient, image and line of
// text near a piece of glass, where it sits, at its opacity, its corners
// its own (round, or the squircle it's clipped to). Drawn again only when
// something may have moved: a scroll, a press, a change to the page (every
// animation frame changes a style).

// The bundle marks itself an ES module (__esModule) with named exports.
import * as FBGlass from './fbglass';
import type { GlassBackdrop } from './fbglass';
import { colors, glassFilters } from '../theme/tokens';

const GLASS = '[data-material="glass"]';
// how far around a piece of glass the scene is drawn
const BAND = 32;

let glass: GlassBackdrop | null = null;
let started = false;
let sceneV = 0;
let queued = false;
let busyUntil = 0;
// until then the scene is drawn again every frame (library.js sceneUntil):
// a CSS animation or transition moves things without touching the DOM
let sceneUntil = 0;

// ---------------------------------------------------------------- styles

// Fallboard's .glass-material rules (dist/index.html "glass material"), on the
// app's glass: what shows without WebGL or with Increase Contrast, and how
// the renderer's canvas sits once it draws (data-refracted).
const CSS = `
${GLASS} {
  isolation: isolate;
  background-color: ${colors.glassFill};
  -webkit-backdrop-filter: ${colors.glassFilter};
  backdrop-filter: ${colors.glassFilter};
}
[data-refracted="true"] { isolation: isolate; }
html ${GLASS}[data-refracted="true"] {
  background-color: transparent !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
.glass-refraction {
  position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none;
  border-radius: 0 !important; display: none;
  filter: ${glassFilters.calm};
}
[data-refracted="true"] > .glass-refraction { display: block; }
[data-glass="read"] > .glass-refraction { filter: ${glassFilters.read}; }
@media (prefers-contrast: more) {
  ${GLASS} {
    background-color: ${colors.glassSolid};
    outline: 1px solid ${colors.glassOutline};
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
`;

function installStyles() {
  const style = document.createElement('style');
  style.setAttribute('data-glass-styles', '');
  style.textContent = CSS;
  document.head.appendChild(style);
}

// ---------------------------------------------------------------- the loop

export function startGlass() {
  if (started || typeof document === 'undefined') return;
  started = true;
  installStyles();
  try {
    glass = new FBGlass.GlassBackdrop({
      root: () => document.body,
      // as Fallboard's library: every frame of a scroll, never one behind
      fps: Infinity,
      reducedTransparency: () => window.matchMedia('(prefers-contrast: more)').matches,
    });
    FBGlass.attachGlassMaterials(glass, document.body);
  } catch {
    glass = null;
    return;
  }
  document.addEventListener('scroll', () => kick(), { capture: true, passive: true });
  document.addEventListener('pointermove', () => kick(), { capture: true, passive: true });
  for (const type of ['pointerdown', 'pointerup', 'pointercancel']) {
    document.addEventListener(type, () => kick(500), true);
  }
  const animating = () => {
    sceneUntil = performance.now() + 600;
    kick(600);
  };
  for (const type of ['animationstart', 'transitionrun']) {
    document.addEventListener(type, animating, true);
  }
  for (const type of ['animationend', 'transitionend']) {
    document.addEventListener(type, () => kick(120), true);
  }
  window.addEventListener('resize', () => {
    remeasure();
    kick(200);
  });
  new MutationObserver((list) => {
    let changed = false;
    for (const m of list) {
      const target = m.target as Element;
      // the renderer's own marks and canvases move nothing in the scene
      if (target.nodeType === 1 && target.classList?.contains('glass-refraction')) continue;
      if (m.attributeName && /^data-(refracted|glass)/.test(m.attributeName)) continue;
      if (m.type === 'childList' || m.type === 'characterData') remeasure();
      else if (target.nodeType === 1) styleOf.delete(target);
      changed = true;
    }
    if (changed) kick(120);
  }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  document.fonts?.ready.then(() => {
    remeasure();
    kick();
  });
  kick(500);
}

function kick(ms = 0) {
  sceneV++;
  if (ms) busyUntil = Math.max(busyUntil, performance.now() + ms);
  if (!queued) {
    queued = true;
    requestAnimationFrame(frame);
  }
}

function frame(ms: number) {
  queued = false;
  if (!glass) return;
  const root = document.body.getBoundingClientRect();
  if (performance.now() < sceneUntil) sceneV++;
  glass.update(root.width, root.height, ms, paint, String(sceneV));
  if (performance.now() < busyUntil) {
    queued = true;
    requestAnimationFrame(frame);
  }
}

// ---------------------------------------------------------------- what the scene can draw

type Look = {
  clips: boolean; // overflow: anything inside is cut to this box
  background: string | null; // a colour, not transparent
  gradient: string | null; // a linear-gradient()
  image: string | null; // a url()
  imageSize: string;
  radii: [number, number, number, number];
  clipPath: string | null; // a squircle: path('…')
  border: { width: number; color: string } | null;
  text: TextLook | null;
};
type TextLook = { font: string; color: string; size: number; spacing: number; upper: boolean };
type Word = { text: string; fx: number; fy: number; fw: number; fh: number };

const styleOf = new Map<Element, Look>();
const wordsOf = new WeakMap<Element, { width: number; height: number; words: Word[] }>();
let candidates: Element[] | null = null;

function remeasure() {
  candidates = null;
  styleOf.clear();
}

const transparent = (color: string) =>
  !color || color === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(color);

function lookOf(element: Element): Look {
  const cached = styleOf.get(element);
  if (cached) return cached;
  const cs = getComputedStyle(element);
  const px = (value: string) => parseFloat(value) || 0;
  const bg = cs.backgroundImage;
  const ownText = [...element.childNodes].some(
    (node) => node.nodeType === 3 && (node.textContent ?? '').trim(),
  );
  const borderWidth = px(cs.borderTopWidth);
  const look: Look = {
    clips: cs.overflowX !== 'visible' || cs.overflowY !== 'visible',
    background: transparent(cs.backgroundColor) ? null : cs.backgroundColor,
    gradient: bg.startsWith('linear-gradient') ? bg : null,
    image: bg.startsWith('url(') ? bg.slice(4, -1).replace(/^["']|["']$/g, '') : null,
    imageSize: cs.backgroundSize,
    radii: [
      px(cs.borderTopLeftRadius),
      px(cs.borderTopRightRadius),
      px(cs.borderBottomRightRadius),
      px(cs.borderBottomLeftRadius),
    ],
    clipPath: cs.clipPath.startsWith('path(') ? cs.clipPath : null,
    border:
      borderWidth > 0 && cs.borderTopStyle !== 'none' && !transparent(cs.borderTopColor)
        ? { width: borderWidth, color: cs.borderTopColor }
        : null,
    text: ownText
      ? {
          font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`,
          color: cs.color,
          size: px(cs.fontSize),
          spacing: px(cs.letterSpacing),
          upper: cs.textTransform === 'uppercase',
        }
      : null,
  };
  styleOf.set(element, look);
  return look;
}

// Everything under the page but the glass itself (and what is on it), in
// the order it paints.
function candidateList(): Element[] {
  if (candidates) return candidates;
  const list: Element[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      const element = node as Element;
      if (element.matches(GLASS)) return NodeFilter.FILTER_REJECT;
      const tag = element.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'CANVAS' || tag === 'IMG') {
        return NodeFilter.FILTER_REJECT;
      }
      // icons: Fallboard's scene doesn't draw them either
      if (element instanceof SVGElement) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) list.push(node as Element);
  candidates = list;
  return list;
}

// ---------------------------------------------------------------- painting

type Box = { x: number; y: number; w: number; h: number };
let rects = new Map<Element, Box>();
let opacities = new Map<Element, number>();
let rootBox: DOMRect;

function boxOf(element: Element): Box {
  let box = rects.get(element);
  if (!box) {
    const r = element.getBoundingClientRect();
    box = { x: r.left - rootBox.left, y: r.top - rootBox.top, w: r.width, h: r.height };
    rects.set(element, box);
  }
  return box;
}

// Its opacity as it shows: its own times every ancestor's, read as it is
// now (an animation changes it without changing the page).
function opacityOf(element: Element | null): number {
  if (!element || element === document.body) return 1;
  const known = opacities.get(element);
  if (known !== undefined) return known;
  const cs = getComputedStyle(element);
  const value =
    cs.visibility === 'hidden' ? 0 : parseFloat(cs.opacity) * opacityOf(element.parentElement);
  opacities.set(element, value);
  return value;
}

// The boxes that cut it off: every ancestor that clips what is inside it.
function clipOf(element: Element): Box | null {
  let clip: Box | null = null;
  for (let a = element.parentElement; a && a !== document.body; a = a.parentElement) {
    if (!lookOf(a).clips) continue;
    const b = boxOf(a);
    if (!clip) clip = { ...b };
    else {
      const x = Math.max(clip.x, b.x);
      const y = Math.max(clip.y, b.y);
      clip = {
        x,
        y,
        w: Math.min(clip.x + clip.w, b.x + b.w) - x,
        h: Math.min(clip.y + clip.h, b.y + b.h) - y,
      };
    }
  }
  return clip;
}

const pathMade = new Map<string, Path2D>();

// Its outline: the squircle it is clipped to, or its rounded rectangle.
function outline(ctx: CanvasRenderingContext2D, element: Element, look: Look, box: Box) {
  if (look.clipPath) {
    const d = look.clipPath.slice(look.clipPath.indexOf('"') + 1, look.clipPath.lastIndexOf('"'));
    let path = pathMade.get(d);
    if (!path) {
      path = new Path2D(d);
      pathMade.set(d, path);
      if (pathMade.size > 300) pathMade.delete(pathMade.keys().next().value as string);
    }
    // the path is in the element's own pixels; scaled with it while it grows
    const html = element as HTMLElement;
    const sx = html.offsetWidth ? box.w / html.offsetWidth : 1;
    const sy = html.offsetHeight ? box.h / html.offsetHeight : 1;
    const before = ctx.getTransform();
    ctx.translate(box.x, box.y);
    ctx.scale(sx, sy);
    ctx.clip(path);
    ctx.setTransform(before);
    return;
  }
  const max = Math.min(box.w, box.h) / 2;
  const radii = look.radii.map((r) => Math.min(r, max));
  ctx.beginPath();
  if (radii.some((r) => r > 0) && typeof ctx.roundRect === 'function') {
    ctx.roundRect(box.x, box.y, box.w, box.h, radii);
  } else {
    ctx.rect(box.x, box.y, box.w, box.h);
  }
  ctx.clip();
}

const images = new Map<string, HTMLImageElement>();
function imageFor(url: string): HTMLImageElement | null {
  let image = images.get(url);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.onload = () => kick();
    image.src = url;
    images.set(url, image);
  }
  return image.complete && image.naturalWidth ? image : null;
}

function drawImage(ctx: CanvasRenderingContext2D, image: HTMLImageElement, look: Look, box: Box) {
  const iw = image.naturalWidth;
  const ih = image.naturalHeight;
  let w = box.w;
  let h = box.h;
  if (look.imageSize === 'cover' || look.imageSize === 'contain') {
    const scale =
      look.imageSize === 'cover' ? Math.max(box.w / iw, box.h / ih) : Math.min(box.w / iw, box.h / ih);
    w = iw * scale;
    h = ih * scale;
  }
  ctx.drawImage(image, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
}

// A CSS linear-gradient() as the canvas draws one, over the box.
function gradientFill(ctx: CanvasRenderingContext2D, css: string, box: Box): CanvasGradient | null {
  const inner = css.slice(css.indexOf('(') + 1, css.lastIndexOf(')'));
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ',' && depth === 0) {
      parts.push(inner.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(inner.slice(start).trim());
  let angle = 180;
  const first = parts[0];
  if (/^-?[\d.]+(deg|turn|rad)$/.test(first)) {
    const value = parseFloat(first);
    angle = first.endsWith('turn') ? value * 360 : first.endsWith('rad') ? (value * 180) / Math.PI : value;
    parts.shift();
  } else if (first.startsWith('to ')) {
    const to = first.slice(3);
    const dx = to.includes('right') ? 1 : to.includes('left') ? -1 : 0;
    const dy = to.includes('bottom') ? 1 : to.includes('top') ? -1 : 0;
    // a corner: the line runs perpendicular to the other diagonal
    angle = dx && dy ? (Math.atan2(dx * box.h, -dy * box.w) * 180) / Math.PI : (Math.atan2(dx, -dy) * 180) / Math.PI;
    parts.shift();
  }
  const a = (angle * Math.PI) / 180;
  const sin = Math.sin(a);
  const cos = Math.cos(a);
  const half = (Math.abs(box.w * sin) + Math.abs(box.h * cos)) / 2;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const g = ctx.createLinearGradient(cx - sin * half, cy + cos * half, cx + sin * half, cy - cos * half);
  const stops = parts.map((part) => {
    const at = part.match(/\s(-?[\d.]+)(%|px)$/);
    const color = at ? part.slice(0, at.index).trim() : part;
    const position = at ? (at[2] === '%' ? parseFloat(at[1]) / 100 : parseFloat(at[1]) / (half * 2)) : NaN;
    return { color, position };
  });
  if (stops.length < 2) return null;
  if (Number.isNaN(stops[0].position)) stops[0].position = 0;
  if (Number.isNaN(stops[stops.length - 1].position)) stops[stops.length - 1].position = 1;
  for (let i = 1; i < stops.length - 1; i++) {
    if (!Number.isNaN(stops[i].position)) continue;
    let j = i;
    while (Number.isNaN(stops[j].position)) j++;
    const from = stops[i - 1].position;
    const step = (stops[j].position - from) / (j - i + 1);
    for (let k = i; k < j; k++) stops[k].position = from + step * (k - i + 1);
  }
  let last = 0;
  for (const stop of stops) {
    last = Math.min(1, Math.max(last, stop.position));
    try {
      g.addColorStop(last, stop.color);
    } catch {
      return null;
    }
  }
  return g;
}

// Its words, where each sits in it (as fractions of its box, so they follow
// it as it moves or grows), measured once per size.
function wordsIn(element: Element, box: Box): Word[] {
  const html = element as HTMLElement;
  const known = wordsOf.get(element);
  if (known && known.width === html.offsetWidth && known.height === html.offsetHeight) return known.words;
  const words: Word[] = [];
  const range = document.createRange();
  for (const node of element.childNodes) {
    if (node.nodeType !== 3) continue;
    const text = node.textContent ?? '';
    const pattern = /\S+/g;
    for (let m = pattern.exec(text); m; m = pattern.exec(text)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getClientRects()[0];
      if (!r || !box.w || !box.h) continue;
      words.push({
        text: m[0],
        fx: (r.left - rootBox.left - box.x) / box.w,
        fy: (r.top - rootBox.top - box.y) / box.h,
        fw: r.width / box.w,
        fh: r.height / box.h,
      });
    }
  }
  wordsOf.set(element, { width: html.offsetWidth, height: html.offsetHeight, words });
  return words;
}

function drawText(ctx: CanvasRenderingContext2D, element: Element, text: TextLook, box: Box) {
  const html = element as HTMLElement;
  const scale = html.offsetWidth ? box.w / html.offsetWidth : 1;
  ctx.font = text.font;
  if (scale !== 1) ctx.font = text.font.replace(/([\d.]+)px/, (_, n) => `${parseFloat(n) * scale}px`);
  ctx.fillStyle = text.color;
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) (ctx as { letterSpacing: string }).letterSpacing = `${text.spacing * scale}px`;
  const size = text.size * scale;
  for (const word of wordsIn(element, box)) {
    const x = box.x + word.fx * box.w;
    const y = box.y + word.fy * box.h;
    const h = word.fh * box.h;
    ctx.fillText(text.upper ? word.text.toUpperCase() : word.text, x, y + (Math.min(h, size * 1.5) + size * 0.7) / 2);
  }
}

function paint(ctx: CanvasRenderingContext2D) {
  rootBox = document.body.getBoundingClientRect();
  rects = new Map();
  opacities = new Map();
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, rootBox.width, rootBox.height);
  const bands: [number, number, number, number][] = [];
  for (const g of document.querySelectorAll(GLASS)) {
    const r = g.getBoundingClientRect();
    if (r.width && r.height) {
      bands.push([
        r.left - rootBox.left - BAND,
        r.top - rootBox.top - BAND,
        r.right - rootBox.left + BAND,
        r.bottom - rootBox.top + BAND,
      ]);
    }
  }
  if (!bands.length) return;
  for (const element of candidateList()) {
    if (!element.isConnected) continue;
    const look = lookOf(element);
    if (!look.background && !look.gradient && !look.image && !look.text && !look.border) continue;
    const box = boxOf(element);
    if (!box.w || !box.h) continue;
    if (!bands.some((b) => box.x + box.w > b[0] && box.y + box.h > b[1] && box.x < b[2] && box.y < b[3])) {
      continue;
    }
    const alpha = opacityOf(element);
    if (alpha <= 0.001) continue;
    const clip = clipOf(element);
    if (clip && (clip.w <= 0 || clip.h <= 0)) continue;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (clip) {
      ctx.beginPath();
      ctx.rect(clip.x, clip.y, clip.w, clip.h);
      ctx.clip();
    }
    if (look.background || look.gradient || look.image) {
      ctx.save();
      outline(ctx, element, look, box);
      if (look.background) {
        ctx.fillStyle = look.background;
        ctx.fillRect(box.x, box.y, box.w, box.h);
      }
      if (look.gradient) {
        const g = gradientFill(ctx, look.gradient, box);
        if (g) {
          ctx.fillStyle = g;
          ctx.fillRect(box.x, box.y, box.w, box.h);
        }
      }
      if (look.image) {
        const image = imageFor(look.image);
        if (image) drawImage(ctx, image, look, box);
      }
      ctx.restore();
    }
    if (look.border) {
      const inset = look.border.width / 2;
      const max = Math.min(box.w, box.h) / 2;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(
          box.x + inset,
          box.y + inset,
          box.w - inset * 2,
          box.h - inset * 2,
          look.radii.map((r) => Math.max(0, Math.min(r, max) - inset)),
        );
      } else {
        ctx.rect(box.x + inset, box.y + inset, box.w - inset * 2, box.h - inset * 2);
      }
      ctx.lineWidth = look.border.width;
      ctx.strokeStyle = look.border.color;
      ctx.stroke();
    }
    if (look.text) drawText(ctx, element, look.text, box);
    ctx.restore();
  }
}

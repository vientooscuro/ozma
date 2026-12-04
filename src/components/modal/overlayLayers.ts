import type { InjectionKey, Ref } from 'vue'

interface OverlayLayer {
  parent: OverlayLayer | undefined
  element?: HTMLElement
  zIndex: number
}

export const overlayParent: InjectionKey<OverlayLayer> =
  Symbol('overlay-parent')

export const modalPopupHost: InjectionKey<Readonly<Ref<HTMLElement | null>>> =
  Symbol('modal-popup-host')

const layers: OverlayLayer[] = []
let nextZIndex = 100050

export const createOverlayLayer = (
  parent: OverlayLayer | undefined,
): OverlayLayer => ({
  parent,
  zIndex: 0,
})

export function openOverlayLayer(layer: OverlayLayer): number {
  closeOverlayLayer(layer)
  if (layers.length === 0) nextZIndex = 100050
  layer.zIndex = ++nextZIndex
  layers.push(layer)
  return layer.zIndex
}

export function closeOverlayLayer(layer: OverlayLayer): void {
  const index = layers.indexOf(layer)
  if (index >= 0) layers.splice(index, 1)
}

export const isTopOverlayLayer = (layer: OverlayLayer): boolean =>
  layers[layers.length - 1] === layer

export function containsOverlayTarget(
  layer: OverlayLayer,
  target: EventTarget | null,
): boolean {
  if (!(target instanceof Node)) return false
  return layers.some((candidate) => {
    if (!candidate.element?.contains(target)) return false
    for (
      let ancestor: OverlayLayer | undefined = candidate;
      ancestor;
      ancestor = ancestor.parent
    ) {
      if (ancestor === layer) return true
    }
    return false
  })
}

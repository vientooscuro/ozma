/* Shared z-index ladder for floating layers.
 *
 * Poppers (`OzmaPopper`) are appended to `<body>`, modal containers
 * (`.vm--container`) are rendered inside `#app`. Both end up in the root
 * stacking context, so one counter is enough to keep them in "last opened
 * wins" order: the select list opened from inside a filters popup lands above
 * the popup, and a popup opened from inside a modal lands above the modal.
 *
 * This only works while nothing between the root and those elements creates a
 * stacking context of its own — see the note about `isolation` next to the
 * glass theme shells in `styles/style.scss` and `styles/glass2.scss`.
 */

const baseZIndex = 100050

let nextZIndex = baseZIndex
let openLayers = 0

export class OverlayLayer {
  private isHeld = false

  /* Puts `element` above every overlay that is currently open. */
  raise(element: HTMLElement) {
    if (!this.isHeld) {
      this.isHeld = true
      openLayers += 1
    }

    nextZIndex += 1
    element.style.zIndex = String(nextZIndex)
  }

  /* Gives the slot back. The ladder restarts from the base once the last
     overlay is closed, so the counter cannot creep upwards forever. */
  release() {
    if (!this.isHeld) {
      return
    }

    this.isHeld = false
    openLayers -= 1
    if (openLayers <= 0) {
      openLayers = 0
      nextZIndex = baseZIndex
    }
  }
}

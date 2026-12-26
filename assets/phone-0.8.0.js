// The dock is fixed in portrait. Leave desktop and the compact landscape header alone.
export function installPhoneDock() {
  const selector = '.temple-four .top nav'
  const buttonAt = (x, y) => document.elementFromPoint(x, y)?.closest(selector + ' button')
  let drag, preview, suppress = false

  function highlight(button) {
    if (preview === button) return
    preview?.removeAttribute('data-preview')
    preview = button
    preview?.setAttribute('data-preview', '')
  }

  function cancel() {
    highlight(null)
    drag = null
  }

  function start(event) {
    suppress = false
    cancel()
    if (!event.isPrimary || event.pointerType !== 'touch') return
    const nav = event.target.closest(selector)
    if (!nav || getComputedStyle(nav).position !== 'fixed') return
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, sliding: false }
  }

  function move(event) {
    if (!drag || drag.id !== event.pointerId) return
    if (!drag.sliding) {
      const dx = Math.abs(event.clientX - drag.x)
      const dy = Math.abs(event.clientY - drag.y)
      if (dy > 12 && dy > dx) return cancel()
      if (dx < 12) return
      drag.sliding = true
    }
    highlight(buttonAt(event.clientX, event.clientY))
  }

  function finish(event) {
    if (!drag || drag.id !== event.pointerId) return
    const sliding = drag.sliding
    cancel()
    if (!sliding) return
    // Ignore the synthetic tap on the original button after a slide.
    suppress = true
    const target = buttonAt(event.clientX, event.clientY)
    if (target && !target.hasAttribute('aria-current')) target.click()
  }

  function tap(event) {
    const button = event.target.closest(selector + ' button')
    if (!button || !event.detail || getComputedStyle(button.parentElement).position !== 'fixed') return
    if (suppress) {
      suppress = false
      event.stopPropagation()
      return
    }
    if (!button.hasAttribute('aria-current')) return
    const shell = button.closest('.temple-four')
    const panel = shell.querySelector('.four-panel:not([hidden])')
    // Keep normal navigation out of subpages, search results and overlays.
    if (!panel || shell.querySelector('.profile-overlay')) return
    event.stopPropagation()
    const content = panel.querySelector('.vt-start:not([hidden]) .th-home, .bp-page')
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    for (const el of [panel, content]) {
      if (el?.scrollTop) el.scrollTo({ top: 0, behavior })
    }
  }

  const handlers = { pointerdown: start, pointermove: move, pointerup: finish, pointercancel: cancel, click: tap }
  for (const [type, fn] of Object.entries(handlers)) document.addEventListener(type, fn, true)
  window.addEventListener('blur', cancel)
  return () => {
    cancel()
    window.removeEventListener('blur', cancel)
    for (const [type, fn] of Object.entries(handlers)) document.removeEventListener(type, fn, true)
  }
}

installPhoneDock()

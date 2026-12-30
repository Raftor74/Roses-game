export function $<K extends keyof HTMLElementTagNameMap>(selector: K, root?: ParentNode): HTMLElementTagNameMap[K]
export function $<E extends Element = HTMLElement>(selector: string, root?: ParentNode): E
export function $(selector: string, root: ParentNode = document): Element {
  const element = root.querySelector(selector)
  if (!element) throw new Error('Missing element: ' + selector)
  return element
}

export const button = (selector: string) => $<HTMLButtonElement>(selector)
export const icon = (name: string) => `<svg aria-hidden="true"><use href="#${name}"/></svg>`

export function screen(selector: '#choose' | '#map' | 'main') {
  for (const id of ['#choose', '#map', 'main']) $(id).hidden = id !== selector
}

interface DialogButton {
  label?: string
  action?: () => void
}

interface DialogOptions extends DialogButton {
  cancel?: DialogButton
  required?: boolean
  view?: 'reward' | 'treasure' | 'deckView' | 'bestiary'
}

export function show(title: string, html: string, options: DialogOptions = {}) {
  const modal = $('dialog')
  modal.onkeydown = null
  modal.className = options.view ?? ''
  modal.oncancel = options.required ? (event) => event.preventDefault() : null
  $('#dialogTitle').textContent = title
  $('#info').innerHTML = html
  const accept = button('#accept')
  accept.textContent = options.label ?? 'Понятно'
  accept.onclick = options.action ?? null
  const cancel = button('#cancel')
  cancel.hidden = !options.cancel
  cancel.textContent = options.cancel?.label ?? 'Назад'
  cancel.onclick = options.cancel?.action ?? null
  modal.scrollTop = 0
  modal.showModal()
}

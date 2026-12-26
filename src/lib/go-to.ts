/** Moves to an anchor on this page the way a normal link does, so `hashchange` listeners hear about it. */
export function goToAnchor(hash: string) {
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

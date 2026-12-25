// Makes the game installable and playable offline on a web address of its own (see site.mjs).
// The page from `npm run wifi` can go on the home screen too, but without offline play: that needs https.
// Inside a Claude artifact or any other frame this does nothing: frames cannot be installed and have no service worker.
export function installable() {
  if (globalThis.claude || window.top !== window || !isSecureContext || !document.querySelector('link[rel=manifest][data-offline]')) return;
  navigator.serviceWorker?.register('./sw.js').then(r => {
    if (!r.waiting) return;      // a new version is ready, and a reload alone never brings it in: ask it to take over (sw.js refuses while the game is open in another tab), then start again with it
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); r.waiting.postMessage('now');
  }).catch(() => {});      // without it the game still plays, only not offline
}
// iPhone and iPad: Safari gives web pages no full screen of their own. Only from the home screen does the game open without the browser's bars.
export const wantsHome = () => typeof window !== 'undefined' && window.top === window && !!document.querySelector('link[rel=manifest]') && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;
// Safari's own pinch event. `touch-action` stops the pinch as well, but not when the first finger went down on something that scrolls.
export function steady() { for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, e => e.preventDefault(), { passive: false }); }

/* Versione app: download nativi e funzionamento offline */
'use strict';
window.APP_DOWNLOADS = {
  save({ filename, data }) {
    const blob = data instanceof Blob ? data : new Blob([data]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return Promise.resolve({ status: 'saved' });
  }
};
if ('serviceWorker' in navigator && location.protocol !== 'app:') {
  // all'apertura controlla subito se c'è una versione nuova; quando è pronta propone di ricaricare
  const hadController = !!navigator.serviceWorker.controller;
  let shown = false;
  function offerReload() {
    if (shown || !hadController) return; shown = true;
    const bar = document.createElement('div'); bar.className = 'upd-bar'; bar.setAttribute('role', 'status');
    bar.innerHTML = '<span>È disponibile una nuova versione del Compendio.</span><button class="btn small primary" type="button">Aggiorna ora</button>';
    bar.querySelector('button').addEventListener('click', () => location.reload());
    document.body.appendChild(bar);
  }
  navigator.serviceWorker.addEventListener('controllerchange', offerReload);
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      const check = () => reg.update().catch(() => {});
      check();
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    }).catch(() => {});
  });
}

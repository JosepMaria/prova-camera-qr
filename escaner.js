/* Motor QR: primer API nativa, després biblioteca local opcional. */
'use strict';
window.QRLocal = (() => {
  let detector = null;
  let engine = 'No disponible';
  let detail = '';
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  // El fitxer opcional jsQR.js ha d'estar al mateix repositori.
  async function loadLocal() {
    if (typeof window.jsQR === 'function') return true;
    return new Promise(resolve => {
      const script = document.createElement('script');
      script.src = './jsQR.js';
      script.onload = () => resolve(typeof window.jsQR === 'function');
      script.onerror = () => resolve(false);
      document.head.append(script);
    });
  }
  async function init() {
    try {
      if ('BarcodeDetector' in window) {
        const formats = await BarcodeDetector.getSupportedFormats();
        if (formats.includes('qr_code')) {
          detector = new BarcodeDetector({formats:['qr_code']});
          engine = 'BarcodeDetector (natiu)';
          return;
        }
      }
    } catch (e) { detail = e.name + ': ' + e.message; }
    if (await loadLocal()) engine = 'jsQR (local)';
    else detail = 'API nativa no disponible. Afegeix jsQR.js al repositori.';
  }
  const ready = init();
  async function read(video) {
    await ready;
    if (detector) {
      try {
        const codes = await detector.detect(video);
        return codes[0]?.rawValue || null;
      } catch (e) {
        detector = null;
        if (await loadLocal()) engine = 'jsQR (local)';
        else { engine = 'No disponible'; detail = e.message; throw e; }
      }
    }
    if (typeof window.jsQR !== 'function') throw new Error(detail || 'Motor QR no disponible.');
    const scale = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(1, Math.round(video.videoWidth*scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight*scale));
    ctx.drawImage(video,0,0,canvas.width,canvas.height);
    const pixels = ctx.getImageData(0,0,canvas.width,canvas.height);
    return window.jsQR(pixels.data,pixels.width,pixels.height,{inversionAttempts:'attemptBoth'})?.data || null;
  }
  return {ready,read,engine:()=>engine,detail:()=>detail};
})();

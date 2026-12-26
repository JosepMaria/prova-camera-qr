/* Escàner extern. No consulta cap dada institucional ni desa imatges. */
'use strict';

// Només acceptem una URL HTTPS d'una implementació Apps Script /exec.
// La destinació concreta arriba de l'aplicació que ha obert aquesta pàgina.
function validarDestinacio(valor) {
    try {
        const u = new URL(valor);
        if (u.origin !== 'https://script.google.com' || u.username || u.password ||
            u.search || u.hash ||
            !/^\/(?:a\/macros\/institutlasegarra\.cat\/)?s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname)) {
            return null;
        }
        return u;
    } catch (_) {
        return null;
    }
}

// No naveguem mai directament a una adreça llegida d'un QR.
// Comprovem la implementació i reconstruïm la destinació autoritzada.
function interpretarQR(valor, base) {
    try {
        const u = new URL(valor.trim());
        if (u.origin !== base.origin || u.pathname !== base.pathname ||
            u.username || u.password || u.hash ||
            [...u.searchParams.keys()].length !== 1 ||
            u.searchParams.getAll('qr').length !== 1) return null;
        const qr = u.searchParams.get('qr');
        if (!qr || qr.length > 100 || qr.trim() !== qr || /[\u0000-\u001f\u007f]/.test(qr)) return null;
        const desti = new URL(base.href);
        desti.searchParams.set('qr', qr);
        return desti.href;
    } catch (_) {
        return null;
    }
}

const el = id => document.getElementById(id);
const video = el('video');
const base = validarDestinacio(new URLSearchParams(location.hash.slice(1)).get('retorn'));
let stream = null;
let generacio = 0;
let activant = false;
let retornant = false;
const missatge = text => { el('status').textContent = text; };

function controls() {
    el('start').disabled = !base || activant || !!stream || retornant || QRLocal.engine() === 'No disponible';
    el('stop').disabled = !activant && !stream;
}

function aturar() {
    generacio++;
    activant = false;
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    video.srcObject = null;
    controls();
}

async function activar() {
    if (!base || activant || stream || retornant) return;
    const token = ++generacio;
    activant = true;
    controls();
    missatge('Sol·licitant accés a la càmera...');
    try {
        const nova = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: {ideal: 'environment'}, width: {ideal:1280}, height: {ideal:720} }
        });
        if (token !== generacio) { nova.getTracks().forEach(t=>t.stop()); return; }
        stream = nova;
        video.srcObject = stream;
        await video.play();
        if (token !== generacio) return;
        activant = false;
        controls();
        missatge('Enfoca el QR del material.');
        while (token === generacio && stream) {
            if (video.readyState >= 2 && video.videoWidth) {
                const codi = await QRLocal.read(video);
                if (token !== generacio) return;
                if (codi) {
                    const desti = interpretarQR(codi, base);
                    if (desti) {
                        retornant = true;
                        aturar();
                        missatge('QR detectat. Obrint la fitxa del material...');
                        location.replace(desti);
                        return;
                    }
                    missatge('Aquest QR no correspon a la implementació autoritzada. Enfoca un QR de l’inventari.');
                }
            }
            await new Promise(resolve => setTimeout(resolve, 250));
        }
    } catch (error) {
        if (token === generacio) {
            aturar();
            missatge('No s’ha pogut activar o llegir la càmera: ' + error.message + '. Torna a prémer Activar càmera.');
        }
    }
}

el('start').addEventListener('click', activar);
el('stop').addEventListener('click', () => { aturar(); missatge('Càmera aturada.'); });
document.addEventListener('visibilitychange', () => {
    if (document.hidden && (stream || activant)) { aturar(); missatge('Càmera aturada. Prem Activar càmera per continuar.'); }
});
window.addEventListener('pagehide', aturar);

(async function iniciar() {
    if (!base || self !== top) { missatge('Obre l’escàner des de l’Inventari TIC en una pestanya independent.'); return; }
    el('return').href = base.href;
    el('return').hidden = false;
    await QRLocal.ready;
    controls();
    if (QRLocal.engine() === 'No disponible') { missatge('Motor QR no disponible. Comprova jsQR.js.'); return; }
    if (!navigator.mediaDevices?.getUserMedia) { missatge('API de càmera no disponible.'); return; }
    // Si el navegador no permet l'activació automàtica, el botó queda disponible.
    activar();
})();

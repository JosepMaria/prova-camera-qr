/* Control de càmera: cap enviament de dades, ni obertura automàtica d'enllaços. */
'use strict';
const el = id => document.getElementById(id);
const video = el('video');
let stream = null, generation = 0, scanning = false, pending = false, photoURL = null;
const status = text => { el('status').textContent = text; };
function controls() {
  el('start').disabled = !!stream || pending;
  el('stop').disabled = !stream && !pending;
  el('scan').disabled = !stream || scanning || QRLocal.engine() === 'No disponible';
  el('photo').disabled = !stream;
}
function stop() {
  generation++; scanning = false; pending = false;
  if (stream) stream.getTracks().forEach(track=>track.stop());
  stream = null; video.srcObject = null; controls();
  status('Càmera desactivada.');
}
async function start() {
  const token = ++generation;
  pending = true; controls(); status('Sol·licitant permís de càmera...');
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('API de càmera no disponible. Cal HTTPS.');
    const opened = await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
    if (token !== generation) { opened.getTracks().forEach(t=>t.stop()); return; }
    stream = opened; video.srcObject = stream;
    await video.play();
    if (token !== generation) return;
    pending = false; controls(); status('Càmera activa. Pots escanejar un QR o capturar una fotografia.');
  } catch(e) { if (token === generation) {stop(); status(e.name+': '+e.message);} }
  diagnose();
}
async function scan() {
  if (!stream || scanning) return;
  scanning = true; controls(); const token = generation;
  el('result').textContent = 'Buscant QR...'; status('Enfoca un QR. No cal prémer el disparador.');
  while (scanning && token === generation) {
    try {
      if (video.readyState >= 2 && video.videoWidth) {
        const code = await QRLocal.read(video);
        if (token !== generation || !scanning) return;
        if (code) { el('result').textContent = code; stop(); status('QR detectat automàticament. Càmera aturada.'); return; }
      }
    } catch(e) { if(token===generation){scanning=false; controls(); status('Error QR: '+e.message);} return; }
    await new Promise(resolve=>setTimeout(resolve,250));
  }
}
function clearPhoto() {
  if (photoURL) URL.revokeObjectURL(photoURL);
  photoURL = null; el('preview').removeAttribute('src'); el('preview').hidden = true; el('clear').disabled = true;
}
function showPhoto(blob) {
  clearPhoto(); photoURL = URL.createObjectURL(blob); el('preview').src = photoURL; el('preview').hidden = false; el('clear').disabled = false;
}
function takePhoto() {
  if (!stream || !video.videoWidth) {status('El vídeo encara no està preparat.'); return;}
  scanning = false; controls(); const token = generation;
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth; canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video,0,0);
  canvas.toBlob(blob=>{if(token!==generation)return;if(!blob){status('No s’ha pogut generar la fotografia.');return;}showPhoto(blob);stop();status('Fotografia capturada localment: '+Math.round(blob.size/1024)+' KiB.');},'image/jpeg',0.85);
}
// Marca el retorn del selector natiu sense conservar fotografies ni codis.
const marker = 'prova-camera-nativa-pendent';
function mark() {try{sessionStorage.setItem(marker,'1');}catch{} el('nativeStatus').textContent='Selector obert.';}
function selected(event) {
  try{sessionStorage.removeItem(marker);}catch{}
  const file = event.target.files[0];
  if(!file){el('nativeStatus').textContent='No s’ha seleccionat cap fitxer.';return;}
  if(!file.type.startsWith('image/') || file.size>20*1024*1024){el('nativeStatus').textContent='Imatge no vàlida o superior a 20 MiB.';event.target.value='';return;}
  showPhoto(file); el('nativeStatus').textContent='Fotografia rebuda: '+Math.round(file.size/1024)+' KiB.'; event.target.value='';
}
try{if(sessionStorage.getItem(marker)){el('nativeStatus').textContent='Nova càrrega detectada abans de rebre el fitxer (o selector cancel·lat anteriorment).';sessionStorage.removeItem(marker);}}catch{}
async function diagnose() {
  let permission='No consultable',policy='No consultable';
  try{permission=(await navigator.permissions.query({name:'camera'})).state;}catch{}
  try{const p=document.permissionsPolicy||document.featurePolicy;if(p?.allowsFeature)policy=p.allowsFeature('camera')?'Permesa':'Bloquejada';}catch{}
  await QRLocal.ready;
  el('diagnostic').textContent=[`HTTPS/context segur: ${isSecureContext?'Sí':'No'}`,`Dins iframe: ${self!==top?'Sí':'No'}`,`API càmera: ${navigator.mediaDevices?.getUserMedia?'Disponible':'No disponible'}`,`Política de càmera: ${policy}`,`Permís navegador: ${permission}`,`Motor QR: ${QRLocal.engine()}`,QRLocal.detail()].filter(Boolean).join('\n'); controls();
}
el('start').addEventListener('click',start);el('stop').addEventListener('click',stop);el('scan').addEventListener('click',scan);el('photo').addEventListener('click',takePhoto);el('clear').addEventListener('click',clearPhoto);el('refresh').addEventListener('click',diagnose);
for(const id of ['native','gallery']){el(id).addEventListener('click',()=>{if(stream||pending)stop();mark();});el(id).addEventListener('change',selected);el(id).addEventListener('cancel',()=>{try{sessionStorage.removeItem(marker);}catch{}el('nativeStatus').textContent='Selector cancel·lat.';});}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(stream||pending))stop();});window.addEventListener('pagehide',()=>{stop();clearPhoto();});
diagnose();

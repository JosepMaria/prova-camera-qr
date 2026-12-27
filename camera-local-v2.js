/* Càmera local, sense servidor ni comunicació entre finestres. */
'use strict';
const el=id=>document.getElementById(id);
let stream=null, url=null, fase=0;
function estat(t){el('estat').textContent=t;}
function aturar(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;el('video').srcObject=null;el('video').hidden=true;el('capturar').disabled=true;}
function netejar(){if(url)URL.revokeObjectURL(url);url=null;el('foto').removeAttribute('src');el('foto').hidden=true;el('desar').removeAttribute('href');el('desar').hidden=true;el('repetir').disabled=true;}
function reiniciar(){fase++;aturar();netejar();el('activar').disabled=false;el('aturar').disabled=true;estat('Càmera aturada. Pots tornar a l’aplicació.');}
async function activar(){
    const actual=++fase; aturar();netejar();el('activar').disabled=true;el('aturar').disabled=false;estat('Demanant permís de càmera…');
    try{
        if(!navigator.mediaDevices?.getUserMedia)throw Error('Càmera no disponible.');
        const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1600},height:{ideal:1200}},audio:false});
        if(actual!==fase){s.getTracks().forEach(t=>t.stop());return;}
        stream=s;const v=el('video');v.srcObject=s;v.hidden=false;await v.play();
        if(actual!==fase)return;
        if(!v.videoWidth||!v.videoHeight)throw Error('No hi ha imatge de la càmera.');
        el('capturar').disabled=false;estat('Enfoca el material i prem Capturar.');
    }catch(_){if(actual!==fase)return;aturar();el('activar').disabled=false;el('aturar').disabled=true;estat('No s’ha pogut obrir la càmera. Revisa el permís o utilitza la càmera habitual del dispositiu.');}
}
function capturar(){
    if(!stream)return;const actual=++fase,v=el('video'),w=v.videoWidth,h=v.videoHeight;
    if(!w||!h){estat('Espera que hi hagi imatge.');return;}
    el('capturar').disabled=true;const c=document.createElement('canvas'),esc=Math.min(1,1600/Math.max(w,h));
    c.width=Math.max(1,Math.round(w*esc));c.height=Math.max(1,Math.round(h*esc));
    try{c.getContext('2d').drawImage(v,0,0,c.width,c.height);}catch(_){reiniciar();estat('No s’ha pogut capturar. Torna-ho a provar.');return;}
    aturar();estat('Preparant la fotografia…');
    c.toBlob(b=>{
        if(actual!==fase)return;
        if(!b||b.type!=='image/jpeg'||b.size>10*1024*1024){reiniciar();estat('No s’ha pogut preparar un JPEG vàlid.');return;}
        netejar();url=URL.createObjectURL(b);el('foto').src=url;el('foto').hidden=false;
        const a=el('desar');a.href=url;a.download='captura-incidencia-'+new Date().toISOString().replace(/[:.]/g,'-')+'.jpg';a.hidden=false;
        el('repetir').disabled=false;el('aturar').disabled=false;estat('Fotografia preparada. Desa el JPEG al dispositiu.');
    },'image/jpeg',.84);
}
el('activar').addEventListener('click',activar);el('capturar').addEventListener('click',capturar);el('repetir').addEventListener('click',activar);el('aturar').addEventListener('click',reiniciar);
el('desar').addEventListener('click',()=>estat('Baixada sol·licitada. Comprova que el JPEG s’ha desat i torna a l’inventari.'));
window.addEventListener('pagehide',reiniciar);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(stream||(el('activar').disabled&&!url))){fase++;aturar();el('activar').disabled=false;el('aturar').disabled=true;estat('Càmera aturada en canviar de pestanya.');}});

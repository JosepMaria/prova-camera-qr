/* Captura local; canal privat entre finestres, sense peticions de xarxa. */
'use strict';
const el = id => document.getElementById(id);
const params = new URLSearchParams(location.hash.slice(1));
const origen = params.get('origen') || '';
const token = params.get('token') || '';
const pare = window.opener;
const valid = /^https:\/\/(?:[a-z0-9-]+-script\.googleusercontent\.com|script\.googleusercontent\.com|script\.google\.com)$/.test(origen) && /^[a-f0-9]{48}$/.test(token) && pare;
let autoritzat = false, stream = null, blob = null, url = null, enviant = false, acabat = false;
let generacio = 0;
function estat(text) { el('estat').textContent = text; }
function missatge(tipus, extra = {}) { if (valid) pare.postMessage({protocol:'inventari-foto-v1',token,tipus,...extra}, origen); }
function aturar() { generacio++; if(stream) stream.getTracks().forEach(t=>t.stop()); stream=null; el('video').srcObject=null; el('video').hidden=true; }
function netejar() { blob=null; if(url) URL.revokeObjectURL(url); url=null; el('foto').removeAttribute('src'); el('foto').hidden=true; }
function controls() { el('activar').disabled=!autoritzat||!!stream||enviant||acabat; el('capturar').disabled=!stream||enviant||acabat; el('repetir').disabled=!blob||enviant||acabat; el('enviar').disabled=!blob||enviant||acabat; }
let espera;
window.addEventListener('message', e=>{
    if(!valid||e.origin!==origen||e.source!==pare||!e.data||e.data.token!==token||e.data.protocol!=='inventari-foto-v1') return;
    if(e.data.tipus==='autoritzat'&&!acabat){autoritzat=true;clearTimeout(espera);estat('Prem Activar càmera.');controls();}
    if(e.data.tipus==='error'&&enviant){enviant=false;controls();estat('El formulari ha rebutjat la fotografia. Revisa el missatge a l’inventari.');}
    if(e.data.tipus==='rebuda'&&!acabat){acabat=true;aturar();netejar();controls();estat('Imatge rebuda pel formulari. Torna a la pestanya de l’inventari.');window.close();}
});
el('activar').onclick=async()=>{
    if(!autoritzat||stream||enviant||acabat)return;
    const actual=++generacio; el('activar').disabled=true;
    try {const nou=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1600},height:{ideal:1200}}});
        if(actual!==generacio||acabat){nou.getTracks().forEach(t=>t.stop());return;}
        netejar();stream=nou;el('video').srcObject=stream;el('video').hidden=false;await el('video').play();estat('Enfoca el material i prem Capturar fotografia.');
    }catch(e){aturar();estat('No es pot activar la càmera: '+e.message);}finally{controls();}
};
el('capturar').onclick=()=>{
    const v=el('video');if(!stream||!v.videoWidth||!v.videoHeight||enviant||acabat)return;
    const c=document.createElement('canvas'),escala=Math.min(1,1600/Math.max(v.videoWidth,v.videoHeight));
    c.width=Math.round(v.videoWidth*escala);c.height=Math.round(v.videoHeight*escala);
    c.getContext('2d').drawImage(v,0,0,c.width,c.height);aturar();const actual=generacio;controls();el('activar').disabled=true;
    c.toBlob(b=>{c.width=c.height=0;if(actual!==generacio||acabat)return;
        if(!b||b.type!=='image/jpeg'||b.size>10*1024*1024){estat('No s’ha pogut preparar la imatge. Torna a activar la càmera.');controls();return;}
        netejar();blob=b;url=URL.createObjectURL(b);el('foto').src=url;el('foto').hidden=false;estat('Revisa la fotografia i confirma-la.');controls();},'image/jpeg',0.85);
};
el('repetir').onclick=()=>{netejar();controls();el('activar').click();};
// Enviem només text Base64, sense transferir Blob ni utilitzar la xarxa.
let intent = 0;
el('enviar').onclick=()=>{
    if(!blob||enviant||acabat)return;
    enviant=true; controls(); estat('Preparant la fotografia per al retorn…');
    const actual=++intent, lector=new FileReader();
    function error(text){if(actual!==intent||acabat)return; enviant=false; controls(); estat(text);}
    lector.onerror=()=>error('No s’ha pogut llegir la fotografia. Torna-ho a provar.');
    lector.onload=()=>{
        if(actual!==intent||acabat)return;
        const prefix='data:image/jpeg;base64,', resultat=String(lector.result||'');
        if(!resultat.startsWith(prefix)){error('Format de fotografia incorrecte.');return;}
        try {missatge('foto',{base64:resultat.slice(prefix.length)});estat('Fotografia enviada. Torna al formulari si no canvia de pestanya.');}
        catch(e){error('Error enviant la fotografia: '+e.message);return;}
        setTimeout(()=>{if(enviant)error('No s’ha confirmat el retorn. Comprova el formulari abans de reintentar.');},25000);
    };
    lector.readAsDataURL(blob);
};
el('cancel').onclick=()=>{acabat=true;aturar();netejar();controls();missatge('cancel');window.close();estat('Captura cancel·lada. Tanca aquesta pestanya.');};
window.addEventListener('pagehide',()=>{aturar();netejar();});
if(valid){missatge('preparat');espera=setTimeout(()=>{if(!autoritzat)estat('No s’ha establert el canal amb l’inventari. Tanca aquesta pestanya i torna-ho a provar.');},10000);}else{estat('Obre aquesta pàgina des del botó Fer fotografia de l’Inventari TIC.');}
controls();

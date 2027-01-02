/* Claude Mini Monitor Mobile V3: independent, mobile-first bookmarklet build.
   Deliberately no global MutationObserver and no per-second transcript scan. */
(() => {
"use strict";
const C=window.CMU_MOBILE_V3_CORE;
if(!C){alert("Monitor V3: core.js belum dimuat.");return;}
if(location.hostname!=="claude.ai"){alert("Buka claude.ai terlebih dahulu.");return;}
const ID="cmu-mobile-v3-panel", FAB="cmu-mobile-v3-fab", STYLE="cmu-mobile-v3-style";
const PREFIX="cmu_mobile_v3_org_", SETTINGS_KEY="cmu_mobile_v3_settings";
const nativeFetch=window.fetch.bind(window), ORIGIN=location.origin, VERSION="3.3.0-mobile";
const POLL=60000, DAY=C.DAY_MS, MAXLOG=60, MAXHISTORY=180;
if(window.__CMU_MOBILE_V3_APP&&document.getElementById(ID)){window.__CMU_MOBILE_V3_APP.open();return;}
document.getElementById(ID)?.remove();document.getElementById(FAB)?.remove();document.getElementById(STYLE)?.remove();

const jsonRead=(key,fallback)=>{try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback;}catch{return fallback;}};
const jsonWrite=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const hash=s=>{let h=2166136261;for(let i=0;i<String(s).length;i++){h^=String(s).charCodeAt(i);h=Math.imul(h,16777619);}return(h>>>0).toString(16);};
const percent=v=>Number.isFinite(v)?Math.round(v)+"%":"—";
const fmtDate=v=>Number.isFinite(v)?new Date(v).toLocaleString():"Belum tersedia";
const countdown=ms=>{if(!Number.isFinite(ms)||ms<=0)return"Menunggu data setelah reset";const n=Math.ceil(ms/60000),d=Math.floor(n/1440),h=Math.floor(n%1440/60),m=n%60;return d?d+"h "+h+"j lagi":h?h+"j "+m+"m lagi":m+"m lagi";};
const defaults=()=>({thresholds:C.thresholdDefaults(),notifications:false,autoPromptEnabled:false,autoPromptText:"",autoStopEnabled:false});
let settings=Object.assign(defaults(),jsonRead(SETTINGS_KEY,{}));
if(!Array.isArray(settings.thresholds))settings.thresholds=C.thresholdDefaults();
let orgId=null, currentRoute=location.pathname, conversationId=readConversationId(), view="summary";
let state={snapshot:null,history:[],estimates:[],estimateAnchors:{fiveHour:null,weekly:null},fired:[],evidence:{T0:null,T1:null,T2:null,T3:null},log:[],draftChars:0};
let restStatus="Sedang memeriksa kuota…", usageBusy=false, destroyed=false, pollTimer=null, routeTimer=null, clockTimer=null, captureTimer=null, streamCaptureTimer=null, generationActive=false;
let hidden=false, compact=jsonRead("cmu_mobile_v3_compact",false)===true, minimized=jsonRead("cmu_mobile_v3_minimized",false)===true;
let maxed=false, normalRect=null, drag=null, busyChats=new Set();
const baseline=new Set();

const style=document.createElement("style");
style.id=STYLE;
style.textContent=
"#"+ID+"{position:fixed;z-index:2147483645;right:8px;bottom:76px;width:min(420px,calc(100vw - 16px));max-width:calc(100vw - 16px);height:auto;max-height:76vh;min-height:0;overflow:hidden;resize:both;background:#101827;color:#f5f7fb;border:1px solid #52647d;border-radius:16px;box-shadow:0 12px 36px #0009;font:13px/1.45 system-ui,-apple-system,Roboto,Arial,sans-serif;box-sizing:border-box;overscroll-behavior:contain;display:flex;flex-direction:column}"+
"#"+ID+" *{box-sizing:border-box}"+
"#"+ID+" button,#"+ID+" input,#"+ID+" textarea{font:inherit}"+
"#"+ID+" button{border:1px solid #475569;background:#263449;color:#f8fafc;border-radius:8px;padding:7px 9px;min-height:34px;cursor:pointer;touch-action:manipulation}"+
"#"+ID+" .m3-head{position:relative;flex:0 0 auto;z-index:3;background:#1d293b;padding:10px 11px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;touch-action:none;user-select:none}"+
"#"+ID+" .m3-title{font-weight:800;font-size:13px;flex:1 1 100%;letter-spacing:.1px;cursor:grab}"+
"#"+ID+" .m3-title:active{cursor:grabbing}"+
"#"+ID+" .m3-drag-hint{font-size:10px;font-weight:500;color:#aebbd0}"+
"#"+ID+" .m3-controls{display:flex;gap:5px;flex:1 1 100%;justify-content:flex-end;flex-wrap:wrap}"+
"#"+ID+" .m3-controls button{min-width:34px;min-height:32px;padding:4px 8px;font-size:14px}"+
"#"+ID+" .m3-body{padding:10px;display:grid;gap:10px;overflow:auto;min-height:0;overscroll-behavior:contain;flex:1 1 auto}"+
"#"+ID+" .m3-tabs{display:flex;gap:5px;overflow-x:auto;padding-bottom:2px}"+
"#"+ID+" .m3-tabs button{white-space:nowrap;min-height:32px;padding:5px 9px;font-size:12px}"+
"#"+ID+" .m3-tabs button[aria-selected=true]{background:#3c5678;border-color:#9abbe6}"+
"#"+ID+" .m3-status{display:flex;align-items:flex-start;gap:7px;flex-wrap:wrap;font-size:11px;color:#d5e2f3;overflow-wrap:anywhere;background:#142b27;border:1px solid #285c4b;border-radius:9px;padding:8px 9px}"+
"#"+ID+" .m3-live{font-size:10px;font-weight:850;letter-spacing:.45px;color:#8ce0b6;white-space:nowrap}"+
"#"+ID+" .m3-status-detail{min-width:0;flex:1 1 150px;color:#d5e2f3}"+
"#"+ID+" .m3-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}"+
"#"+ID+" .m3-card{min-width:0;background:#1b293b;border:1px solid #394b63;border-radius:12px;padding:11px}"+
"#"+ID+" .m3-label{font-size:11px;color:#bac7da}"+
"#"+ID+" .m3-number{font-size:25px;font-weight:800;line-height:1.2;margin:4px 0;letter-spacing:-.5px;font-variant-numeric:tabular-nums}"+
"#"+ID+" .m3-sub{font-size:10px;color:#aebbd0;overflow-wrap:anywhere;margin-top:4px}"+
"#"+ID+" .m3-track{height:8px;background:#364357;border-radius:8px;overflow:hidden;margin-top:7px}"+
"#"+ID+" .m3-fill{height:100%;width:0;background:#65c69a;border-radius:8px;transition:width .18s ease}"+
"#"+ID+" .m3-fill.warn{background:#e5b85f}#"+ID+" .m3-fill.danger{background:#f07878}"+
"#"+ID+" .m3-empty{padding:12px;text-align:center;border:1px dashed #526078;border-radius:10px;color:#c0ccde;font-size:11px}"+
"#"+ID+" .m3-row{display:flex;justify-content:space-between;align-items:flex-start;gap:9px;padding:7px 0;border-bottom:1px solid #334155}"+
"#"+ID+" .m3-row:last-child{border-bottom:0}"+
"#"+ID+" .m3-setting{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0}"+
"#"+ID+" input[type=number]{width:68px;background:#0d1523;color:#fff;border:1px solid #526078;border-radius:7px;padding:6px}"+
"#"+ID+" textarea{width:100%;min-height:70px;background:#0d1523;color:#fff;border:1px solid #526078;border-radius:8px;padding:8px;resize:vertical}"+
"#"+ID+" input[type=checkbox]{width:18px;height:18px;accent-color:#91b4e4}"+
"#"+ID+" .m3-log{max-height:180px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#0b1220;border-radius:8px;padding:8px;font:10px/1.45 ui-monospace,monospace}"+
"#"+ID+" .m3-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:8px}"+
"#"+ID+" .m3-note{padding:8px;border-radius:8px;background:#263449;color:#c8d5e8;font-size:10px}"+
"#"+ID+"[data-minimized=true]{width:min(292px,calc(100vw - 16px))!important;max-width:calc(100vw - 16px)!important;height:auto!important;max-height:none!important;min-height:0!important;resize:none!important;border-radius:9px}"+
"#"+ID+"[data-minimized=true] .m3-body{display:grid;padding:3px 5px;gap:0;max-height:none;overflow:hidden;flex:0 0 auto}"+
"#"+ID+"[data-minimized=true] .m3-status,#"+ID+"[data-minimized=true] .m3-tabs{display:none}"+
"#"+ID+"[data-minimized=true] .m3-head{padding:4px 7px;gap:4px;flex-wrap:nowrap}"+
"#"+ID+"[data-minimized=true] .m3-title{font-size:10px;flex:1 1 auto;white-space:nowrap}"+
"#"+ID+"[data-minimized=true] .m3-controls{flex:0 0 auto;gap:3px}"+
"#"+ID+"[data-minimized=true] .m3-controls button:not([data-action=minimize]):not([data-action=close]){display:none}"+
"#"+ID+"[data-minimized=true] .m3-controls button{min-height:24px;padding:1px 6px;font-size:11px}"+
"#"+ID+"[data-minimized=true] .m3-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}"+
"#"+ID+"[data-minimized=true] .m3-mini-card{padding:4px 5px;border-radius:6px}"+
"#"+ID+"[data-minimized=true] .m3-mini-card .m3-label{font-size:8px;white-space:nowrap}"+
"#"+ID+"[data-minimized=true] .m3-mini-card .m3-number{font-size:12px;margin:1px 0}"+
"#"+ID+"[data-minimized=true] .m3-mini-card .m3-track{height:2px;margin-top:2px}"+
"#"+ID+"[data-minimized=true] .m3-mini-card .m3-fill{transition:none}"+
"#"+ID+"[data-compact=true] .m3-tabs,#"+ID+"[data-compact=true] .m3-estimates,#"+ID+"[data-compact=true] .m3-details{display:none}"+
"#"+ID+"[data-maximized=true]{left:3vw!important;top:4vh!important;right:auto!important;bottom:auto!important;width:94vw!important;height:90vh!important;max-height:90vh!important;resize:none}"+
"#"+ID+" .m3-mini-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}#"+ID+" .m3-mini-card{padding:8px;border-radius:9px}#"+ID+" .m3-mini-card .m3-number{font-size:19px;margin:2px 0}#"+ID+" .m3-mini-card .m3-track{height:5px;margin-top:5px}"+
"@media(max-width:420px){#"+ID+" .m3-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#"+ID+" .m3-number{font-size:20px}#"+ID+" .m3-head{padding:9px 10px}#"+ID+" .m3-body{padding:9px;gap:8px}#"+ID+" .m3-controls{justify-content:space-between}#"+ID+" .m3-controls button{flex:1 1 0;min-width:0}}"+
"#"+FAB+"{position:fixed;z-index:2147483646;right:12px;bottom:88px;background:#203047;color:#fff;border:1px solid #8aa7cc;border-radius:999px;padding:10px 13px;font:12px system-ui;box-shadow:0 5px 18px #0008}";
document.head.appendChild(style);
const panel=document.createElement("section");
panel.id=ID;
panel.dataset.minimized=String(minimized);
panel.dataset.compact=String(compact);
panel.innerHTML=
'<div class="m3-head"><div class="m3-title">Claude Mini Monitor · Mobile V3</div>'+
'<div class="m3-controls"><button data-action="smaller" title="Perkecil">−</button><button data-action="larger" title="Perbesar">+</button><button data-action="compact" title="Ringkas">↔</button><button data-action="maximize" title="Maksimalkan">□</button><button data-action="minimize" title="Minimalkan">⌄</button><button data-action="close" title="Sembunyikan">×</button></div></div>'+
'<div class="m3-body"><div class="m3-status"><strong class="m3-live">● DASHBOARD AKTIF</strong><span class="m3-status-detail" data-slot="status">Menunggu stream Claude untuk data kuota resmi.</span></div>'+
'<nav class="m3-tabs"><button data-view="summary" aria-selected="true">Utama</button><button data-view="chart" aria-selected="false">Grafik</button><button data-view="history" aria-selected="false">Riwayat</button><button data-view="settings" aria-selected="false">Pengaturan</button><button data-view="evidence" aria-selected="false">Bukti</button></nav>'+
'<main data-slot="view"></main></div>';
document.body.appendChild(panel);
const fab=document.createElement("button");
fab.id=FAB;fab.textContent="Buka Claude Monitor";fab.hidden=true;
document.body.appendChild(fab);

function readConversationId(){const m=location.pathname.match(/\/chat\/([A-Za-z0-9_-]{8,80})/);return m?m[1]:"new";}
function keyForOrg(id){return PREFIX+id;}
function safeCookie(name){try{const m=document.cookie.match(new RegExp("(?:^|;\\s*)"+name+"=([^;]+)"));return m?decodeURIComponent(m[1]):null;}catch{return null;}}
function log(label,detail){state.log.unshift({at:Date.now(),label:String(label||""),detail:String(detail||"")});state.log=state.log.slice(0,MAXLOG);if(view==="evidence")renderEvidence();}
function evidence(k,detail){if(!(k in state.evidence))return;state.evidence[k]={at:Date.now(),detail:String(detail||"")};log(k,detail);persist();}
function persist(){if(!orgId)return;jsonWrite(keyForOrg(orgId),{snapshot:state.snapshot,history:state.history.slice(-MAXHISTORY),estimates:state.estimates.slice(-1200),estimateAnchors:state.estimateAnchors,fired:state.fired.slice(-100),evidence:state.evidence,log:state.log.slice(0,MAXLOG)});}
function makeEstimateAnchor(windowData,at,events){
 if(!windowData||!Number.isFinite(windowData.percent))return null;
 const eventChars={};
 for(const item of events||[])if(item&&typeof item.key==="string")eventChars[item.key]=Math.max(0,Number(item.chars)||0);
 return {basePercent:Math.max(0,Math.min(100,Number(windowData.percent))),at:Number.isFinite(at)?at:Date.now(),resetAt:Number.isFinite(windowData.resetAt)?windowData.resetAt:null,eventChars};
}
function ensureEstimateAnchors(){
 if(!state.estimateAnchors||typeof state.estimateAnchors!=="object")state.estimateAnchors={fiveHour:null,weekly:null};
 for(const key of ["fiveHour","weekly"]){
  if(!state.estimateAnchors[key]&&state.snapshot&&state.snapshot[key]){
   state.estimateAnchors[key]=makeEstimateAnchor(state.snapshot[key],state.snapshot.receivedAt,state.estimates);
  }
 }
}
function clearExpiredEstimateAnchors(previous,cleaned){
 for(const key of ["fiveHour","weekly"]){
  if(previous&&previous[key]&&(!cleaned||!cleaned[key]))state.estimateAnchors[key]=null;
 }
}
function loadOrg(id){if(!C.safeOrgId(id)||id===orgId)return;orgId=id;const s=jsonRead(keyForOrg(id),null);state={snapshot:C.cleanExpired(s&&s.snapshot,Date.now()),history:Array.isArray(s&&s.history)?s.history.slice(-MAXHISTORY):[],estimates:Array.isArray(s&&s.estimates)?s.estimates.slice(-1200):[],estimateAnchors:s&&s.estimateAnchors||{fiveHour:null,weekly:null},fired:Array.isArray(s&&s.fired)?s.fired:[],evidence:s&&s.evidence||{T0:null,T1:null,T2:null,T3:null},log:Array.isArray(s&&s.log)?s.log.slice(0,MAXLOG):[],draftChars:0};ensureEstimateAnchors();log("Organisasi terdeteksi","snapshot lokal dimuat");render();}
function status(s){const n=panel&&panel.querySelector('[data-slot="status"]');if(n)n.textContent=String(s||"Menunggu stream Claude untuk data kuota resmi.");}
function openPanel(){panel.style.display="";fab.hidden=true;hidden=false;render();}
function closePanel(){panel.style.display="none";fab.hidden=false;hidden=true;}
function toast(s){status(s);log("Info",s);}
function barClass(n){return n>=90?"danger":n>=50?"warn":"";}
function card(title,name,data){
 if(!data)return '<section class="m3-card m3-mini-card"><div class="m3-label">'+title+'</div><div class="m3-number">—</div><div class="m3-track"><div class="m3-fill" style="width:0%"></div></div></section>';
 const n=Math.max(0,Math.min(100,data.percent));
 return '<section class="m3-card m3-mini-card"><div class="m3-label">'+title+'</div><div class="m3-number">'+percent(n)+'</div><div class="m3-track"><div class="m3-fill '+barClass(n)+'" style="width:'+n+'%"></div></div></section>';
}
const ESTIMATE_DISPLAY_CAP=10000;
function estimateCard(title,stats){
 const raw=stats&&Number.isFinite(stats.estimatedTokens)?stats.estimatedTokens:0;
 const messages=stats&&Number.isFinite(stats.messages)?stats.messages:0;
 const pct=raw?Math.min(100,Math.round(raw/ESTIMATE_DISPLAY_CAP*100)):0;
 return '<section class="m3-card m3-mini-card"><div class="m3-label">'+title+'</div><div class="m3-number">'+pct+'%</div><div class="m3-track"><div class="m3-fill warn" style="width:'+pct+'%"></div></div><div class="m3-sub">≈ '+raw.toLocaleString("id-ID")+' token · '+messages.toLocaleString("id-ID")+' pesan · skala estimasi 10.000 token, bukan kuota resmi</div></section>';
}
function renderSummary(){
 const target=panel.querySelector('[data-slot="view"]');if(!target)return;
 const priorSnapshot=state.snapshot,snapshot=C.cleanExpired(state.snapshot,Date.now());if(snapshot!==state.snapshot){clearExpiredEstimateAnchors(priorSnapshot,snapshot);state.snapshot=snapshot;persist();}
 ensureEstimateAnchors();
 const now=Date.now(),a5=state.estimateAnchors.fiveHour,a7=state.estimateAnchors.weekly;
 const e5=C.estimateWindow(state.estimates,C.FIVE_HOURS_MS,now,a5),e7=C.estimateWindow(state.estimates,7*DAY,now,a7);
 target.innerHTML='<div class="m3-grid m3-mini-grid">'+card("Kuota resmi · 5 jam","fiveHour",snapshot&&snapshot.fiveHour)+card("Kuota resmi · 7 hari","weekly",snapshot&&snapshot.weekly)+estimateCard("Estimasi teks · 5 jam",e5)+estimateCard("Estimasi teks · 7 hari",e7)+'</div>';
}
function renderHistory(){
 const target=panel.querySelector('[data-slot="view"]');if(!target)return;
 const rows=state.history.slice(-35).reverse();
 const html=rows.map(x=>'<div class="m3-row"><span>'+esc(x.source)+'<div class="m3-sub">'+esc(fmtDate(x.at))+'</div></span><strong>5j '+percent(x.fiveHour)+' · 7h '+percent(x.weekly)+'</strong></div>').join("");
 const e=C.estimateWindow(state.estimates,7*DAY,Date.now());
 target.innerHTML='<section class="m3-card"><strong>Riwayat kuota server</strong><div class="m3-sub">Snapshot resmi yang pernah diterima</div>'+(html||'<div class="m3-empty">Belum ada snapshot.</div>')+'</section>'+
 '<section class="m3-card"><strong>Estimasi 7 hari</strong><div class="m3-sub">'+e.estimatedTokens.toLocaleString("id-ID")+' token kira-kira · '+e.messages+' pesan</div><div class="m3-actions"><button data-action="export">Ekspor JSON</button><button data-action="clear-history">Hapus riwayat</button></div></section>';
}
function renderChart(){
 const target=panel.querySelector('[data-slot="view"]');if(!target)return;
 const priorSnapshot=state.snapshot,snapshot=C.cleanExpired(state.snapshot,Date.now());if(snapshot!==state.snapshot){clearExpiredEstimateAnchors(priorSnapshot,snapshot);state.snapshot=snapshot;persist();}
 ensureEstimateAnchors();
 const now=Date.now(),a5=state.estimateAnchors.fiveHour,a7=state.estimateAnchors.weekly;
 const e5=C.estimateWindow(state.estimates,C.FIVE_HOURS_MS,now,a5);
 const e7=C.estimateWindow(state.estimates,7*DAY,now,a7);
 target.innerHTML='<div class="m3-grid">'+
  card("Kuota resmi · 5 jam","fiveHour",snapshot&&snapshot.fiveHour)+
  card("Kuota resmi · 7 hari","weekly",snapshot&&snapshot.weekly)+
  estimateCard("Estimasi teks · 5 jam",e5)+
  estimateCard("Estimasi teks · 7 hari",e7)+
 '</div>'+
 '<div class="m3-note">Angka persentase hanya berasal dari kuota resmi Claude. Estimasi token teks dihitung terpisah dari karakter pesan yang terlihat (perkiraan karakter/4), bukan tokenisasi atau penggunaan resmi. Output render video dan aktivitas tool dapat memakai token yang tidak terlihat di halaman, jadi estimasi ini tidak dapat memastikan biaya atau sisa kuotanya.</div>';
}
function renderSettings(){
 const target=panel.querySelector('[data-slot="view"]');if(!target)return;
 const fields=settings.thresholds.map(x=>'<div class="m3-setting"><label>'+esc(x.label)+' (%)</label><input type="number" min="1" max="100" data-threshold="'+esc(x.id)+'" value="'+Number(x.percent||50)+'"></div>').join("");
 target.innerHTML='<section class="m3-card"><strong>Ambang notifikasi (kuota resmi)</strong>'+fields+
 '<div class="m3-setting"><label>Notifikasi browser</label><input id="m3-notify" type="checkbox" '+(settings.notifications?"checked":"")+'></div><button data-action="save-settings">Simpan pengaturan</button></section>'+
 '<section class="m3-card"><strong>Auto Prompt saat Danger</strong><div class="m3-setting"><label>Aktifkan prompt sekali</label><input id="m3-autoprompt" type="checkbox" '+(settings.autoPromptEnabled?"checked":"")+'></div>'+
 '<textarea id="m3-prompt" maxlength="4000" placeholder="Tulis prompt yang boleh dikirim satu kali">'+esc(settings.autoPromptText)+'</textarea><div class="m3-sub">Tidak mengganti draft composer yang sudah terisi.</div></section>'+
 '<section class="m3-card"><strong>Auto Stop</strong><div class="m3-setting"><label>Blokir prompt monitor saat Danger</label><input id="m3-autostop" type="checkbox" '+(settings.autoStopEnabled?"checked":"")+'></div>'+
 '<div class="m3-sub">Menghentikan antrean prompt milik monitor, bukan jawaban Claude yang sedang berjalan.</div></section>'+
 '<div class="m3-note">Auto Prompt dan Auto Stop nonaktif secara default.</div>';
}
function renderEvidence(){
 const target=panel.querySelector('[data-slot="view"]');if(!target)return;
 const items=["T0","T1","T2","T3"].map(k=>'<div class="m3-row"><strong>'+k+'</strong><span>'+(state.evidence[k]?esc(fmtDate(state.evidence[k].at)+" · "+state.evidence[k].detail):"Belum ada")+'</span></div>').join("");
 const logs=state.log.map(x=>'['+new Date(x.at).toLocaleTimeString()+'] '+x.label+(x.detail?" · "+x.detail:"")).join("\n");
 target.innerHTML='<section class="m3-card"><strong>Bukti siklus</strong>'+items+'</section>'+
 '<section class="m3-card"><strong>Diagnostik</strong><div class="m3-sub">REST: '+esc(restStatus)+'</div><div class="m3-sub">Schema timeline terakhir diteliti: '+C.SCHEMA_VERIFIED_DATE+'. API internal Claude dapat berubah.</div></section>'+
 '<section class="m3-card"><strong>Log teknis</strong><div class="m3-log">'+esc(logs||"Belum ada log.")+'</div><div class="m3-actions"><button data-action="copy-log">Salin log</button><button data-action="clear-log">Hapus log</button></div></section>';
}
function render(){
 if(minimized)renderSummary();else if(view==="summary")renderSummary();else if(view==="chart")renderChart();else if(view==="history")renderHistory();else if(view==="settings")renderSettings();else renderEvidence();
 panel.dataset.minimized=String(minimized);panel.dataset.compact=String(compact);
}
function changeView(next){view=next;panel.querySelectorAll("[data-view]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.view===view)));render();}
function saveSettings(){jsonWrite(SETTINGS_KEY,settings);}
function historyAdd(s){
 const row={at:s.receivedAt||Date.now(),source:s.source||"unknown",fiveHour:s.fiveHour?s.fiveHour.percent:null,weekly:s.weekly?s.weekly.percent:null};
 const last=state.history[state.history.length-1];
 if(!last||last.at!==row.at||last.fiveHour!==row.fiveHour||last.weekly!==row.weekly||last.source!==row.source){state.history.push(row);state.history=state.history.slice(-MAXHISTORY);}
}
function maybeNotify(s){
 const r=C.thresholdAlerts(s,settings.thresholds,state.fired,Date.now());state.fired=r.fired;
 for(const a of r.alerts){
  const label=a.metric==="fiveHour"?"5 jam":"7 hari",msg=a.label+": kuota "+label+" sudah "+Math.round(a.percent)+"%.";
  toast(msg);
  if(settings.notifications&&window.Notification&&Notification.permission==="granted"){try{new Notification("Claude Mini Monitor",{body:msg});}catch{}}
  if(a.threshold==="danger"||a.threshold==="critical"){
   if(settings.autoStopEnabled){settings.autoPromptEnabled=false;saveSettings();toast("Auto Stop: prompt otomatis diblokir.");}
   else if(settings.autoPromptEnabled)sendAutoPrompt();
  }
 }
}
function applySnapshot(s){
 if(!s||s.official!==true)return;
 const previous=state.snapshot,now=Date.now();
 const merged=C.mergeSnapshots(previous,s,now);if(!merged)return;
 ensureEstimateAnchors();
 for(const key of ["fiveHour","weekly"]){
  const latest=merged[key],prior=previous&&previous[key],fresh=s[key];
  if(!latest||!fresh)continue;
  const anchor=state.estimateAnchors[key];
  const resetChanged=!!(anchor&&Number.isFinite(latest.resetAt)&&Number.isFinite(anchor.resetAt)&&latest.resetAt!==anchor.resetAt);
  // Keep the estimate baseline stable while Claude's percentage changes.
  // Re-anchoring on every reply would erase the text counted for that reply.
  // Only a genuinely new reset window starts a new estimate baseline.
  if(!anchor||resetChanged){
   state.estimateAnchors[key]=makeEstimateAnchor(latest,Number.isFinite(s.receivedAt)?s.receivedAt:now,state.estimates);
  }
 }
 state.snapshot=merged;historyAdd(merged);state.evidence.T2={at:now,detail:s.source+" · kuota resmi"};
 log("T2",s.source+" · metadata resmi");restStatus="Data resmi diterima dari "+s.source;
 maybeNotify(merged);persist();status(restStatus);render();
}
function cookieOrg(){return C.safeOrgId(safeCookie("lastActiveOrg"));}
async function discoverOrg(){
 const cookie=cookieOrg();if(cookie)loadOrg(cookie);if(orgId)return orgId;
 try{
  const r=await nativeFetch("/api/organizations",{credentials:"include",headers:{"accept":"application/json"}});
  if(!r.ok)throw new Error("HTTP "+r.status);
  const data=await r.json(),list=Array.isArray(data)?data:(Array.isArray(data.organizations)?data.organizations:[]);
  const found=list.find(x=>C.safeOrgId(x&&x.uuid));if(found)loadOrg(found.uuid);
 }catch(e){restStatus="Organisasi belum terbaca: "+e.message;log("Org read gagal",e.message);}
 return orgId;
}
async function refreshUsage(){
 if(usageBusy||destroyed)return;usageBusy=true;
 try{
  const id=orgId||await discoverOrg();if(!id){restStatus="ID organisasi belum ditemukan.";status(restStatus);return;}
  const r=await nativeFetch("/api/organizations/"+encodeURIComponent(id)+"/usage",{method:"GET",credentials:"include",headers:{"accept":"application/json"}});
  if(!r.ok)throw new Error("HTTP "+r.status);
  const raw=await r.json(),normalized=C.normalizeUsageRest(raw,Date.now());
  if(normalized){applySnapshot(normalized);}
  else{restStatus="Menunggu stream Claude untuk data kuota resmi.";
   log("REST kosong","null/kosong bukan 0%");if(!state.snapshot)status(restStatus);else render();}
 }catch(e){restStatus="Gagal membaca usage: "+e.message;log("REST gagal",e.message);status(restStatus);}
 finally{usageBusy=false;}
}
function onMessageLimit(raw,source){
 const s=C.normalizeMessageLimit(raw,Date.now(),source);
 if(!s){log("Metadata tidak valid","5h/7d window tidak tersedia atau format berubah.");return;}
 applySnapshot(s);
}
function decode64(text){
 try{if(text.length>6*1024*1024)return null;const b=atob(text.replace(/-/g,"+").replace(/_/g,"/"));const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}catch{return null;}
}
async function gunzip(bytes){
 if(typeof DecompressionStream!=="function")throw new Error("DecompressionStream tidak tersedia");
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
 const chunks=[];let total=0;
 for(;;){const r=await reader.read();if(r.done)break;total+=r.value.byteLength;if(total>4*1024*1024){await reader.cancel().catch(()=>{});throw new Error("frame gzip lebih dari 4 MB");}chunks.push(r.value);}
 const out=new Uint8Array(total);let offset=0;for(const c of chunks){out.set(c,offset);offset+=c.byteLength;}return out;
}
function timelinePayload(bytes){
 let item;try{item=C.parseTimelineEvent(bytes,Date.now());}catch(e){log("Protobuf ditolak",e.message);return;}
 if(item.snapshot){
  const s=item.snapshot;
  const win={};
  if(s.fiveHour)win["5h"]={utilization:s.fiveHour.percent/100,resets_at:Number.isFinite(s.fiveHour.resetAt)?s.fiveHour.resetAt/1000:undefined,status:s.fiveHour.status};
  if(s.weekly)win["7d"]={utilization:s.weekly.percent/100,resets_at:Number.isFinite(s.weekly.resetAt)?s.weekly.resetAt/1000:undefined,status:s.weekly.status};
  onMessageLimit({windows:win},"streamtimeline");
 }
 if(item.conversationId||typeof item.status==="number"){
  const id=item.conversationId||"",n=item.status;
  if([2,3,6].includes(n)){busyChats.add(id);generationActive=true;}
  else if([1,4,5].includes(n)&&(busyChats.has(id)||busyChats.has(""))){busyChats.delete(id);busyChats.delete("");generationActive=false;finishReply("timeline-status-"+n);}
 }
}
function startSse(response){
 generationActive=true;captureMessages(false);
 let clone;try{clone=response.clone();}catch{generationActive=false;log("Clone SSE gagal","response tidak dapat disalin");return;}
 const reader=clone.body&&clone.body.getReader?clone.body.getReader():null;if(!reader){generationActive=false;return;}
 (async()=>{
  const decoder=new TextDecoder();let carry="",first=false;
  try{
   for(;;){const r=await reader.read();if(r.done)break;if(!first){first=true;evidence("T1","completion SSE menerima chunk");}
    carry+=decoder.decode(r.value,{stream:true});const lines=carry.split(/\r\n|\n|\r/);carry=lines.pop()||"";
    for(const line of lines){if(!line.startsWith("data:"))continue;const raw=line.slice(5).trim();if(!raw.includes("message_limit"))continue;
      try{const d=JSON.parse(raw);if(d&&d.message_limit&&d.message_limit.windows)onMessageLimit(d.message_limit,"message_limit-sse");}catch{}
    }
   }
   carry+=decoder.decode();if(carry.startsWith("data:")&&carry.includes("message_limit")){try{const d=JSON.parse(carry.slice(5).trim());if(d.message_limit)onMessageLimit(d.message_limit,"message_limit-sse");}catch{}}
   generationActive=false;finishReply("classic-completion-eof");
  }catch(e){generationActive=false;log("SSE reader error",e.message);}
 })();
}
async function startTimeline(response,contentType){
 let clone;try{clone=response.clone();}catch{log("Clone timeline gagal","clone tidak tersedia");return;}
 const reader=clone.body&&clone.body.getReader?clone.body.getReader():null;if(!reader)return;
 let first=false;
 const processFrame=async frame=>{if(frame.flags&2)return;let payload=frame.payload;if(frame.flags&1)payload=await gunzip(payload);timelinePayload(payload);};
 let frameQueue=Promise.resolve(),queuedFrames=0;const parser=C.createTimelineFrameParser(frame=>{if(queuedFrames>=64){log("Frame dilewati","antrean decode penuh; membatasi penggunaan memori");return;}queuedFrames++;frameQueue=frameQueue.then(()=>processFrame(frame)).catch(e=>log("Frame decode gagal",e.message)).finally(()=>{queuedFrames--;});},{maxFrameBytes:4*1024*1024});
 try{
  if(contentType.includes("text/event-stream")){
   const decoder=new TextDecoder();let carry="";
   for(;;){const r=await reader.read();if(r.done)break;if(!first){first=true;evidence("T1","StreamTimeline base64 SSE menerima chunk");}
    carry+=decoder.decode(r.value,{stream:true});const lines=carry.split(/\r\n|\n|\r/);carry=lines.pop()||"";
    for(const line of lines){if(!line.startsWith("data:"))continue;const v=line.slice(5).trim();if(!v||v==="[DONE]")continue;const bytes=decode64(v);if(bytes)parser.push(bytes);}
   }
   const tail=decoder.decode();if(tail.startsWith("data:")){const b=decode64(tail.slice(5).trim());if(b)parser.push(b);}
  }else{
   for(;;){const r=await reader.read();if(r.done)break;if(!first){first=true;evidence("T1","StreamTimeline Connect menerima chunk");}parser.push(r.value);}
  }
  const tail=parser.finish();await frameQueue;if(tail.leftover)log("Timeline frame tidak lengkap",tail.leftover+" byte");
  log("Transport timeline berakhir","tidak dianggap sebagai akhir balasan");
 }catch(e){log("Timeline reader error",e.message);}
}
async function refusal(response){
 try{const body=await response.clone().json(),inner=body&&body.error&&body.error.message,parsed=typeof inner==="string"?JSON.parse(inner):inner;if(parsed&&parsed.windows)onMessageLimit(parsed,"limit-refusal");}catch{}
}
function infoFor(input,init){
 try{const raw=typeof input==="string"?input:input&&input.url?input.url:String(input),u=new URL(raw,location.href);
  if(u.origin!==ORIGIN)return null;return{path:u.pathname,method:String(init&&init.method||(input&&input.method)||"GET").toUpperCase()};
 }catch{return null;}
}
function installBridge(){
 if(window.__CMU_MOBILE_V3_HOOKED)return;window.__CMU_MOBILE_V3_HOOKED=true;
 // Claude may route completion through XMLHttpRequest on some clients/builds.
 const XHR=window.XMLHttpRequest;
 if(XHR&&XHR.prototype&&!XHR.prototype.__cmuMobileV3Hooked){
  const originalOpen=XHR.prototype.open,originalSend=XHR.prototype.send;
  XHR.prototype.open=function(method,url){try{this.__cmuV3Info=infoFor(String(url),{method:String(method||"GET")});}catch{}return originalOpen.apply(this,arguments);};
  XHR.prototype.send=function(){
   const xhr=this,info=xhr.__cmuV3Info;
   if(info){
    const org=info.path.match(/^\/api\/organizations\/([A-Za-z0-9_-]{1,64})\//);if(org)loadOrg(org[1]);
    const completion=info.method==="POST"&&/\/api\/organizations\/[^/]+\/chat_conversations\/[^/]+\/(?:retry_)?completion$/.test(info.path);
    const timeline=/\/claudeai-rpc\/[\w.]*ConversationService\/StreamTimeline$/.test(info.path);
    if(completion)evidence("T0","XHR completion terdeteksi");
    if(timeline)evidence("T0","XHR StreamTimeline terdeteksi");
    xhr.addEventListener("load",()=>{
     try{
      if(completion){
       let body="";try{body=typeof xhr.responseText==="string"?xhr.responseText:"";}catch{}
       if(body){
        let found=false;
        for(const line of body.split(/\r?\n/)){
         if(!line.startsWith("data:"))continue;
         const raw=line.slice(5).trim();if(!raw||raw==="[DONE]")continue;
         try{const data=JSON.parse(raw);if(data&&data.message_limit){onMessageLimit(data.message_limit,"message_limit-xhr");found=true;}}catch{}
        }
        if(!found&&xhr.status>=400){try{const data=JSON.parse(body),inner=data&&data.error&&data.error.message,parsed=typeof inner==="string"?JSON.parse(inner):inner;if(parsed&&parsed.windows)onMessageLimit(parsed,"limit-refusal-xhr");}catch{}}
       }
       finishReply("xhr-completion-load");
      }else if(timeline){
       const type=String(xhr.getResponseHeader("content-type")||"").toLowerCase();
       const parser=C.createTimelineFrameParser(frame=>{
        if(frame.flags&2)return;
        const payload=frame.payload;
        if(frame.flags&1)gunzip(payload).then(timelinePayload).catch(e=>log("XHR timeline gzip gagal",e.message));
        else timelinePayload(payload);
       },{maxFrameBytes:4*1024*1024});
       if(xhr.responseType==="arraybuffer"&&xhr.response)parser.push(new Uint8Array(xhr.response));
       else if(xhr.responseType==="blob"&&xhr.response)xhr.response.arrayBuffer().then(buf=>{parser.push(new Uint8Array(buf));parser.finish();}).catch(e=>log("XHR timeline blob gagal",e.message));
       else{
        let body="";try{body=xhr.responseText||"";}catch{}
        if(type.includes("text/event-stream")){
         for(const line of body.split(/\r?\n/)){if(line.startsWith("data:")){const bytes=decode64(line.slice(5).trim());if(bytes)parser.push(bytes);}}
        }else if(body){parser.push(new TextEncoder().encode(body));}
       }
       parser.finish();
      }
     }catch(error){log("XHR bridge gagal",error.message);}
    },{once:true});
   }
   return originalSend.apply(this,arguments);
  };
  XHR.prototype.__cmuMobileV3Hooked=true;
 }
 window.fetch=function(input,init){
  const info=infoFor(input,init);let route=null;
  if(info){
   const org=info.path.match(/^\/api\/organizations\/([A-Za-z0-9_-]{1,64})\//);if(org)loadOrg(org[1]);
   if(info.method==="POST"&&/\/api\/organizations\/[^/]+\/chat_conversations\/[^/]+\/(?:retry_)?completion$/.test(info.path)){route="completion";evidence("T0","request completion terdeteksi");}
   else if(info.method==="POST"&&/\/claudeai-rpc\/[\w.]*ConversationService\/PerformAction$/.test(info.path)){route="action";evidence("T0","PerformAction terdeteksi");}
   else if(/\/claudeai-rpc\/[\w.]*ConversationService\/StreamTimeline$/.test(info.path))route="timeline";
  }
  const result=nativeFetch.apply(this,arguments);if(!route)return result;
  return result.then(response=>{
   try{const type=(response.headers.get("content-type")||"").toLowerCase();
    if(route==="completion"){if(type.includes("text/event-stream"))startSse(response);else if(!response.ok)refusal(response);else log("Completion tidak dikenali",type||"content-type kosong");}
    else if(route==="timeline"){if(type.includes("application/connect+proto")||type.includes("application/proto")||type.includes("text/event-stream"))startTimeline(response,type);else log("Timeline tidak dikenali",type||"content-type kosong");}
   }catch(e){log("Bridge gagal",e.message);}return response;
  });
 };
}
function composer(){
 const selectors=['[data-testid="chat-input"] [contenteditable="true"]','div[contenteditable="true"].ProseMirror','div[contenteditable="true"][role="textbox"]','textarea'];
 for(const s of selectors){const n=document.querySelector(s);if(n&&n.offsetParent!==null&&!panel.contains(n))return n;}
 return null;
}
function autoPrompt(){
 const text=String(settings.autoPromptText||"").trim();if(!settings.autoPromptEnabled||!text)return;
 settings.autoPromptEnabled=false;saveSettings();
 const editor=composer();if(!editor){toast("Auto Prompt dilewati: composer tidak ditemukan.");return;}
 const current=("value" in editor?editor.value:editor.innerText||editor.textContent||"").trim();
 if(current){toast("Auto Prompt dilewati agar draft tidak tertimpa.");return;}
 editor.focus();
 if("value" in editor){const setter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(editor),"value")?.set;if(setter)setter.call(editor,text);else editor.value=text;editor.dispatchEvent(new Event("input",{bubbles:true}));}
 else{try{document.execCommand("insertText",false,text);}catch{}editor.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:"insertText",data:text}));}
 const selectors=['button[data-testid="send-button"]','button[aria-label="Send message"]','button[aria-label="Kirim pesan"]','button[type="submit"]'];let send=null;
 for(const s of selectors){const n=document.querySelector(s);if(n&&!n.disabled){send=n;break;}}
 if(send){send.click();toast("Auto Prompt dikirim satu kali.");}else toast("Prompt dimasukkan, tetapi tombol Kirim tidak ditemukan; tidak diklik.");
}
function roots(){
 const selectors=['[data-testid="user-message"]','[data-testid="assistant-message"]','[data-testid="human-message"]','[data-testid="ai-message"]','[data-testid="message-human"]','[data-testid="message-assistant"]','[data-message-author-role="user"]','[data-message-author-role="assistant"]','[data-testid*="user-message" i]','[data-testid*="assistant-message" i]','.font-claude-response','.\\!font-user-message','.font-user-message','[data-cds="UserMessage"]'];
 const set=new Set();for(const s of selectors){try{document.querySelectorAll(s).forEach(n=>{if(!panel.contains(n))set.add(n);});}catch{}}
 const list=Array.from(set).slice(-250);return list.filter(n=>!list.some(other=>other!==n&&other.contains(n)));
}
function role(node){
 const explicit=node.getAttribute("data-message-author-role");
 if(explicit==="assistant"||explicit==="user")return explicit;
 const testid=String(node.getAttribute("data-testid")||"").toLowerCase();
 if(/assistant|^ai-message|message-assistant/.test(testid)||node.matches(".font-claude-response,.font-claude-message"))return "assistant";
 if(/user|human|message-human/.test(testid)||node.matches(".font-user-message,.\\!font-user-message,[data-cds='UserMessage']"))return "user";
 const parent=node.closest('[data-message-author-role],[data-testid*="assistant-message" i],[data-testid*="user-message" i],.font-claude-response,.font-claude-message');
 if(parent){const p=parent.getAttribute("data-message-author-role")||parent.getAttribute("data-testid")||"";return /assistant|ai/i.test(p)||parent.matches(".font-claude-response,.font-claude-message")?"assistant":"user";}
 return "user";
}
function textOf(node){const n=node.querySelector('.standard-markdown,.progressive-markdown,.markdown,.prose')||node;return String(n.innerText||n.textContent||"").replace(/\s+/g," ").trim();}
function messageKey(node,r,i,text){
 const id=node.getAttribute("data-message-id")||node.getAttribute("data-id")||node.id;if(id)return conversationId+"|"+r+"|id:"+id;
 const row=node.closest('[data-testid="transcript-row"][data-index]');if(row)return conversationId+"|"+r+"|row:"+row.dataset.index;
 return conversationId+"|"+r+"|idx:"+i;
}
function captureMessages(seed){
 const list=roots(),now=Date.now();let changed=false;
 for(let i=0;i<list.length;i++){const n=list[i],r=role(n),txt=textOf(n);if(!txt)continue;const key=messageKey(n,r,i,txt);
  if(seed){baseline.add(key);continue;}
  const existing=state.estimates.find(item=>item.key===key);
  if(baseline.has(key)&&!existing)continue;
  if(existing&&existing.chars===txt.length)continue;
  state.estimates=C.updateEstimateEvent(state.estimates,{key:key,role:r,chars:txt.length,at:now},1200);baseline.add(key);changed=true;
 }
 if(changed){persist();if(minimized||view==="summary")renderSummary();else if(view==="chart")renderChart();}
}
function finishReply(source){
 generationActive=false;evidence("T3",source);if(captureTimer)clearTimeout(captureTimer);
 captureTimer=setTimeout(()=>{captureTimer=null;captureMessages(false);refreshUsage();},900);
}
function routeCheck(){
 if(destroyed||document.hidden)return;if(location.pathname!==currentRoute){currentRoute=location.pathname;conversationId=readConversationId();baseline.clear();setTimeout(()=>captureMessages(true),700);log("Chat berubah","pesan lama dijadikan baseline; penggunaan lama tidak dihitung ulang");refreshUsage();}
}
function inputHandler(event){
 const n=event.target;if(!n||panel.contains(n)||!(n.isContentEditable||n.closest?.('[contenteditable="true"]')))return;
 const e=composer(),v=e?("value" in e?e.value:e.innerText||e.textContent||""):"";state.draftChars=String(v).length;
 const node=panel.querySelector(".m3-estimates .m3-sub:last-child");if(node)node.textContent="Draft: "+state.draftChars+" karakter · belum dihitung.";
}
function tick(){
 if(panel.style.display==="none")return;
 for(const k of ["fiveHour","weekly"]){const n=panel.querySelector('[data-reset="'+k+'"]'),d=state.snapshot&&state.snapshot[k];if(n&&d)n.textContent=Number.isFinite(d.resetAt)?countdown(d.resetAt-Date.now()):"Reset belum diberikan server";}
 const priorSnapshot=state.snapshot,clean=C.cleanExpired(state.snapshot,Date.now());if(clean!==state.snapshot){clearExpiredEstimateAnchors(priorSnapshot,clean);state.snapshot=clean;persist();if(view==="summary")renderSummary();}
}

panel.addEventListener("click",event=>{
 const tab=event.target.closest("[data-view]");if(tab){view=tab.dataset.view;panel.querySelectorAll("[data-view]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.view===view)));render();return;}
 const button=event.target.closest("[data-action]");if(!button)return;const a=button.dataset.action;
 if(a==="close")closePanel();
 else if(a==="minimize"){if(!minimized){const r=panel.getBoundingClientRect();normalRect={left:r.left,top:r.top,width:r.width,height:r.height};minimized=true;panel.style.width=Math.min(292,innerWidth-16)+"px";panel.style.height="auto";}else{minimized=false;if(normalRect){panel.style.width=Math.min(innerWidth-16,Math.max(280,normalRect.width))+"px";panel.style.height=normalRect.height>0?normalRect.height+"px":"auto";}}panel.dataset.minimized=String(minimized);jsonWrite("cmu_mobile_v3_minimized",minimized);render();}
 else if(a==="compact"){compact=!compact;panel.dataset.compact=String(compact);jsonWrite("cmu_mobile_v3_compact",compact);}
 else if(a==="maximize"){maxed=!maxed;if(maxed){const r=panel.getBoundingClientRect();normalRect={left:r.left,top:r.top,width:r.width,height:r.height};panel.dataset.maximized="true";}else{panel.dataset.maximized="false";if(normalRect){panel.style.left=normalRect.left+"px";panel.style.top=normalRect.top+"px";panel.style.right="auto";panel.style.bottom="auto";panel.style.width=normalRect.width+"px";panel.style.height=normalRect.height+"px";}}}
 else if(a==="smaller"){const w=Math.max(220,panel.getBoundingClientRect().width-30);panel.style.width=w+"px";jsonWrite("cmu_mobile_v3_position",{left:panel.getBoundingClientRect().left,top:panel.getBoundingClientRect().top,width:w,height:panel.getBoundingClientRect().height});}
 else if(a==="larger"){const w=Math.min(innerWidth-16,panel.getBoundingClientRect().width+30);panel.style.width=w+"px";jsonWrite("cmu_mobile_v3_position",{left:panel.getBoundingClientRect().left,top:panel.getBoundingClientRect().top,width:w,height:panel.getBoundingClientRect().height});}
 else if(a==="refresh")refreshUsage();
 else if(a==="open-usage")window.open("https://claude.ai/settings/usage","_blank","noopener");
 else if(a==="save-settings"){
  const next=settings.thresholds.map(x=>{const n=Number(panel.querySelector('[data-threshold="'+x.id+'"]')?.value);return Object.assign({},x,{percent:n});});
  if(next.some(x=>!Number.isFinite(x.percent)||x.percent<1||x.percent>100)||!(next[0].percent<next[1].percent&&next[1].percent<next[2].percent)){toast("Ambang harus berurutan 1–100: Medium < Danger < Critical.");return;}
  settings.thresholds=next;settings.notifications=!!panel.querySelector("#m3-notify")?.checked;settings.autoPromptEnabled=!!panel.querySelector("#m3-autoprompt")?.checked;settings.autoPromptText=panel.querySelector("#m3-prompt")?.value||"";settings.autoStopEnabled=!!panel.querySelector("#m3-autostop")?.checked;
  if(settings.autoPromptEnabled&&!settings.autoPromptText.trim()){settings.autoPromptEnabled=false;toast("Isi prompt sebelum mengaktifkan Auto Prompt.");}
  saveSettings();if(settings.notifications&&window.Notification?.permission==="default")Notification.requestPermission().catch(()=>{});toast("Pengaturan disimpan.");renderSettings();
 }else if(a==="copy-log"){
  const data=JSON.stringify({version:VERSION,orgId:orgId,evidence:state.evidence,log:state.log},null,2);
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(data).then(()=>toast("Log disalin.")).catch(()=>toast("Clipboard gagal."));
  else toast("Clipboard tidak tersedia.");
 }else if(a==="clear-log"){state.log=[];state.evidence={T0:null,T1:null,T2:null,T3:null};persist();renderEvidence();}
 else if(a==="export"){const blob=new Blob([JSON.stringify({version:VERSION,exportedAt:new Date().toISOString(),snapshot:state.snapshot,history:state.history,estimates:state.estimates},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="claude-mini-monitor-v3.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1200);}
 else if(a==="clear-history"){if(confirm("Hapus riwayat dan estimasi lokal? Snapshot kuota saat ini tetap disimpan.")){state.history=[];state.estimates=[];persist();renderHistory();}}
});
const head=panel.querySelector(".m3-head");
head.addEventListener("pointerdown",e=>{
 if(e.target.closest("button")||maxed||(e.pointerType==="mouse"&&e.button!==0))return;
 e.preventDefault();
 const r=panel.getBoundingClientRect();
 drag={pointerId:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
 try{head.setPointerCapture(e.pointerId);}catch{}
});
const moveDrag=e=>{
 if(!drag||(e.pointerId!==undefined&&drag.pointerId!==e.pointerId))return;
 if(e.cancelable)e.preventDefault();
 const x=Math.max(0,Math.min(innerWidth-panel.offsetWidth,e.clientX-drag.x));
 const y=Math.max(0,Math.min(innerHeight-panel.offsetHeight,e.clientY-drag.y));
 panel.style.left=x+"px";panel.style.top=y+"px";panel.style.right="auto";panel.style.bottom="auto";
};
const stopDrag=e=>{
 if(!drag||(e&&e.pointerId!==undefined&&drag.pointerId!==e.pointerId))return;
 drag=null;
 const r=panel.getBoundingClientRect();
 jsonWrite("cmu_mobile_v3_position",{left:r.left,top:r.top,width:r.width,height:r.height});
};
document.addEventListener("pointermove",moveDrag,{passive:false});
document.addEventListener("pointerup",stopDrag);
document.addEventListener("pointercancel",stopDrag);
document.addEventListener("input",inputHandler,true);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshUsage();});
window.addEventListener("pagehide",persist);
let resizeSaveTimer=null;if(typeof ResizeObserver==="function"){const panelResizeObserver=new ResizeObserver(()=>{if(maxed||panel.style.display==="none")return;clearTimeout(resizeSaveTimer);resizeSaveTimer=setTimeout(()=>{const rect=panel.getBoundingClientRect();jsonWrite("cmu_mobile_v3_position",{left:rect.left,top:rect.top,width:rect.width,height:rect.height});},600);});panelResizeObserver.observe(panel);}
const savedPos=jsonRead("cmu_mobile_v3_position",null);if(savedPos&&Number.isFinite(savedPos.left)&&Number.isFinite(savedPos.top)){panel.style.left=Math.max(0,Math.min(innerWidth-180,savedPos.left))+"px";panel.style.top=Math.max(0,Math.min(innerHeight-60,savedPos.top))+"px";panel.style.right="auto";panel.style.bottom="auto";if(Number.isFinite(savedPos.width))panel.style.width=Math.max(280,Math.min(innerWidth-12,savedPos.width))+"px";if(Number.isFinite(savedPos.height))panel.style.height=Math.max(150,Math.min(innerHeight*.82,savedPos.height))+"px";}
installBridge();setTimeout(()=>captureMessages(true),1400);
const cOrg=cookieOrg();if(cOrg)loadOrg(cOrg);
discoverOrg().then(()=>refreshUsage());
routeTimer=setInterval(routeCheck,3000);
// Capture visible transcript independently of transport detection: Claude may stream through a transport that does not expose generationActive.
streamCaptureTimer=setInterval(()=>{if(!document.hidden)captureMessages(false);},1200);
pollTimer=setInterval(()=>{if(!document.hidden)refreshUsage();},POLL);
clockTimer=setInterval(tick,30000);
fab.addEventListener("click",openPanel);
window.__CMU_MOBILE_V3_APP={version:VERSION,panel:panel,open:openPanel,close:closePanel,destroy:function(){destroyed=true;clearInterval(routeTimer);clearInterval(streamCaptureTimer);clearInterval(pollTimer);clearInterval(clockTimer);clearTimeout(captureTimer);document.removeEventListener("input",inputHandler,true);panel.remove();fab.remove();style.remove();delete window.__CMU_MOBILE_V3_APP;}};
status(state.snapshot?"Data kuota resmi terakhir tetap tersimpan.":"Menunggu stream Claude untuk data kuota resmi.");render();log("V3 aktif","tanpa MutationObserver global dan scan berkala seluruh halaman");
})();

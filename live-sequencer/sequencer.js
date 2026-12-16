'use strict';
const $=id=>document.getElementById(id);
const labels={done:'Terminé',running:'En cours',not_started:'À faire',paused:'En pause',blocked:'Bloqué',unknown:'Non renseigné'};
let data,busy=false,timer,expanded=false;
const opened=new Set();
function el(tag,str='',cls=''){
  const e=document.createElement(tag);e.className=cls;e.textContent=str;return e;
}
for(const [key,name] of Object.entries(labels)) $('filter').add(new Option(name,key));
function row(n){
  const r=el('span','','row'),s=el('span','','state '+n.status);
  s.append(el('span','','dot'),labels[n.status]);r.append(el('span',n.title),s);return r;
}
function steps(nodes){
  const ul=el('ul');
  for(const n of nodes){
    const li=el('li');li.append(row(n));
    if(n.children.length)li.append(steps(n.children));
    ul.append(li);
  }
  return ul;
}
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function render(){
  if(!data)return;
  const q=clean($('q').value.trim()),state=$('filter').value;
  const match=n=>clean(n.title).includes(q)||n.children.some(match);
  const items=data.projects.filter(n=>(!state||state===n.status)&&match(n));
  $('list').replaceChildren();
  $('total').textContent=items.length+' / '+data.projects.length+' projets affichés';
  for(const n of items){
    const d=el('details','','panel'),s=el('summary');s.append(row(n));d.append(s);
    d.open=opened.has(n.id)||Boolean(q);
    d.ontoggle=()=>{if(d.isConnected&&!q){if(d.open)opened.add(n.id);else opened.delete(n.id)}};
    if(n.children.length)d.append(steps(n.children));
    else d.append(el('p','Détail des étapes non disponible.','muted'));
    $('list').append(d);
  }
}
function valid(n){
  return n&&/^N\d+$/.test(n.id)&&typeof n.title==='string'&&Object.hasOwn(labels,n.status)&&Array.isArray(n.children)&&n.children.every(valid);
}
async function refresh(){
  if(busy)return;
  busy=true;
  try{
    const r=await fetch('./data.json',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw Error();
    const next=await r.json();
    if(next.schema!==1||!Array.isArray(next.projects)||!next.projects.length||!next.projects.every(valid)||!/^\d{4}-\d\d-\d\d$/.test(next.date)||(data&&next.date<data.date))throw Error();
    if(JSON.stringify(data)!==JSON.stringify(next)){
      data=next;
      $('date').textContent='Relevé du '+data.date.split('-').reverse().join('/');
      $('stats').replaceChildren();
      for(const [name,states] of [['Projets',Object.keys(labels)],['En cours',['running']],['Terminés',['done']],['En pause ou bloqués',['paused','blocked']]]){
        const c=el('div','','card');c.append(el('strong',String(data.projects.filter(n=>states.includes(n.status)).length)),name);$('stats').append(c);
      }
      render();
    }
    $('refreshState').textContent='Dernière lecture à '+new Date().toLocaleTimeString('fr-FR');
  }catch{
    $('refreshState').textContent=data?'Hors connexion ou relevé invalide. Dernière vue conservée.':'Relevé indisponible. Réessayez.';
  }finally{busy=false}
}
$('filter').onchange=render;$('q').oninput=render;
$('expand').onclick=()=>{
  if(!data)return;
  expanded=!expanded;opened.clear();
  if(expanded)data.projects.forEach(n=>opened.add(n.id));
  else $('q').value='';
  $('expand').textContent=expanded?'Tout replier':'Tout déplier';render();
};
$('theme').onclick=()=>{
  const light=document.documentElement.dataset.theme!=='light';
  document.documentElement.dataset.theme=light?'light':'dark';
  $('theme').textContent=light?'Thème sombre':'Thème clair';
};
$('refresh').onclick=refresh;
$('interval').onchange=()=>{clearInterval(timer);const ms=Number($('interval').value)*1000;if(ms)timer=setInterval(refresh,ms)};
$('interval').onchange();refresh();

/* RBMO WorkBox v2.7 | Koha UNIMARC | OPACUserJS */
(() => {
  'use strict';
  function installStyles() {
    if (document.getElementById('rbmo-workbox-styles')) return;
    const style = document.createElement('style');
    style.id = 'rbmo-workbox-styles';
    style.textContent = `
#rbmo-workbox{--wb-accent:#245a78;--wb-line:#e1e6ea;margin:20px 0;padding:16px;border:1px solid var(--wb-line);border-radius:10px;background:#fff;color:#263746;font-family:inherit}
#rbmo-workbox .rbmo-wb-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px}
#rbmo-workbox h2{font-size:1.15rem;margin:0;font-weight:650;color:inherit}
#rbmo-workbox .rbmo-wb-count{font-size:.78rem;color:#596b78;white-space:nowrap}
#rbmo-workbox .rbmo-wb-summary{font-size:.85rem;color:#526373;line-height:1.5;margin:0 0 12px}
#rbmo-workbox{scroll-margin-top:90px}
#rbmo-workbox-notice{margin:6px 0 10px;padding:12px 14px;border:1px solid #dce5eb;border-left:3px solid #245a78;border-radius:6px;background:#f6f9fb;color:#263746;font-size:.85rem;line-height:1.45;clear:both}
#rbmo-workbox-notice-slot{list-style:none!important;padding:0!important;margin:0!important;background:none!important;border:0!important;box-shadow:none!important;text-align:left!important}
#rbmo-workbox-notice-slot #rbmo-workbox-notice a{display:inline-block!important;width:auto!important;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important;font-size:inherit!important}
#rbmo-workbox-notice strong{display:block;margin-bottom:5px;font-weight:650}
#rbmo-workbox-notice[data-available=yes] strong{color:#24613f}
#rbmo-workbox-notice p{margin:0 0 7px}
#rbmo-workbox-notice a{display:inline-block;color:#245a78;font-weight:600;text-decoration:underline;text-underline-offset:2px}
#rbmo-workbox-notice a:focus-visible{outline:2px solid #245a78;outline-offset:3px}
#rbmo-workbox .rbmo-wb-filters{display:flex;justify-content:flex-end;margin:0 0 8px;font-size:.8rem}
#rbmo-workbox .rbmo-wb-filters label{display:flex;align-items:center;gap:7px;margin:0;cursor:pointer;font-weight:400}
#rbmo-workbox .rbmo-wb-filters input{margin:0;accent-color:var(--wb-accent)}
#rbmo-workbox .rbmo-wb-grid{display:grid;gap:6px}
#rbmo-workbox .rbmo-wb-entry{border:1px solid var(--wb-line);border-radius:7px;overflow:hidden}
#rbmo-workbox button.rbmo-wb-card{display:grid;grid-template-columns:42px minmax(0,1fr) minmax(100px,auto) 16px;align-items:center;gap:12px;width:100%;padding:8px 12px;min-height:74px;background:#fff;border:0;text-align:left;color:inherit;font-family:inherit;cursor:pointer}
#rbmo-workbox button.rbmo-wb-card:hover,#rbmo-workbox button.rbmo-wb-card[aria-expanded=true]{background:#f5f8fa}
#rbmo-workbox button.rbmo-wb-card:focus-visible{outline:2px solid var(--wb-accent);outline-offset:-3px}
#rbmo-workbox .rbmo-wb-book{width:42px;height:58px;display:grid;place-items:center;position:relative;background:#edf1f4;color:var(--wb-accent);border-radius:3px;overflow:hidden;font-size:23px}
#rbmo-workbox .rbmo-wb-book img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:white}
#rbmo-workbox .rbmo-wb-cell{min-width:0;font-size:.85rem;line-height:1.35;overflow-wrap:anywhere}
#rbmo-workbox .rbmo-wb-cell strong{display:block;font-size:.91rem;font-weight:650}
#rbmo-workbox .rbmo-wb-meta{display:block;font-size:.77rem;color:#647481;margin-top:3px}
#rbmo-workbox .rbmo-wb-label{display:block;font-size:.7rem;color:#647481;margin-bottom:2px}
#rbmo-workbox .rbmo-wb-secondary{text-align:right}
#rbmo-workbox .rbmo-wb-availability{font-weight:650;font-size:.85rem;color:#647481}
#rbmo-workbox .rbmo-wb-availability[data-state=yes]{color:#23734b}
#rbmo-workbox .rbmo-wb-availability[data-state=no]{color:#805244}
#rbmo-workbox .rbmo-wb-link{color:#657582;font-size:20px;text-align:center}
#rbmo-workbox .rbmo-wb-panel{padding:12px;border-top:1px solid var(--wb-line);background:#fafbfc;font-size:.82rem}
#rbmo-workbox .rbmo-wb-tablewrap{overflow-x:auto}
#rbmo-workbox .rbmo-wb-holdings{width:100%;font-size:.78rem;margin-bottom:10px}
#rbmo-workbox .rbmo-wb-holdings td,#rbmo-workbox .rbmo-wb-holdings th{padding:6px 8px;vertical-align:top}
#rbmo-workbox .rbmo-wb-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}
#rbmo-workbox .rbmo-wb-more{border:0;background:transparent;color:var(--wb-accent);font-size:.82rem;font-weight:600;padding:10px 0 0;cursor:pointer}
#rbmo-workbox .rbmo-wb-empty{font-size:.82rem;padding:8px 0;color:#647481}
#rbmo-workbox [hidden]{display:none!important}
@media(max-width:600px){#rbmo-workbox{padding:10px}#rbmo-workbox button.rbmo-wb-card{grid-template-columns:36px minmax(0,1fr) 16px;gap:4px 9px;padding:8px}#rbmo-workbox .rbmo-wb-book{width:36px;height:52px;grid-row:1/3}#rbmo-workbox .rbmo-wb-secondary{grid-column:2;text-align:left}#rbmo-workbox .rbmo-wb-secondary .rbmo-wb-label{display:inline;margin-right:5px}#rbmo-workbox .rbmo-wb-link{grid-column:3;grid-row:1/3}}
`;
    (document.head || document.documentElement).appendChild(style);
  }
  if (!location.pathname.endsWith('/opac-detail.pl')) return;
  installStyles();

  const C = { maxCandidates: 24, parallel: 3, maxCards: 6, ttl: 1800000, timeout: 8000, debug: false, covers: true };
  const base = '/cgi-bin/koha/';
  const norm = s => (s || '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const name = s => norm(s).split(/\s+/).sort().join(' ');
  const equal = (a,b) => !!norm(a) && norm(a) === norm(b);
  const xml = s => { const d = new DOMParser().parseFromString(s,'application/xml'); if(d.querySelector('parsererror')) throw Error('XML inválido'); return d; };
  const tags = (d,t) => Array.from(d.getElementsByTagNameNS('*',t));
  const url = (p,params) => base+p+'?'+new URLSearchParams(params);
  const detail = id => url('opac-detail.pl',{biblionumber:id});
  async function get(u) {
    const ac = new AbortController(); const timer = setTimeout(()=>ac.abort(), C.timeout);
    try { const r = await fetch(u,{credentials:'same-origin',signal:ac.signal,headers:{Accept:'application/xml,text/xml,*/*'}}); if(!r.ok) throw Error('HTTP '+r.status); return xml(await r.text()); } finally {clearTimeout(timer);}
  }
  async function record(id) {
    const d = await get(url('opac-export.pl',{format:'marcxml',op:'export',bib:id}));
    const rec = tags(d,'record')[0]; if(!rec) throw Error('MARCXML indisponível');
    const fields = t => tags(rec,'datafield').filter(f=>f.getAttribute('tag')===t);
    const sub = (f,c) => f ? tags(f,'subfield').filter(s=>s.getAttribute('code')===c).map(s=>s.textContent.trim()).filter(Boolean) : [];
    const val = (t,c) => fields(t).flatMap(f=>sub(f,c)).join(' ; ');
    const t = fields('200')[0];
    const authors = fields('700').concat(fields('710'));
    const a = authors[0];
    const author = [sub(a,'a').join(' '),sub(a,'b').join(' ')].filter(Boolean).join(', ');
    return {id,title:sub(t,'a').join(' '),subtitle:sub(t,'e').join(' '),part:[...sub(t,'h'),...sub(t,'i')].join(' '),author,authority:sub(a,'3')[0]||'',responsibility:sub(t,'f').join(' '),uniform:fields('500').map(f=>({title:sub(f,'a').join(' '),part:[...sub(f,'h'),...sub(f,'i')].join(' ')})).filter(x=>x.title),language:val('101','a'),edition:val('205','a'),publisher:val('214','c')||val('210','c'),date:val('214','d')||val('210','d'),isbn:val('010','a'),leader:tags(rec,'leader')[0]?.textContent||'',adaptation:fields('700').concat(fields('701'),fields('702')).some(f=>sub(f,'4').some(c=>['010','030'].includes(c))),multiple:sub(t,'a').length>1};
  }
  function match(a,b) {
    if(a.id===b.id || !a.title || !b.title || a.multiple || b.multiple || a.adaptation || b.adaptation) return false;
    if(a.leader[7] !== b.leader[7]) return false;
    if(a.authority && b.authority && a.authority!==b.authority) return false;
    const authorOK = (a.authority && a.authority===b.authority) || (a.author && b.author && name(a.author)===name(b.author));
    if(!authorOK) return false;
    if(norm(a.part)!==norm(b.part)) return false;
    const sameUniform = a.uniform.some(x=>b.uniform.some(y=>equal(x.title,y.title)&&norm(x.part)===norm(y.part)));
    if(a.uniform.length && b.uniform.length && !sameUniform) return false;
    const sameTitle = equal(a.title,b.title);
    if(!sameTitle && !sameUniform && !a.uniform.some(x=>equal(x.title,b.title)&&norm(x.part)===norm(b.part)) && !b.uniform.some(x=>equal(x.title,a.title)&&norm(x.part)===norm(a.part))) return false;
    if(a.subtitle && b.subtitle && !equal(a.subtitle,b.subtitle) && !sameUniform) return false;
    if(a.language && b.language && !equal(a.language,b.language) && !sameUniform && !a.uniform.some(x=>equal(x.title,b.title)) && !b.uniform.some(x=>equal(x.title,a.title))) return false;
    return true;
  }
  async function search(title,author) {
    const p = new URLSearchParams(); p.append('idx','ti'); p.append('q',title.replace(/["():]/g,' ')); p.append('op','and'); p.append('idx','au'); p.append('q',author.replace(/["():,]/g,' ')); p.set('format','rss'); p.set('count',String(C.maxCandidates));
    const d = await get(base+'opac-search.pl?'+p); const ids=[];
    if(!tags(d,'rss').length && !tags(d,'feed').length) throw Error('RSS indisponível');
    for(const entry of [...tags(d,'item'),...tags(d,'entry')]) for(const l of tags(entry,'link')) { const raw=l.getAttribute('href')||l.textContent.trim(); try {const id=new URL(raw,location.origin).searchParams.get('biblionumber'); if(/^\d+$/.test(id||'')) ids.push(id);}catch(_){} }
    return [...new Set(ids)];
  }
  function el(tag,cls,text) { const e=document.createElement(tag); if(cls)e.className=cls; if(text)e.textContent=text; return e; }
  // Independent queues: a slow image never blocks holdings retrieval.
  const coverQueue = [], detailQueue = [];
  let coverActive = 0, detailActive = 0;
  function pumpCovers(){
    while(coverActive<2 && coverQueue.length){
      const job=coverQueue.shift();coverActive++;
      loadCover(job.r,job.box,job.doc,job.responseURL).catch(()=>{}).finally(()=>{coverActive--;pumpCovers();});
    }
  }
  function enqueueDetail(job){detailQueue.push(job);pumpDetails();}
  function pumpDetails(){
    while(detailActive<2 && detailQueue.length){
      const job=detailQueue.shift();detailActive++;
      loadDetail(job).catch(e=>{job.failed();if(C.debug)console.warn('[WorkBox]',e);}).finally(()=>{detailActive--;pumpDetails();});
    }
  }
  function holdingsData(doc){
    const tables=Array.from(doc.querySelectorAll('table#holdingst, table#otherholdingst'));
    const items=[];
    for(const table of tables){
      const heads=Array.from(table.querySelectorAll('thead tr:last-child th'));
      const libraryIndex=heads.findIndex(h=>/biblioteca|library|branch|holding library|current location/i.test(h.textContent) && !/home library|biblioteca de origem/i.test(h.textContent));
      for(const tr of table.querySelectorAll('tbody tr')){
        const cell=tr.querySelector('td.status'); if(!cell || tr.querySelector('td[colspan]'))continue;
        const libraryCell=tr.querySelector('td.holdingbranch,td.holding-library,td.branch,td.current_library,td.current-library') || (libraryIndex>=0?tr.cells[libraryIndex]:null);
        const library=(libraryCell?.textContent||'').trim().replace(/\s+/g,' ');
        const states=cell.querySelectorAll('.item-status');
        const available=states.length?!!(cell.querySelector('.item-status.available')&&!cell.querySelector('.restricted,.bundled,.item-status:not(.available)')):null;
        items.push({library,available});
      }
    }
    return {known:items.length>0 || !!doc.querySelector('#noitems'),items};
  }
  function stats(data,library=''){
    const items=data.items.filter(x=>!library||x.library===library);
    return {total:items.length,n:items.filter(x=>x.available===true).length,unknown:!data.known||items.some(x=>x.available===null)||!!library&&data.items.some(x=>!x.library)};
  }
  async function loadDetail(job){
    const ac=new AbortController(), timer=setTimeout(()=>ac.abort(),C.timeout);
    try{
      const response=await fetch(detail(job.r.id)+'&viewallitems=1',{credentials:'same-origin',signal:ac.signal,cache:'no-store'});
      if(!response.ok)throw Error('HTTP '+response.status);
      const doc=new DOMParser().parseFromString(await response.text(),'text/html');
      job.loaded(doc);
      if(C.covers){coverQueue.push({r:job.r,box:job.box,doc,responseURL:response.url});pumpCovers();}
    }finally{clearTimeout(timer);}
  }
  async function loadCover(r,box,doc,responseURL){
      if(!C.covers) return;
      const candidates = doc.querySelectorAll('#biblio-cover-slider img, #bookcover img, #cover-slider img, #cover-image img, .cover-image img, img.local-coverimg, img.amazon-cover, img[src*="opac-image.pl"]');
      const urls = new Set();
      function add(raw) {
        if (!raw || /no.?cover|no.?image|placeholder|spacer|blank|loading/i.test(raw)) return;
        try { const u=new URL(raw,responseURL||location.href); if(u.protocol==='https:' || u.origin===location.origin) urls.add(u.href); } catch (_) {}
      }
      for(const img of candidates) for(const attr of ['data-src','data-original','src']) add(img.getAttribute(attr));
      add(url('opac-image.pl',{biblionumber:r.id,thumbnail:1}));
      const isbns=(r.isbn||'').split(';').map(x=>x.replace(/\s*\(.*$/,'').replace(/[^0-9X]/gi,'')).filter(x=>/^(?:\d{9}[\dX]|\d{13})$/i.test(x));
      for(const isbn of isbns.slice(0,2)) add('https://covers.openlibrary.org/b/isbn/'+isbn+'/M.jpg?default=false');
      for(const src of urls) {
        const loaded=await new Promise(resolve=>{
          const img=document.createElement('img'); img.alt=''; img.decoding='async'; img.referrerPolicy='no-referrer';
          const finish=ok=>{clearTimeout(timer);img.onload=null;img.onerror=null;if(ok)box.append(img);resolve(ok);};
          const timer=setTimeout(()=>finish(false),4000);
          img.onload=()=>finish(img.naturalWidth>=30 && img.naturalHeight>=40);
          img.onerror=()=>finish(false);img.src=src;
        });
        if(loaded)return;
      }
      if(C.debug)console.info('[RBMO WorkBox] Sem capa',r.id,Array.from(urls));
  }
  function populatePanel(doc,panel,r) {
    panel.replaceChildren();
    const tables=Array.from(doc.querySelectorAll('table#holdingst, table#otherholdingst'));
    for(const table of tables){
      const wrap=el('div','rbmo-wb-tablewrap');
      const copy=el('table','table table-striped table-sm rbmo-wb-holdings');
      // Copy visible text only; never import scripts, controls or duplicate IDs.
      const indexes=Array.from(table.querySelectorAll('thead tr:last-child th')).map((h,i)=>({i,t:h.textContent.trim()})).filter(x=>x.t && !/^(reservar|place hold|ações|actions|selecionar|select)$/i.test(x.t));
      if(!indexes.length)continue;
      const head=copy.createTHead().insertRow();
      for(const x of indexes){const th=el('th','',x.t);th.scope='col';head.append(th);}
      const body=copy.createTBody();
      for(const tr of table.querySelectorAll('tbody tr')){
        if(tr.cells.length < indexes.length || tr.querySelector('td[colspan]'))continue;
        const row=body.insertRow();
        const lib=tr.querySelector('td.holdingbranch,td.holding-library,td.branch,td.current_library,td.current-library');
        const li=indexes.find(x=>/biblioteca|library|branch|current location/i.test(x.t)&&!/home library|biblioteca de origem/i.test(x.t));
        row.dataset.library=(lib?.textContent|| (li?tr.cells[li.i]?.textContent:'')||'').trim().replace(/\s+/g,' ');
        for(const x of indexes){
          const td=row.insertCell();
          const original=tr.cells[x.i];
          const clone=original?.cloneNode(true);
          if(clone){
            // Remove shelf-browser controls and shelving location, not the library or call number.
            clone.querySelectorAll('script,style,button,.sr-only,.visually-hidden,[aria-hidden="true"],.shelvingloc,.shelving-location,.shelving_location,.shelfbrowser,.shelf-browser,a[href*="shelfbrowse"],a[href*="shelfbrowser"]').forEach(n=>n.remove());
          }
          let value=(clone?.textContent||'').replace(/\s+/g,' ').trim();
          if(/biblioteca|library|branch/i.test(x.t)) value=value.replace(/\s*Sala de Adultos\s*$/i,'').trim();
          if(/cota|call\s*number|signatura/i.test(x.t)) value=value.replace(/\s*\(?\s*Ver prateleira\s*(?:\(\s*Abre abaixo\s*\))?\s*\)?/gi,'').trim();
          td.textContent=/^[—–-]+$/.test(value)?'':value;
        }
      }
      if(body.rows.length){wrap.append(copy);panel.append(wrap);}
    }
    if(!panel.children.length)panel.append(el('p','','Consulte os exemplares no registo completo.'));
    const actions=el('div','rbmo-wb-actions');
    const link=el('a','btn btn-default btn-sm','Consultar registo completo');link.href=detail(r.id);actions.append(link);
    // Only expose a hold action when the edition itself offers a native hold link.
    const native=Array.from(doc.querySelectorAll('a[href]')).find(a=>{try{const u=new URL(a.getAttribute('href'),location.origin);return u.origin===location.origin && u.pathname===base+'opac-reserve.pl' && u.searchParams.get('biblionumber')===String(r.id) && !u.searchParams.has('itemnumber') && !u.searchParams.has('itemnumbers');}catch(_){return false;}});
    if(native){const reserve=el('a','btn btn-primary btn-sm','Reservar');reserve.href=url('opac-reserve.pl',{biblionumber:r.id});actions.append(reserve);}
    panel.append(actions);
    return native ? actions.lastElementChild.href : '';
  }
  function sortRows(rows){
    const year=s=>Number((s||'').match(/(?:1[0-9]{3}|20[0-9]{2}|21[0-9]{2})/)?.[0]||0);
    return rows.sort((a,b)=>Number(!a.publisher)-Number(!b.publisher)||a.publisher.localeCompare(b.publisher,'pt',{sensitivity:'base',numeric:true})||year(b.date)-year(a.date)||a.title.localeCompare(b.title,'pt')||Number(a.id)-Number(b.id));
  }
  function render(rows) {
    if(!rows.length || document.getElementById('rbmo-workbox'))return;
    sortRows(rows);
    const holdings=document.querySelector('#holdings');
    const anchor=document.querySelector('#bibliodescriptions') || document.querySelector('#catalogue_detail');
    if(!holdings && !anchor)return;
    const section=el('section','rbmo-wb'); section.id='rbmo-workbox'; section.setAttribute('aria-labelledby','rbmo-wb-title');
    const head=el('div','rbmo-wb-head'); const h=el('h2','','Outras edições desta obra'); h.id='rbmo-wb-title'; head.append(h,el('span','rbmo-wb-count',rows.length+(rows.length===1?' edição':' edições'))); section.append(head);
    const summary=el('div','rbmo-wb-summary','A consultar disponibilidade…');summary.setAttribute('aria-live','polite');section.append(summary);
    const filters=el('div','rbmo-wb-filters');
    const checkLabel=el('label','');const check=el('input','');check.type='checkbox';checkLabel.append(check,document.createTextNode(' Apenas edições disponíveis'));
    filters.append(checkLabel);section.append(filters);
    const notice=el('aside','rbmo-wb-notice');notice.id='rbmo-workbox-notice';notice.setAttribute('aria-label','Informação sobre reservas e edições');
    const noticeTitle=el('strong','','Esta obra existe noutras edições.');noticeTitle.setAttribute('aria-live','polite');
    const noticeText=el('p','','A reserva deste registo aplica-se exclusivamente aos exemplares desta edição. Se pretender reservar outra edição da mesma obra, consulte as opções e a respetiva disponibilidade.');
    const noticeLink=el('a','','Consultar outras edições ↓');noticeLink.href='#rbmo-workbox';noticeLink.setAttribute('aria-controls','rbmo-workbox');notice.append(noticeTitle,noticeText,noticeLink);
    noticeLink.addEventListener('click',event=>{event.preventDefault();
      // Mostrar todas as edições, mesmo se o filtro tiver sido ativado anteriormente.
      check.checked=false;limit=C.maxCards;update();
      // Ativar o separador de exemplares, caso esteja oculto.
      const tab=document.querySelector('a[href="#holdings"], [data-bs-target="#holdings"], [data-target="#holdings"]');
      if(holdings && !holdings.getClientRects().length && tab)tab.click();
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        h.setAttribute('tabindex','-1');h.focus({preventScroll:true});
        section.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
      }));
    });
    const grid=el('div','rbmo-wb-grid');section.append(grid);
    const empty=el('p','rbmo-wb-empty','Nenhuma edição corresponde aos filtros.');empty.hidden=true;section.append(empty);
    const more=el('button','rbmo-wb-more','Mostrar mais edições');more.type='button';section.append(more);
    const current=holdingsData(document);const entries=[];let limit=C.maxCards;
    function update(){
      let n=0,total=0,uncertain=0,visible=0,matched=0;
      for(const d of [current,...entries.map(e=>e.data)]){if(!d){uncertain++;continue;}const t=stats(d);n+=t.n;total+=t.total;if(t.unknown)uncertain++;}
      summary.textContent=(rows.length+1)+' registos (incluindo o atual) · '+total+' exemplares identificados · '+n+' disponíveis'+(uncertain?' · '+uncertain+' registos por confirmar':'');
      for(const e of entries){
        const t=e.data?stats(e.data):null;
        e.status.dataset.state=!t?'loading':t.unknown?'unknown':t.n?'yes':'no';
        e.status.textContent=!t?'A consultar…':t.unknown?(t.n?t.n+' disponíveis · parcial':'Por confirmar'):t.n+' de '+t.total;
        const pass=(!check.checked||!t||t.n>0);
        if(pass)matched++;e.item.hidden=!pass||visible>=limit;if(pass)visible++;
      }
      empty.hidden=matched!==0;more.hidden=matched<=limit;
      more.textContent='Mostrar mais edições ('+Math.max(0,matched-limit)+')';
      const otherAvailable=entries.some(e=>e.data&&stats(e.data).n>0);
      notice.dataset.available=otherAvailable?'yes':'no';
      noticeTitle.textContent=otherAvailable?'Esta obra está disponível noutras edições.':'Esta obra existe noutras edições.';
    }
    function card(r){
      const item=el('div','rbmo-wb-entry');const a=el('button','rbmo-wb-card');a.type='button';a.setAttribute('aria-expanded','false');
      const panel=el('div','rbmo-wb-panel');panel.id='rbmo-wb-panel-'+r.id;panel.hidden=true;panel.append(el('p','','A consultar exemplares…'));a.setAttribute('aria-controls',panel.id);
      const cover=el('span','rbmo-wb-book','▤');cover.setAttribute('aria-hidden','true');
      const title=el('span','rbmo-wb-cell');title.append(el('strong','',r.title));
      title.append(el('span','rbmo-wb-meta',[r.publisher||'Editor não indicado',r.date,r.edition,r.language.toUpperCase()].filter(Boolean).join(' · ')));
      const status=el('span','rbmo-wb-availability','A consultar…');const avail=el('span','rbmo-wb-cell rbmo-wb-secondary');avail.append(el('span','rbmo-wb-label','Disponíveis'),status);
      const arrow=el('span','rbmo-wb-link','⌄');arrow.setAttribute('aria-hidden','true');a.append(cover,title,avail,arrow);item.append(a,panel);grid.append(item);
      const e={r,item,panel,status,data:null,reserve:''};entries.push(e);
      a.addEventListener('click',()=>{panel.hidden=!panel.hidden;a.setAttribute('aria-expanded',String(!panel.hidden));arrow.textContent=panel.hidden?'⌄':'⌃';});
      enqueueDetail({r,box:cover,loaded(doc){e.data=holdingsData(doc);e.reserve=populatePanel(doc,panel,r);update();},failed(){e.data={known:false,items:[]};panel.replaceChildren();const l=el('a','','Consultar registo completo');l.href=detail(r.id);panel.append(l);update();}});
    }
    rows.forEach(card);check.addEventListener('change',()=>{limit=C.maxCards;update();});more.addEventListener('click',()=>{limit+=C.maxCards;update();});
    if(holdings)holdings.append(section);else anchor.after(section);
    const currentId=new URLSearchParams(location.search).get('biblionumber');
    const reserveLink=Array.from(document.querySelectorAll('a[href]')).find(a=>{if(section.contains(a))return false;try{const u=new URL(a.getAttribute('href'),location.href);return u.origin===location.origin && u.pathname===base+'opac-reserve.pl' && u.searchParams.get('biblionumber')===currentId && !u.searchParams.has('itemnumber') && !u.searchParams.has('itemnumbers');}catch(_){return false;}});
    const reserveItem=reserveLink?.closest('li');
    if(reserveItem && reserveItem.parentElement?.matches('ul,ol')){
      const slot=el('li','rbmo-wb-notice-slot');slot.id='rbmo-workbox-notice-slot';
      slot.append(notice);reserveItem.after(slot);
    }else if(reserveLink && !reserveLink.closest('table')){
      const actions=reserveLink.closest('#action, #actions, .actions, .action');
      let target=reserveLink;
      if(actions && actions!==reserveLink){while(target.parentElement && target.parentElement!==actions)target=target.parentElement;}
      if(target.matches('li') && target.parentElement?.matches('ul,ol')){
        const slot=el('li','rbmo-wb-notice-slot');slot.id='rbmo-workbox-notice-slot';slot.append(notice);target.after(slot);
      }else target.after(notice);
    }else if(holdings){const tabs=holdings.closest('#bibliodescriptions');(tabs||holdings).before(notice);}
    else section.before(notice);
    update();
  }

  async function run(){
    if(!location.pathname.endsWith('/opac-detail.pl'))return;
    const id=new URLSearchParams(location.search).get('biblionumber'); if(!/^\d+$/.test(id||''))return;
    const key='rbmo-workbox-v24:'+id;
    try {const saved=JSON.parse(sessionStorage.getItem(key)||'null'); if(saved && Date.now()-saved.time<C.ttl && Array.isArray(saved.rows)){render(saved.rows);return;}}catch(_){}
    const source=await record(id); if(!source.author || !source.title || source.multiple || source.adaptation)return;
    const titles=[...new Set([source.title,...source.uniform.map(x=>x.title)])].slice(0,3);
    const sets=await Promise.allSettled(titles.map(t=>search(t,source.author))); if(sets.every(x=>x.status==='rejected'))throw Error('Pesquisa RSS falhou');
    const ids=[...new Set(sets.flatMap(x=>x.status==='fulfilled'?x.value:[]))].filter(x=>x!==id).slice(0,C.maxCandidates);
    const rows=[]; let errors=0;
    for(let i=0;i<ids.length;i+=C.parallel){const results=await Promise.allSettled(ids.slice(i,i+C.parallel).map(record)); for(const r of results){if(r.status==='fulfilled'){if(match(source,r.value))rows.push(r.value);}else errors++;}}
    sortRows(rows);
    if(!errors && sets.every(x=>x.status==='fulfilled'))try{sessionStorage.setItem(key,JSON.stringify({time:Date.now(),rows}));}catch(_){}
    render(rows);
  }
  const start=()=>run().catch(e=>{if(C.debug)console.warn('[RBMO WorkBox]',e);});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

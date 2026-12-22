/* Local reference suggestions for the Internal Audit finding form. */
const auditRefState=new WeakMap();
const auditRefWords=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(w=>w.length>2&&!['the','and','for','was','were','with','from','that','this','are','not','has','have','been','during','shall','must','section','rule'].includes(w));
let auditRefIndex=null;
function auditRefPrepare(){
 if(!auditRefIndex)auditRefIndex=(window.AUDIT_REFERENCE_INDEX||[]).map((r,i)=>({r,i,words:new Set(auditRefWords([r.topic,r.category,r.source,r.reference,r.summary,...(r.keywords||[])].join(' ')))}));
 return auditRefIndex;
}
function auditRefFind(i){
 const f=F.items[i],state=auditRefState.get(f)||{},words=[...new Set(auditRefWords(state.query||f.desc))];
 if(!words.length)return [];
 return auditRefPrepare().map(o=>{
  if(state.category&&o.r.category!==state.category)return null;
  let score=0;for(const w of words)if(o.words.has(w))score+=w.length>5?3:2;
  if(!score)return null;
  return {...o,score:score+(o.r.priority?2:0)};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,3);
}
function auditRefPair(i,primary){
 const pairs={'OSH Act':'OSH Rules','OSH Rules':'OSH Act','Factories Act':'Factories Rules','Factories Rules':'Factories Act'};
 const cat=pairs[primary.r.category];if(!cat)return null;
 const words=[...new Set(auditRefWords(F.items[i].desc))];
 return auditRefPrepare().filter(o=>o.r.category===cat).map(o=>({...o,score:words.filter(w=>o.words.has(w)).length+(o.r.priority?0.5:0)})).filter(o=>o.score>=1).sort((a,b)=>b.score-a.score||a.i-b.i)[0]||null;
}
function auditRefSeverity(i){
 return /\b(fire exit|emergency exit|blocked exit|exit blocked|imminent danger)\b/i.test(F.items[i].desc||'')?'Critical':'Major';
}
function auditRefResults(i){
 const el=$('audit-ref-results-'+i);if(!el)return;
 const hits=auditRefFind(i);
 el.innerHTML=hits.length?hits.map(o=>{
  const r=o.r,pair=auditRefPair(i,o),title=r.topic||r.category;
  return `<div class="ar-result"><div class="ar-heading"><b>${esc(title)}</b><span class="ar-badge">${auditRefSeverity(i)} suggested</span></div>
  <p><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source)} · ${esc(r.reference)}</a></p>
  ${pair?`<p><a href="${esc(pair.r.url)}" target="_blank" rel="noopener">${esc(pair.r.source)} · ${esc(pair.r.reference)}</a></p>`:''}
  <button type="button" class="btn sm" onclick="useAuditRef(${i},${o.i},${pair?pair.i:-1})">Apply suggestion</button></div>`;
 }).join(''):'<small class="m">Enter a finding or search term to find possible references.</small>';
}
function auditRefUpdate(i,key,value){
 const f=F.items[i],state=auditRefState.get(f)||{};state[key]=value;auditRefState.set(f,state);auditRefResults(i);
}
function auditRefPanel(i){
 const f=F.items[i],state=auditRefState.get(f)||{},cats=[...new Set((window.AUDIT_REFERENCE_INDEX||[]).map(r=>r.category))].sort();
 return `<div class="ar-panel"><b>Suggested references</b>
 <details><summary>Search references</summary><label>Search<input placeholder="e.g. wage payment, fire exit" value="${esc(state.query||'')}" oninput="auditRefUpdate(${i},'query',this.value)"></label>
 <label>Category<select onchange="auditRefUpdate(${i},'category',this.value)"><option value="">All categories</option>${cats.map(c=>`<option value="${esc(c)}" ${state.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label></details>
 <div id="audit-ref-results-${i}"></div>
 ${f.refId?`<div class="ar-selected"><b>Selected references</b><p><a href="${esc(f.refUrl)}" target="_blank" rel="noopener">${esc(f.refLabel)}</a></p>
 ${(f.refRelated||[]).map(r=>`<p><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)}</a></p>`).join('')}
 <small>Verify applicability and clause before approval.</small><p><button type="button" class="btn sm sec" onclick="clearAuditRef(${i})">Change reference</button></p></div>`:''}</div>`;
}
function useAuditRef(i,idx,pairIdx=-1){
 const r=(window.AUDIT_REFERENCE_INDEX||[])[idx],pair=(window.AUDIT_REFERENCE_INDEX||[])[pairIdx];if(!r||!F.items[i])return;
 const f=F.items[i];
 Object.assign(f,{refId:r.id,refLabel:r.source+' · '+r.reference,refUrl:r.url,refStatus:r.status,refRelated:pair?[{id:pair.id,label:pair.source+' · '+pair.reference,url:pair.url,status:pair.status}]:[],sev:auditRefSeverity(i)});
 delete f.refSuggestion;delete f.refEvidence;render();
}
function clearAuditRef(i){for(const k of ['refId','refLabel','refUrl','refSuggestion','refEvidence','refStatus','refRelated'])delete F.items[i][k];render();}
function auditRefRefresh(){if(V==='auF')F.items.forEach((_,i)=>auditRefResults(i));}

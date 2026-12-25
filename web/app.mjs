import { activities, challenge } from './perks.mjs'
import { accessNames, prepare, filter, budget, asCSV } from './model.mjs'

const $=id=>document.getElementById(id)
const el=(tag,txt,css)=>{
  const node=document.createElement(tag)
  if(txt!=null) node.textContent=txt
  if(css)node.className=css
  return node
}
function link(label,url) {
  const a=el('a',label,'external')
  if(!url.startsWith('https://')) throw new Error('Invalid source URL')
  a.href=url;a.target='_blank';a.rel='noopener noreferrer'
  return a
}
function button(label,listener) {
  const b=el('button',label);b.type='button';b.onclick=listener;return b
}
const options=(id,list)=>{
  for(const [value,label] of list.sort((a,b)=>a[1].localeCompare(b[1],'en')))$(id).add(new Option(label,value))
}
const plural=(n,label)=>n+' '+label+(n===1?'':'s')
const detailId=r=>'listing-'+r.id
const saved=new Set()
const fields=['system','service','access']
const pageSize=12
let savedOnly=false,capacity=pageSize,filtered=[],db,rows

function loadState(){
  const p=new URLSearchParams(location.hash.slice(1))
  for(const key of fields){
    $(key).value=p.get(key)||''
    if($(key).selectedIndex<0)$(key).selectedIndex=0
  }
  $('cost').value=p.get('cost')||'2'
  if($('cost').selectedIndex<0)$('cost').value='2'
  $('q').value='';savedOnly=false
  openShelf(p.get('perk'),p.get('local')==='1')
  capacity=pageSize
  switchMode(p.get('quiz')==='1'?'game':fields.some(k=>p.has(k))||p.has('directory')||location.hash==='#find'?'directory':'shelf')
}

function updateHash() {
  const p=new URLSearchParams()
  for(const key of fields)if($(key).value)p.set(key,$(key).value)
  if($('cost').value!=='2'&&$('service').value==='kanopy')p.set('cost',$('cost').value)
  history.replaceState(null,'',location.pathname+(p.size?'#'+p:'#directory=1'))
}
function clear(){
  for(const key of fields)$(key).selectedIndex=0
  $('q').value=''
  savedOnly=false
  $('cost').value='2'
}
function explore(key,value){
  clear();$(key).value=value;capacity=pageSize;switchMode('directory')
  focusMode('q')
}
function showChart(){
  const groups=budget(filtered,Number($('cost').value))
  $('compare').hidden=!groups.length||$('service').value!=='kanopy'
  if($('compare').hidden)return
  const max=groups[0].tickets
  const bars=$('bars');bars.replaceChildren()
  for(const {r,tickets,films} of groups) {
    const a=el('a')
    a.href='#system='+r.library+'&service=kanopy&cost='+$('cost').value
    a.onclick=e=>{
      e.preventDefault()
      if(!$(detailId(r))){capacity=filtered.length;showList()}
      const item=$(detailId(r))
      item.focus({preventScroll:true});item.scrollIntoView({block:'center'})
    }
    const bar=el('span',null,'bar'),fill=el('i')
    fill.style.width=(tickets*100/max)+'%';bar.append(fill);bar.setAttribute('aria-hidden','true')
    a.append(el('span',r.system.name.replace(/ Public Librar(y|ies)$/,'')),bar,el('b',plural(tickets,'ticket')),el('b',plural(films,'film')))
    bars.append(a)
  }
  const missing=filtered.length-groups.length
  $('comparisonNote').textContent='Tap a bar for the library’s rules. Whole films from a full allowance, excluding ticket-free titles.'+
    (missing?' Omitted from the chart because the limit is unclear or missing — '+plural(missing,'listing')+'.':'')
}
function saveLabel(b,r){
  b.setAttribute('aria-pressed',String(saved.has(r.id)))
  b.textContent=saved.has(r.id)?'Saved':'+ Save'
  b.setAttribute('aria-label',b.textContent+' · '+r.name+' at '+r.system.name)
}
function savedLabel(){
  $('saved').textContent='Saved ('+saved.size+')'
  $('saved').setAttribute('aria-pressed',String(savedOnly))
}
function card(r) {
  const item=el('article')
  item.id=detailId(r);item.tabIndex=-1;item.dataset.topic=r.topic
  const meta=el('div',null,'meta')
  meta.append(el('span',r.topic),el('span',accessNames[r.access]))
  item.append(meta,el('h3',r.name),el('p',r.system.name+' · '+r.system.region,'library'))
  if(r.limit)item.append(el('div',r.limit.quantity+' '+r.limit.unit+' per month','rule'))
  item.append(el('p',r.rule))
  const sources=el('div',null,'links')
  r.sources.forEach((url,i)=>sources.append(link(i?r.library==='fraser-valley'?'FVRL directory':'Second source':'Open library guide',url)))
  const actions=el('div',null,'actions')
  const primary=$('system').value?'service':'system'
  const next=primary==='service'?r.service:r.library
  const jump=button(primary==='service'?'Compare this service':'More from this library',()=>explore(primary,next))
  const save=button('',()=>{
    if(saved.has(r.id))saved.delete(r.id);else saved.add(r.id)
    syncSaves()
    if(savedOnly){update(false);$('saved').focus({preventScroll:true})}
    else{saveLabel(save,r);savedLabel()}
  })
  save.dataset.save=r.id
  saveLabel(save,r)
  actions.append(jump,save);item.append(sources,actions)
  return item
}
function showList(){
  $('list').replaceChildren(...filtered.slice(0,capacity).map(card))
  $('more').hidden=capacity>=filtered.length
  $('more').textContent='See '+Math.min(pageSize,filtered.length-capacity)+' more'
  if(!filtered.length){
    const p=el('p',savedOnly?'Nothing saved matches these filters. Select + Save on a card to collect benefits here. ':'No match in this selection. Try a broader name or clear the filters. ')
    p.append(button('Browse all',()=>{clear();update()}))
    $('list').append(p)
  }
}
function update(start=true){
  if(start)capacity=pageSize
  const filters=Object.fromEntries(fields.map(k=>[k,$(k).value]))
  filtered=filter(rows,{...filters,q:$('q').value,savedOnly},saved)
  const system=db.libraries.find(l=>l.id===filters.system)
  const service=rows.find(r=>r.service===filters.service)?.name
  $('title').textContent=[savedOnly?'Saved':'',system?.name,service].filter(Boolean).join(' / ')||'Explore the directory'
  $('count').textContent=plural(filtered.length,'listing')+' across '+plural(new Set(filtered.map(r=>r.library)).size,'library system')+' · Edition '+db.reviewed
  $('facts').replaceChildren()
  if(system?.directory)$('facts').append(link('Check communities or membership',system.directory))
  if(savedOnly)$('facts').append(el('p','Saved only in this tab until you reload. Export the filtered shortlist to keep it.'))
  $('export').disabled=$('print').disabled=!filtered.length
  savedLabel();showChart();showList();updateHash()
}
let decks,route,current,questions,step=0,score=0,mode
function switchMode(next){
  mode=next
  for(const [id,button] of [['directory','directoryMode'],['shelf','discoverMode'],['game','gameMode']]){
    $(id).hidden=id!==next
    $(button).setAttribute('aria-pressed',String(id===next))
  }
  if(mode==='directory')update(false)
  if(mode==='shelf')display()
  if(mode==='game'){
    history.replaceState(null,'',location.pathname+'#quiz=1')
    if(!$('round').hasChildNodes())ask()
  }
}
function openShelf(id,scope){
  const target=rows.find(row=>row.id===id)
  $('where').value=scope&&target?target.library:''
  selectLibrary(target)
}
function selectLibrary(target){
  decks=activities(rows,$('where').value)
  $('want').replaceChildren(...decks.map(deck=>new Option(deck.label+' · '+deck.items.length,deck.icon)))
  route=decks.find(deck=>deck.items.includes(target))??decks[0]
  current=route.items.includes(target)?target:route.items[0]
  $('quick').replaceChildren()
  for(const deck of decks){
    const b=button(deck.label,()=>{route=deck;current=deck.items[0];display()})
    b.dataset.icon=deck.icon
    b.prepend(picture(deck.icon))
    $('quick').append(b)
  }
}
function picture(icon){
  const ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg')
  svg.setAttribute('viewBox','0 0 100 80')
  svg.setAttribute('aria-hidden','true')
  const use=document.createElementNS(ns,'use')
  use.setAttribute('href','#pic-'+icon)
  svg.append(use)
  return svg
}
function evidence(r){
  const box=el('div',null,'evidence')
  box.append(el('div',r.system.name+' · '+r.system.region,'stamp'),el('h2',r.name))
  const rule=el('p')
  rule.append(el('strong',accessNames[r.access]+' · '),r.rule)
  box.append(rule)
  if(r.limit)box.append(el('strong',r.limit.quantity+' '+r.limit.unit+' per month'))
  const actions=el('div',null,'perkActions')
  r.sources.forEach((url,i)=>actions.append(link(i?r.library==='fraser-valley'?'FVRL directory':'Second source':'Open library guide',url)))
  const save=button('',()=>{
    if(saved.has(r.id))saved.delete(r.id);else saved.add(r.id)
    syncSaves()
  })
  save.dataset.save=r.id
  saveLabel(save,r)
  actions.append(save)
  box.append(actions)
  return box
}
function syncSaves(){
  for(const b of document.querySelectorAll('[data-save]'))saveLabel(b,rows.find(r=>r.id===b.dataset.save))
  savedLabel()
  $('seeSaved').hidden=!saved.size
  $('seeSaved').textContent='See saved ('+saved.size+')'
}
function display(){
  $('want').value=route.icon
  for(const b of $('quick').children)b.setAttribute('aria-pressed',String(b.dataset.icon===route.icon))
  const p=new URLSearchParams({perk:current.id})
  if($('where').value)p.set('local','1')
  history.replaceState(null,'',location.pathname+'#'+p)
  const art=el('div',null,'illustration')
  art.append(picture(route.icon),el('span',route.label,'stamp'))
  const feature=el('div',null,'ticket')
  feature.append(art,evidence(current))
  $('feature').replaceChildren(feature)
  const n=route.items.length
  $('position').textContent=(1+route.items.indexOf(current))+' of '+n+' · '+route.label
  $('previous').disabled=$('next').disabled=n<2
  $('compareService').textContent=current.service==='kanopy'?'Compare film tickets':'Compare this service'
  $('compareService').hidden=!rows.some(r=>r.service===current.service&&r.library!==current.library)
  $('moreHere').textContent='All '+rows.filter(r=>r.library===current.library).length+' at this library'
  $('shuffle').disabled=decks.flatMap(d=>d.items).length<2
}
function move(by){
  const pool=route.items
  current=pool[(pool.indexOf(current)+pool.length+by)%pool.length]
  display()
}
function setupShelf(){
  questions=challenge(rows)
  options('where',db.libraries.map(s=>[s.id,s.name+' · '+s.region]))
  $('where').onchange=()=>{
    const first=activities(rows,$('where').value).find(d=>d.icon===route.icon)
    selectLibrary(first?.items[0]);display()
  }
  $('want').onchange=()=>{
    route=decks.find(deck=>deck.icon===$('want').value)
    current=route.items[0];display()
  }
  $('shuffle').onclick=()=>{
    const choices=decks.flatMap(d=>d.items).filter(r=>r!==current)
    current=choices[Math.floor(Math.random()*choices.length)]
    route=decks.find(deck=>deck.items.includes(current))
    display()
  }
  $('previous').onclick=()=>move(-1)
  $('next').onclick=()=>move(1)
  $('moreHere').onclick=()=>explore('system',current.library)
  $('compareService').onclick=()=>explore('service',current.service)
  $('seeSaved').onclick=()=>{clear();savedOnly=true;switchMode('directory');focusMode('saved')}
  $('discoverMode').onclick=()=>switchMode('shelf')
  $('directoryMode').onclick=()=>switchMode('directory')
  $('gameMode').onclick=()=>switchMode('game')
  $('modes').hidden=false
}
function focusMode(id){
  $(id).focus({preventScroll:true})
  $('modes').scrollIntoView({block:'start'})
}
function ask(){
  const q=questions[step]
  const head=el('h2',q.prompt)
  head.id='prompt';head.tabIndex=-1
  const answers=el('div',null,'answers')
  q.choices.forEach((choice,i)=>answers.append(button(choice,()=>{
    const correct=q.correct===i
    if(correct)score++
    for(const b of answers.children)b.disabled=true
    answers.children[q.correct].className='right'
    if(!correct)answers.children[i].className='wrong'
    const last=step===questions.length-1
    const next=button(last?'Play again':'Next question →',()=>{
      if(last){step=0;score=0}else step++
      ask();focusMode('prompt')
    })
    const result=el('h3',(correct?'Correct! ':'Answer — '+q.choices[q.correct]+'. ')+score+' of '+questions.length+' points')
    $('feedback').append(result,evidence(q.row),next)
    next.focus({preventScroll:true})
    if(next.getBoundingClientRect().bottom>innerHeight)result.scrollIntoView({block:'center'})
  })))
  $('round').replaceChildren(el('div','Library quiz · '+(step+1)+' of '+questions.length,'stamp'),head,answers)
  $('feedback').replaceChildren()
}


async function init() {
  const response=await fetch('./data/resources.json')
  if(!response.ok)throw Error(response.status)
  db=await response.json();rows=prepare(db)
  options('system',db.libraries.map(s=>[s.id,s.name+' · '+s.region]))
  const services=new Map(rows.map(r=>[r.service,r.name]))
  options('service',[...services]);options('access',Object.entries(accessNames))
  $('coverage').textContent=rows.length+' selected listings for '+services.size+' services at '+db.libraries.length+
    ' library systems across '+new Set(db.libraries.map(l=>l.region)).size+' Canadian provinces and territories. Directory edition '+db.reviewed+'.'
  for(const k of fields)$(k).onchange=()=>update()
  $('cost').onchange=()=>{showChart();updateHash()}
  $('q').oninput=()=>update()
  document.querySelector('.skip').onclick=e=>{e.preventDefault();switchMode('directory');focusMode('q')}
  $('reset').onclick=()=>{clear();update()}
  document.querySelectorAll('[data-system],[data-service]').forEach(b=>{
    b.onclick=()=>b.dataset.service?explore('service',b.dataset.service):explore('system',b.dataset.system)
  })
  $('saved').onclick=()=>{const next=!savedOnly;clear();savedOnly=next;update()}
  $('more').onclick=()=>{
    const before=capacity
    capacity+=pageSize;showList();$('list').children[before]?.focus()
  }
  $('export').onclick=()=>{
    const a=el('a')
    a.href=URL.createObjectURL(new Blob([asCSV(filtered,db.reviewed)],{type:'text/csv;charset=utf-8'}))
    a.download='library-perks-'+db.reviewed+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
  }
  $('print').onclick=()=>window.print()
  let prior
  window.addEventListener('beforeprint',()=>{prior=capacity;capacity=filtered.length;showList()})
  window.addEventListener('afterprint',()=>{capacity=prior;showList()})
  setupShelf()
  window.addEventListener('hashchange',loadState)
  loadState()
  document.body.dataset.ready='yes'
}
init().catch(()=>{$('count').textContent='The directory did not load. Reload this page or download the reviewed directory below.'})

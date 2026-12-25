import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepare,filter,budget,asCSV,accessNames} from '../web/model.mjs'
const db=JSON.parse(readFileSync('web/data/resources.json'))
const rows=prepare(db)
test('evidence coverage, library and service identity',()=>{
 assert.equal(rows.length,120)
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
 assert.equal(new Set(rows.map(r=>r.service)).size,58)
 assert.equal(new Set(rows.map(r=>r.system.region)).size,13)
 assert.equal(new Set(rows.map(r=>r.library)).size,17)
 for(const r of rows){
  assert.ok(accessNames[r.access])
  assert.ok(r.sources.length>0&&r.sources.length<=2)
  assert.ok(r.sources.every(s=>s.startsWith('https://')&&new URL(s).hostname.endsWith('.ca')))
  if(r.access==='conflict')assert.ok(r.sources.length===2&&!r.limit)
  if(r.limit)assert.ok(Number.isInteger(r.limit.quantity)&&r.limit.quantity>0)
 }
})
test('aliases, accents, combined selection and saves',()=>{
 assert.equal(filter(rows,{q:'BC'}).length,rows.filter(r=>r.system.region==='BC').length)
 assert.equal(filter(rows,{q:'Nova Scotia'}).length,rows.filter(r=>r.system.region==='NS').length)
 assert.equal(filter(rows,{q:'langley repair'})[0].service,'auto')
 assert.equal(filter(rows,{q:'montreal',service:'pressreader'}).length,1)
 assert.equal(filter(rows,{q:'OReilly'}).length,2)
 assert.equal(filter(rows,{service:'ancestry',access:'branch'}).length,5)
 assert.deepEqual(filter(rows,{savedOnly:true},new Set([rows[0].id])),[rows[0]])
})
test('no missing, incompatible or conflicting numeric limits in a chart',()=>{
 const group=budget(rows,4)
 assert.equal(group.length,6)
 assert.equal(group.find(x=>x.r.library==='toronto').films,4)
 assert.equal(group.find(x=>x.r.library==='vancouver').films,2)
 assert.equal(group.find(x=>x.r.library==='ottawa'),undefined)
 assert.throws(()=>budget(rows,0))
 assert.ok(!group.some(x=>x.r.service!=='kanopy'))
})
test('a new record is searchable and export quotes fields',()=>{
 const row={...db.offers[0],library:'new-site',name:'Example "A"'}
 const expansion={offers:[row],libraries:[{id:'new-site',region:'BC',name:'Test library',aliases:['New town']}]}
 const results=filter(prepare(expansion),{q:'New town'})
 assert.equal(results.length,1)
 delete expansion.libraries[0].aliases
 assert.equal(filter(prepare(expansion),{q:'British Columbia'}).length,1)
 assert.ok(asCSV(results,'2026-12-23').includes('"Example ""A"""'))
})
import {activities,challenge} from '../web/perks.mjs'
test('each offer appears in one activity, including locally scoped lists',()=>{
 for(const id of ['',...db.libraries.map(l=>l.id)]){
   const decks=activities(rows,id)
   assert.ok(decks.every(d=>d.items.length>0))
   assert.deepEqual(decks.flatMap(d=>d.items.map(r=>r.id)).sort(),rows.filter(r=>!id||r.library===id).map(r=>r.id).sort())
 }
})
test('access clues and corrections agree with the individual guides',()=>{
 const round=challenge(rows)
 assert.equal(round.length,5)
 assert.ok(round.every(q=>q.row.sources.length&&q.choices[q.correct]))
 assert.throws(()=>challenge(rows.filter(r=>r.id!=='fraser-valley--auto')))
 const fv=filter(rows,{system:'fraser-valley'})
 assert.equal(fv.length,28)
 assert.equal(new Set(fv.map(r=>r.sources[0])).size,28)
 assert.match(fv.find(r=>r.service==='bchistory').rule,/Yukon/)
 assert.equal(fv.find(r=>r.service==='pressreader').access,'mixed')
 assert.equal(fv.filter(r=>r.rule.includes('December 31, 2026')).length,2)
})

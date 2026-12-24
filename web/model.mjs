export const accessNames = {
  card:'Library card', resident:'Local residents', branch:'Branch only',
  mixed:'Location limits', conflict:'Check quota', guide:'Check terms',
  open:'Open to all', special:'Eligibility rules'
}
export const normalize = value => String(value).toLowerCase().normalize('NFD')
 .replace(/\p{M}/gu,'').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()

const regions = {
  AB:'Alberta', BC:'British Columbia Colombie-Britannique', MB:'Manitoba',
  NB:'New Brunswick Nouveau-Brunswick', NL:'Newfoundland and Labrador Terre-Neuve-et-Labrador',
  NS:'Nova Scotia Nouvelle-Écosse', NT:'Northwest Territories Territoires du Nord-Ouest',
  NU:'Nunavut', ON:'Ontario', PE:'Prince Edward Island Île-du-Prince-Édouard', QC:'Québec',
  SK:'Saskatchewan', YT:'Yukon'
}

export function prepare(db) {
  const systems=new Map(db.libraries.map(l=>[l.id,l]))
  return db.offers.map(item=>{
    const library=systems.get(item.library)
    if(!library)throw new Error('Unknown library')
    const key=normalize([item.name,item.topic,item.rule,library.name,library.region,regions[library.region],...(library.aliases??[]),accessNames[item.access]].join(' '))
    return {...item,system:library,key,id:item.library+'--'+item.service}
  })
}

export function filter(rows,{q='',system='',service='',access='',savedOnly=false},saved=new Set()){
  const term=normalize(q)
  const province=term.toUpperCase()
  const words=term.split(' ')
  return rows.filter(r=>(!system||r.library===system)&&(!service||r.service===service)
    &&(!access||r.access===access)&&(!savedOnly||saved.has(r.id))
    &&(Object.hasOwn(regions,province)?r.system.region===province:words.every(word=>r.key.includes(word))))
}

export function budget(rows,cost) {
  if(!Number.isInteger(cost)||cost<1) throw new Error('Cost must be a positive integer')
  return rows.filter(r=>r.service==='kanopy'&&r.limit?.unit==='tickets'&&r.access!=='conflict')
    .map(r=>({r,tickets:r.limit.quantity,films:Math.floor(r.limit.quantity/cost)}))
    .sort((a,b)=>b.tickets-a.tickets||a.r.library.localeCompare(b.r.library))
}

export function asCSV(rows,edition) {
  const quote=s=>'"'+String(s??'').replaceAll('"','""')+'"'
  const records=rows.map(r=>[
    r.system.name,r.system.region,r.name,r.topic,accessNames[r.access],r.rule,
    r.limit?.quantity,r.limit?.unit,edition,...r.sources
  ])
  const columns=['library','region','service','topic','access','details','monthly_count','monthly_unit','reviewed','source','additional_source']
  return [columns,...records].map(row=>columns.map((_,i)=>quote(row[i])).join(',')).join('\r\n')
}

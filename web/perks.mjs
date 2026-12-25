// Every stop uses one reviewed offer. The prompt never supplies its access rule.
export const routes = [
  ['garage','Fix a car','auto'],
  ['tree','Trace family','ancestry'],
  ['food','Find a recipe','food'],
  ['stage','Listen in','naxos-jazz medici freegal naxos'],
  ['cinema','Watch a show','kanopy hoopla kanopy-kids broadway theatre filmfriend cbc'],
  ['talk','Try a language','mango mauril rosetta pronunciator rocket ielts'],
  ['pen','Learn a skill','creativebug craft solaro linkedin oreilly mozaik gale'],
  ['news','Read the news','bchistory pressreader newsstream nyt major-dailies wsj eureka saltwire pei-news'],
  ['book','Find a book','libby cantook pretnumerique ohdio bookflix tumble cloudlibrary nnels freading bc-french book-index cela'],
  ['study','Do research','gale-academic worldbook reports explora teachers funk lista masterfile primary-search health']
].map(([icon,label,keys])=>({icon,label,services:keys.split(' ')}))

export function activities(rows,system=''){
  const pool = rows.filter(r=>!system||r.library===system)
  return routes.map(route=>({...route,items:route.services.flatMap(id=>pool.filter(r=>r.service===id))}))
    .filter(route=>route.items.length)
}

export const quiz=[
  ['halifax--medici','You want to watch ballet at home in Halifax. What do you need?',
    ['A trip to a branch','A library card','A theatre ticket'],1,'card'],
  ['vancouver--ancestry','You’re tracing a relative in the census. Where can you use Vancouver’s Ancestry Library Edition?',
    ['At a VPL branch','On any home network','Anywhere in B.C.'],0,'branch'],
  ['fraser-valley--auto','You need a repair diagram. Who can use Fraser Valley’s Auto Repair Source?',
    ['Anyone in Canada','Every B.C. cardholder','Local FVRL cardholders'],2,'resident'],
  ['nunavut--cbc','Who can explore the shows and audio in CBC Corner through Nunavut Public Libraries?',
    ['Only local residents','Anyone','Only visitors in a branch'],1,'open'],
  ['pei--saltwire','Where does P.E.I.’s library service direct readers for SaltWire coverage?',
    ['Any home tablet','Anywhere in Canada','A branch computer'],2,'branch']
]

export function challenge(rows){
  return quiz.map(([id,prompt,choices,correct,access])=>{
    const row=rows.find(r=>r.id===id)
    if(row?.access!==access)throw new Error('Review the access question for '+id)
    return {row,prompt,choices,correct}
  })
}

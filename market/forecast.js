// v490. The shop rotates at UTC quarter hours. Prices use an independent stream.
const quarter=900000, slotAt=(time=Date.now())=>Math.floor(time/quarter)
function stream(seed) {
  const step=x=>BigInt.asUintN(64,x*6364136223846793005n+105n)
  let state=step(105n+BigInt(seed))
  return count=>{
    const s=state
    state=step(s)
    const r=Number(s>>59n), x=Number(BigInt.asUintN(32,((s>>18n)^s)>>27n))
    return Math.floor(((x>>>r|x<<(-r&31))>>>0)*count/4294967296)
  }
}
const decks=new Map()
function offers(slot){
 return groups.flatMap(({names,low},g)=>{
   const size=Math.floor(names.length/3),cycle=Math.floor(slot/size),key=cycle*10+g+1
   if(!decks.has(key)){
     const deck=names.slice(),pick=stream(key)
     for(let i=deck.length-1;i>0;i--){
       const j=pick(i+1)
       ;[deck[i],deck[j]]=[deck[j],deck[i]]
     }
     decks.set(key,deck)
   }
   const start=(slot%size)*3,price=stream(slot*10+g+1)
   return decks.get(key).slice(start,start+3).map(name=>({name,g,slot,price:(low+price(101))*1000}))
 })
}

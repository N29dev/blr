import {normalizeSearch as clean} from '../wiki/content.mjs';

export function makeSearch(rows){
  const index=rows.map(item=>{
    const name=clean(item.name), heading=clean(item.kind+' '+item.name+' '+(item.aliases||''));
    return {item,name,heading,text:heading+' '+clean(item.body||'')};
  });
  return input=>{
    const query=clean(input);
    if(!query)return [];
    const terms=[...new Set(query.split(' '))];
    const hits=[];
    for(const {item,name,heading,text} of index){
      if(!terms.every(t=>text.includes(t)))continue;
      let score=name===query?1000:name.startsWith(query)?600:name.includes(query)?450:0;
      if(text.includes(query))score+=60;
      for(const t of terms){
        if(name.split(' ').includes(t))score+=60;
        else if(name.includes(t))score+=35;
        else if(heading.includes(t))score+=15;
      }
      if(item.kind.startsWith('Updates ·'))score-=10;
      hits.push({item,score});
    }
    return hits.sort((a,b)=>b.score-a.score).map(x=>x.item);
  };
}

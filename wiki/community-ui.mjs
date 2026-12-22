import {COMMUNITY_NOTES} from './community-notes.mjs?v=1';
const base='https://bluelockrivals-roblox.fandom.com/wiki/';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
export function addCommunityReferences(root,route){
 const rows=COMMUNITY_NOTES[route];if(!rows?.length||root.querySelector('#community-reference'))return;
 const s=el('section',null,'wiki-details-section');s.id='community-reference';
 s.append(el('h2','Additional community notes'));
 for(const [page,title,summary,related] of rows){
  const card=el('article',null,'announcement-card');card.append(el('h3',title),el('p',summary));
  const a=el('a','Read on community wiki: '+decodeURIComponent(page).replaceAll('_',' ')+' ↗');a.href=base+page;a.target='_blank';a.rel='noopener noreferrer';card.append(a);
  if(related.length){const links=el('div',null,'announcement-links');for(const path of related){const link=el('a','Related: '+path.split('/').filter(Boolean).at(-1).replaceAll('-',' '));link.href=path;links.append(link);}card.append(links);}
  s.append(card);
 }
 root.append(s);
}

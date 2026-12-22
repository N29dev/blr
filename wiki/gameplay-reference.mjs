import {renderCurveReference} from './rare-lua-review.mjs?v=2';
import {STYLES_WIKI} from './content.mjs?v=5';
import {getStyleMeta,getStyleReactions} from './style-meta.mjs?v=1';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const link=(text,href)=>{const a=el('a',text);a.href=href;return a;};
const styleName=id=>STYLES_WIKI.find(s=>s.id===id)?.name||id;

const css=`
.wr-ref{margin:12px 0;min-width:0}
.wr-ref .wr-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.wr-ref .wr-item{padding:12px;border:1px solid #263951;background:#101b2c;border-radius:9px;min-width:0}
.wr-ref .wr-item h3{margin:0 0 6px;font-size:.96rem;color:#eef6ff;overflow-wrap:anywhere}
.wr-ref .wr-item p,.wr-ref p{font-size:.86rem;line-height:1.55;color:#c2d4e8;margin:4px 0}
.wr-ref .wr-note{color:#96adc7;font-size:.82rem}
.wr-ref a{color:#7cc4ff;text-decoration:underline;text-underline-offset:3px}
@media(max-width:620px){.wr-ref .wr-grid{grid-template-columns:1fr}}
`;

function section(root,title){
  const s=el('section',null,'wiki-details-section wr-ref');
  s.append(el('style',css),el('h2',title));
  root.append(s);
  return s;
}

export function renderStyleReference(root,id){
  if(!root||root.querySelector('.wr-ref'))return;
  const meta=getStyleMeta(id);
  const reactions=getStyleReactions(id);
  if(meta.parent&&id==='easter-kaiser'){
    const p=section(root,'Skin details');
    const note=el('p','Easter Kaiser is a limited seasonal skin for ');
    note.append(link('Kaiser','/styles/kaiser/'),document.createTextNode(' and uses the same core moveset.'));
    p.append(note);
  }
  if(reactions.length){
    const s=section(root,'Chemical reaction details');
    const grid=el('div',null,'wr-grid');
    for(const r of reactions){
      const item=el('div',null,'wr-item');
      const pair=r.partners.map(styleName).join(' × ');
      item.append(el('h3',r.name),el('p',pair+(r.cooldown?' · '+r.cooldown+' cooldown':'')),el('p',r.trigger,'wr-note'));
      grid.append(item);
    }
    s.append(grid);
  }
}

export function renderFlowReference(){/* Flow details are rendered natively on flow pages */}

export function renderMechanicsReference(root,route){
  if(!root||root.querySelector('.wr-ref'))return;
  if(route==='mechanics'){
    const s=section(root,'Ball flight & curve physics');
    const curve=el('div',null,'wr-item');
    curve.append(el('h3','Curved basic shots'),el('p','Flows like Destructive Impulses and Awakened Genius (as well as Awakened NEL Rin) add lateral spin to basic charged shots.','wr-note'),renderCurveReference());
    s.append(curve);
  }
}

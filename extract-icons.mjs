import {readFileSync,writeFileSync} from 'node:fs';
// Build-time extraction of Lucide's ISC-licensed SVG drawing data, without Vue at runtime.
const icons={};
for(const name of ['volume-2','volume-x','maximize','minimize','chevron-right','chevron-left','trophy','flag','pause','play','rotate-ccw','mountain-snow','arrow-up','arrow-down','chevrons-right','rotate-cw','home','timer','sun','moon-star','sunset','check','award','zap','sliders-horizontal']){
  const f=readFileSync(new URL('../yifang-chess/node_modules/lucide-vue-next/dist/esm/icons/'+(name==='home'?'house':name)+'.js',import.meta.url),'utf8');
  const data=f.slice(f.indexOf('[',f.indexOf('= createLucideIcon')),f.lastIndexOf(']')+1);
  if(!data)throw new Error(name);
  icons[name]=JSON.parse(data.replace(/(\w+): /g,'"$1": ')).map(([tag,attr])=>{
    delete attr.key;
    return `<${tag} ${Object.entries(attr).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`;
  }).join('');
}
writeFileSync(new URL('./icons.mjs',import.meta.url),'// Lucide contributors, ISC. See LICENSE-lucide.txt\nexport const icons='+JSON.stringify(icons,null,2)+';\n');

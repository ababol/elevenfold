// node min.mjs DIR... : whitespace and long forms out, all names stay
import {transformSync} from 'esbuild';import fs from 'fs';import path from 'path';let a=0,b=0;
const go=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())go(p);else if(/\.js$/.test(f.name)&&!/\.min\.js$/.test(f.name)){const s=fs.readFileSync(p,'utf8'),o=transformSync(s,{minifyWhitespace:true,minifySyntax:false,legalComments:'none',charset:'utf8',target:'es2022'}).code;a+=s.length;b+=o.length;fs.writeFileSync(p,o)}}};
for(const d of process.argv.slice(2))go(d);console.log(a>>10,'->',b>>10,'KB');

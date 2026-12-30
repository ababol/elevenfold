// A phone draws every model with fewer triangles. Which ones is worked out at home (tools/play.js plays the page as a phone, tools/thin.mjs writes ../thin/thin-people.js and ../thin/thin-models.js):
// for each model only the list of corners that stay. The key is made of the model's own triangles and of how it is thinned, so a changed model is simply not found and thinned on the phone as before.
import{MeshoptDecoder}from"../vendor/meshopt_decoder.module.js";import{PHONE}from"./mat.js";
const kept=new Map;export const thinStats={kept:0,made:0};
const bring=file=>file().then(async({table,data})=>{await MeshoptDecoder.ready;const t=atob(data),b=new Uint8Array(t.length);for(let i=0;i<b.length;i++)b[i]=t.charCodeAt(i);const all=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());let at=0;for(const[k,n,size,long]of table){kept.set(k,n?[n,size,all.subarray(at,at+long)]:0);at+=long||0}}).catch(e=>console.warn("Thin",e));
const needed=PHONE&&!window.THIN_REC;export const thinPeople=needed?bring(()=>import("../thin/thin-people.js")):Promise.resolve(),thinModels=needed?bring(()=>import("../thin/thin-models.js")):Promise.resolve();
const keyOf=(g,how)=>{const a=g.index.array;let h=2166136261;for(let i=0;i<a.length;i++)h=Math.imul(h^a[i],16777619);return g.attributes.position.count+"/"+a.length+"/"+(h>>>0).toString(36)+"/"+how};
/** the corners that stay, or null: all of them. work() is the slow way */
export function thin(g,how,work){const k=keyOf(g,how),q=kept.get(k);if(q===0){thinStats.kept++;return null}
if(q){const o=new Uint8Array(q[0]*q[1]);MeshoptDecoder.decodeIndexSequence(o,q[0],q[1],q[2]);thinStats.kept++;return q[1]===4?new Uint32Array(o.buffer):new Uint16Array(o.buffer)}
const r=work();thinStats.made++;window.THIN_REC?.push([k,r&&r.BYTES_PER_ELEMENT,r&&Array.from(r)]);return r}

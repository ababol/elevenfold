// node wind.js BUILD OUT WIND(1|0): 60 pictures at 60 a second in which nobody moves and the camera stands; with 0 the wind stands too. What then still changes in the field is flicker.
const {start,SCENES,write,said}=require('./repo/meadow/tools/stage.js'),[,,DIR,OUT,wind]=process.argv;
(async()=>{const {page,bad,close}=await start(DIR,'2332x1074');
  await page.evaluate(async([sc,on])=>{const {shared}=await import('/view/mat.js');if(!on)Object.defineProperty(shared.uWind,'value',{get:()=>1e-6,set(){}});await play(sc);},[SCENES.calm,+wind]);
  for(let i=0;i<60;i++)write(`${OUT}/${String(i).padStart(4,'0')}.jpg`,await page.evaluate(()=>{go(60);return document.getElementById('c').toDataURL('image/jpeg',.97)}));
  said(bad);await close();})().catch(e=>{console.error('FAILED',e.message);process.exit(1)});

'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('index.html'), src=read('scene-live.js');
const {MADO,madoX}=require('../map-light.js');
function el(){return {dataset:{},style:{},children:[],setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},append(){},after(){},replaceChildren(){}}}
const stage=el(), defs=el();stage.insertBefore=()=>{};stage.querySelector=()=>defs;
const nodes={moon:el(),tada:el(),dialog:el(),rain:el(),snow:el()};
const document={querySelector:()=>stage,createElementNS:el,createElement:el,getElementById:id=>nodes[id]};
const w={SanjoDialogue:[],SanjoMapLight:{MADO,madoX},SanjoPresentation:{scene:()=>manual,browsing:()=>true}};
const s={pose:'rest',away:{}};let manual='', period='afternoon', winter=false, life='', companion=null;
w.SanjoMountainModel={winterEvening:()=>winter};w.SanjoLifeScene={place:()=>life};w.SanjoCompanionship={current:()=>companion};
const sky=html.slice(html.indexOf('function skyPos('),html.indexOf('const aPlusPaint=paint;'));
const run=new Function('window','document','s','garden','SanjoMapLight','setTimeout','clearTimeout','skyCode','source', 
 'let next=null, frame=null;'+sky+
 'function paint(){if(next){next();next=null}frame={sun:skyPos(155,10),moon:skyPos(180,12),prior:document.querySelector().dataset.scene}};'+src+
 ';return {paint:()=>{paint();return frame},next:f=>next=f,skyPos};');
const api=run(w,document,s,()=>({period}),w.SanjoMapLight,()=>0,()=>{},sky,src);
function expected(room,az,alt){const H={veranda:[110,3,270],stream:[200,3.6,150],pines:[135,3.6,180],study:[255,3.6,90],bedroom:[255,3.6,90],robata:[212,3.6,70],shrine:[212,3.6,70]}[room];return {x:MADO.rooms.includes(room)?madoX(az):Math.max(H[2],Math.min(760,400+(az-180)*2.6)),y:Math.max(-40,H[0]-alt*H[1])}}
function check(room){const frame=api.paint();assert.deepEqual(frame.sun,expected(room,155,10));assert.deepEqual(frame.moon,expected(room,180,12));assert.equal(stage.dataset.scene,room);return frame;}
check('veranda');
for(const room of ['robata','shrine','study','stream','pines','bedroom','veranda']){const prior=stage.dataset.scene;manual=room;assert.equal(check(room).prior,prior);check(room);}
manual='';winter=true;check('robata');winter=false;life='shrine';check('shrine');life='';
api.next(()=>{s.pose='walk'});check('stream');s.pose='study';check('study');
s.pose='sleep';period='night';check('bedroom');period='afternoon';companion={room:'bedroom'};check('bedroom');companion=null;check('veranda');
s.story=true;winter=true;check('robata');winter=false;check('veranda');s.story=false;
const saved=w.SanjoSceneLive;delete w.SanjoSceneLive;assert.deepEqual(api.skyPos(155,10),expected('veranda',155,10));w.SanjoSceneLive=saved;
const sw=read('sw.js'),v=html.match(/scene-live\.js\?v=\d+/)[0];assert.ok(sw.includes(v));
console.log('scene first sky: manual, automatic and same-frame state changes');

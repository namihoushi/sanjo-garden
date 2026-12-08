// Run the actual page and assets inside opaque-origin frames. The test
// replaces the last boot step, so there's no leader, service worker or save.
(async () => {
  const game = new URL('../',location.href);
  const response = await fetch(game);
  if (!response.ok) throw Error('game '+response.status);
  const source=await response.text();
  const index=source.lastIndexOf('<script>startLeadership();');
  if(index<0)throw Error('production boot changed');
  const page=source.slice(0,index).replace(/<html lang="zh">/,'<html lang="zh"><base href="'+game.href+'">');
  const fixtures={
    veranda:['tea','flowers'],study:['jizo','reading'],stream:['stones','listen'],pines:['pine-watch','pine-watch']
  };
  const frames=[...document.querySelectorAll('iframe')];
  const picker=document.getElementById('scene');
  function show(){
    const scene=picker.value;
    const fixture=fixtures[scene] || null;
    const script=
      'const fixture='+JSON.stringify(fixture)+';const scene='+JSON.stringify(scene)+';'+
      'if(fixture){garden=()=>Env.at(Date.parse("2026-12-07T14:00:00+09:00"));s.livingHistory={actors:{"尊氏":{scene,status:"active",id:fixture[0],since:1},"直义":{scene,status:"active",id:fixture[1],since:2}},garden:{cat:{scene:"veranda",action:"near"},bird:{stage:"away"},plant:{stage:"bloom"}} ,culture:{cases:{},plum:{stage:"bloom",planted:"2026-12-01"}},traces:{jizo:1}};}'+
      'else {s.pose="sleep"; garden=()=>Env.at(Date.parse("2026-12-07T23:00:00+09:00"));}'+
      'if(scene==="three-cats"){s.livingHistory={seed:"winter"};garden=()=>Env.at(Date.parse("2026-12-01T06:30:00+09:00"));}'+
      's.scene=["",""];paint();'+
      'addEventListener("message",e=>{if(e.source!==parent || e.data!=="sanjo-test-walk" || !fixture)return;'+
      'const a=s.livingHistory.actors["尊氏"];a.scene=a.scene==="stream"?"veranda":"stream";a.id=a.scene==="stream"?"listen":"tea";paint();});';
    for(const frame of frames)frame.srcdoc=page+'<script>'+script+'<\/script></html>';
  }
  document.getElementById('walk').onclick=()=>frames.forEach(frame=>frame.contentWindow?.postMessage('sanjo-test-walk','*'));
  picker.addEventListener('change',show);
  show();
})().catch(error=>{
  const message=document.createElement('p');
  message.textContent='视口测试无法载入：'+error.message;
  document.body.prepend(message);
});

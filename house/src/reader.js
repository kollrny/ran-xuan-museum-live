export function reader(onClose){
  const dialog=document.querySelector("#reader");
  const frame=document.querySelector("#museum-frame");
  const note=document.querySelector("#reader-copy");
  const buttons=document.querySelector("#reader-actions");
  const heading=document.querySelector("#reader-title");
  let initialized=false,ready=false,pending=null,context;
  function navigate(route){
    pending=route;
    if(!initialized){
      const url=new URL("museum.html",document.baseURI);
      url.searchParams.set("inHouse","1");
      url.hash=route;
      frame.src=url.href;
      initialized=true;
    }
    if(ready)send();
    frame.hidden=false;
  }
  function send(){
    frame.contentWindow.postMessage({channel:"rx-cottage",route:pending},location.origin);
    pending=null;
  }
  function tone(notes){
    context??=new AudioContext();
    context.resume();
    const start=context.currentTime+.04;
    for(let i=0;i<notes.length;i++){
      const [pitch,seconds]=notes[i];
      const voice=context.createOscillator(),envelope=context.createGain(),at=start+i*.29;
      voice.type="sine";voice.frequency.value=pitch;
      envelope.gain.setValueAtTime(.0001,at);
      envelope.gain.exponentialRampToValueAtTime(.15,at+.027);
      envelope.gain.exponentialRampToValueAtTime(.0001,at+seconds);
      voice.connect(envelope).connect(context.destination);
      voice.start(at);voice.stop(at+seconds+.02);
    }
  }
  window.addEventListener("message",(event)=>{
    if(event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.channel!=="rx-museum")return;
    if(event.data.type==="ready"){ready=true;if(pending)send();}
    if(event.data.type==="close"&&dialog.open)dialog.close();
  });
  dialog.addEventListener("close",()=>{
    if(context?.state==="running")context.suspend();
    onClose();
  });
  function open(object){
    if(dialog.open)return;
    heading.textContent=object.name;
    frame.hidden=!object.links?.length;
    note.hidden=!object.description;
    note.textContent=object.description??"";
    dialog.classList.toggle("inspect",frame.hidden);
    buttons.replaceChildren();
    for(const link of object.links??[]){
      const button=document.createElement("button");
      button.type="button";button.textContent=link.title;
      button.onclick=()=>navigate(link.route);
      buttons.append(button);
    }
    if(object.sound||object.beat){
      const button=document.createElement("button");
      button.type="button";button.textContent=object.beat?"试听三拍":"试听琴键";
      button.onclick=()=>tone(object.beat?[[660,.10],[440,.10],[440,.10]]:[[261.63,.37],[329.63,.39],[392,.44],[523.25,.52]]);
      buttons.append(button);
    }
    buttons.hidden=!buttons.children.length;
    if(object.links?.length)navigate(object.links[0].route);
    dialog.showModal();
  }
  return {open,isOpen:()=>dialog.open};
}

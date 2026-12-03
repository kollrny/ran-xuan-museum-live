// Keeps the HTML route usable even if modules, WebGL or a model cannot load.
(() => {
  const world=document.querySelector("#world");
  const message=document.querySelector("#load-message");
  const retry=document.querySelector("#retry");
  retry.addEventListener("click",()=>location.reload());
  const show=(text,canRetry=false)=>{
    if(world.dataset.ready==="true")return;
    message.textContent=text;
    retry.hidden=!canRetry;
  };
  setTimeout(()=>show("小屋资源加载较慢。你可以先打开网页版收藏馆。",true),7500);
  setTimeout(()=>show("3D 暂时未能打开。可以使用网页版收藏馆，或重试 3D。",true),23000);
  document.querySelector('script[data-house-module]').addEventListener("error",()=>show("此浏览器暂时无法启动 3D。可以直接打开网页版收藏馆。",true));
})();

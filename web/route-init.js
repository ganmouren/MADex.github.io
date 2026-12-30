// Run before requesting the catalogue. Preserve fragments only for the editor,
// offline ZIPs and real document anchors such as /about#feedback.
(() => {
  if(location.protocol==='file:'||/^\/manage\/?$/.test(location.pathname))return;
  const base=document.querySelector('base');
  if(base)base.href=base.href;
  const root=base?new URL(base.href).pathname:'/';
  if(!location.pathname.startsWith(root))return;
  let path=location.pathname.slice(root.length).replace(/(^|\/)index\.html$/,'').replace(/\/+$/,'');
  path=path.replace(/^(about|resources)\.html$/,'$1');
  if(path==='works')path='';
  let hash=location.hash;
  if(/^(?:#works|#authors?|#orgs?|#events?)(?:\/|$)/.test(hash)){
    const [kind,id]=hash.slice(1).split('/');
    if(id)window.MAD_BOOKMARK=hash.slice(1);
    path=kind==='works'?'':kind.replace(/s?$/,'s');
    hash='';
  }
  const url=root+path+location.search+hash;
  if(url!==location.pathname+location.search+location.hash)history.replaceState(null,'',url);
})();
// Start only this profile's external viewer while the catalogue is loading.
// The frame stays isolated. The site never needs to give it microphone or camera access.
window.madexStage=()=>{
  let dock=document.querySelector('.anon-dock');
  if(dock)return dock;
  dock=document.querySelector('.anon-parked');
  if(dock){clearTimeout(dock.expiry);dock.className='anon-dock';return dock}
  dock=document.createElement('aside');
  dock.className='anon-dock';
  dock.setAttribute('aria-label','千早爱音 · Live2D');
  const stage=document.createElement('iframe');
  stage.title='千早爱音 · 醒来时的哈欠时光';
  stage.setAttribute('sandbox','allow-scripts');
  stage.setAttribute('allow',"camera 'none'; microphone 'none'; autoplay 'none'; geolocation 'none'");
  stage.referrerPolicy='no-referrer';stage.tabIndex=-1;
  stage.src=new URL('anon-viewer.html?v=30.3',document.querySelector('base')?.href||location.origin+'/').href;
  dock.appendChild(stage);document.body.appendChild(dock);
  return dock;
};
if(/^https?:$/.test(location.protocol)&&/\/authors\/90623254(?:\/|$)/.test(location.pathname)){
  const startFrame=()=>{
    if(!document.body)return false;
    if(/\/authors\/90623254(?:\/|$)/.test(location.pathname))window.madexStage();
    return true;
  };
  if(!startFrame()){
    const observer=new MutationObserver(()=>{if(startFrame())observer.disconnect()});
    observer.observe(document.documentElement,{childList:true});
  }
}

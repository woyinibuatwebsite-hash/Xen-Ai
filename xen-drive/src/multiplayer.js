// Automatic shared-world multiplayer: no room codes or manual joining.
// Casual client-authoritative car positions via Supabase Realtime.
const URL='https://pzhexeuukfrighqclwgx.supabase.co'
const KEY='sb_publishable_t_7yyQIsxcmeM8UH71pAKg_mNA5naaB'
// Public multiplayer does not depend on Xen AI login session.
export function multiplayer(game,toast){
  const peers=new Map()
  const self=(globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2))
  let client,channel,ready=false,playing=false,connected=false,last=0,retryAt=0,connecting=false,watchdog=0
  const css=document.createElement('style')
  css.textContent='#xenMultiBtn,#xenMultiHudBtn{border:1px solid #55d5e9;background:#102b3b;color:#d4faff;border-radius:12px;padding:9px 11px;font:700 12px system-ui}';
  document.head.append(css)
  const button=document.createElement('button')
  button.id='xenMultiBtn';button.type='button';button.textContent='🌐 ONLINE · 0'
  document.querySelector('#home header .row')?.prepend(button)
  const hud=button.cloneNode(true);hud.id='xenMultiHudBtn'
  document.querySelector('#tools .row')?.prepend(hud)
  function update(){
    const label=connected?'🌐 ONLINE · '+(peers.size+1):connecting?'🌐 MENGHUBUNGKAN':'🌐 OFFLINE'
    button.textContent=hud.textContent=label
    button.title=hud.title=connected?'Semua pemain otomatis masuk dunia Sagara yang sama.':'Koneksi multiplayer sedang tidak tersedia.'
  }
  button.onclick=hud.onclick=()=>toast(connected?'Online: '+(peers.size+1)+' pemain di Sagara':'Multiplayer '+(connecting?'sedang menghubungkan':'belum tersambung'))
  function carState(){const p=game.p,a=game.current();return {id:self,x:p.x,z:p.z,h:p.h,yaw:p.yaw,style:game.carId,color:a.color}}
  function receive(payload){
    if(!payload||payload.id===self||!Number.isFinite(payload.x)||!Number.isFinite(payload.z)||!Number.isFinite(payload.yaw))return
    if(Math.abs(payload.x)>10000||Math.abs(payload.z)>10000)return
    peers.set(payload.id,{x:payload.x,z:payload.z,h:Number(payload.h)||0,yaw:payload.yaw,style:Math.max(0,Math.min(5,Number(payload.style)||0)),color:Math.max(0,Math.min(7,Number(payload.color)||0)),seen:performance.now()})
  }
  async function connect(){
    if(!ready||!playing||channel||connecting)return
    connecting=true;update()
    try{
      const next=client.channel('xen-drive-global-sagara-v1',{config:{broadcast:{self:false},presence:{key:self}}})
      channel=next
      next.on('broadcast',{event:'car'},({payload})=>receive(payload)).on('presence',{event:'sync'},()=>{
        const present=new Set(Object.keys(next.presenceState()))
        for(const [id,entries] of Object.entries(next.presenceState()))if(id!==self&&entries?.[0]?.car)receive(entries[0].car)
        for(const id of peers.keys())if(!present.has(id))peers.delete(id)
        update()
      }).subscribe(async state=>{
        if(channel!==next)return
        if(state==='SUBSCRIBED'){
          connected=true;connecting=false;retryAt=0
          await next.track({car:carState()})
          update()
        }else if(state==='CHANNEL_ERROR'||state==='TIMED_OUT'||state==='CLOSED'){
          connected=false;connecting=false;retryAt=performance.now()+5000
          channel=null;peers.clear();update()
          clearTimeout(watchdog)
          client.removeChannel(next).catch(()=>{})
        }
      })
      watchdog=setTimeout(()=>{if(channel===next&&!connected){channel=null;connecting=false;retryAt=performance.now()+5000;client.removeChannel(next).catch(()=>{});update()}},12000)
    }catch(e){connecting=false;connected=false;retryAt=performance.now()+5000;channel=null;update();console.warn('Multiplayer connection',e)}
  }
  function start(){playing=true;connect()}
  function tick(){
    if(!playing)return
    const now=performance.now()
    if(!channel && now>=retryAt)connect()
    if(!connected||now-last<110)return
    last=now
    for(const [id,p] of peers)if(now-p.seen>12000)peers.delete(id)
    const car=carState()
    channel.send({type:'broadcast',event:'car',payload:car})
    if(Math.floor(now/1800)!==Math.floor((now-110)/1800))channel.track({car}).catch(()=>{})
    update()
  }
  async function init(){
    try{
      if(!window.supabase)await new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src='../vendor/supabase.js'
        script.onload=resolve;script.onerror=reject;document.head.append(script)
      })
      client=window.supabase.createClient(URL,KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},realtime:{params:{eventsPerSecond:10}}})
      ready=true;if(playing)connect();update()
    }catch(e){console.warn('Realtime unavailable',e);update()}
  }
  init()
  window.addEventListener('pagehide',()=>{if(channel)client?.removeChannel(channel)})
  return {peers,tick,start}
}

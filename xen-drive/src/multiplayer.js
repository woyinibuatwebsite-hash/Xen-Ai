// Supabase Realtime multiplayer: room-based, client-authoritative casual driving.
const URL='https://pzhexeuukfrighqclwgx.supabase.co'
const KEY='sb_publishable_t_7yyQIsxcmeM8UH71pAKg_mNA5naaB'
const STORAGE='sb-pzhexeuukfrighqclwgx-auth-token'
export function multiplayer(game, toast) {
  const peers=new Map()
  let client,channel,room='',self='',last=0,ready=false
  const css=document.createElement('style')
  css.textContent=`
  #xenMultiBtn{border:1px solid #55d5e9;background:#102b3b;color:#d4faff;border-radius:12px;padding:10px 12px;font:700 13px system-ui;cursor:pointer}
  #xenMultiDialog[hidden]{display:none!important}
  #xenMultiDialog{position:fixed;inset:0;z-index:100000;background:#08091bdc;display:grid;place-items:center;padding:16px}
  #xenMultiCard{width:min(430px,100%);background:#14182e;color:#fff;border:1px solid #476d88;border-radius:18px;padding:20px;font:14px system-ui}
  #xenMultiCard h2{margin:0 0 12px;font-size:21px}#xenMultiCard p{line-height:1.5;color:#c7d5e2}
  #xenMultiCard input{width:100%;box-sizing:border-box;padding:12px;background:#0d1020;border:1px solid #50617a;border-radius:10px;color:#fff;text-transform:uppercase}
  #xenMultiCard button{padding:11px 13px;margin:5px 4px 0 0;background:#263a5a;color:white;border:1px solid #6586ac;border-radius:10px;font-weight:700}
  #xenMultiCard button:disabled{opacity:.5}
  `
  document.head.append(css)
  const button=document.createElement('button')
  button.id='xenMultiBtn';button.type='button';button.textContent='🌐 MULTIPLAYER'
  document.querySelector('#home header .row')?.prepend(button)
  const hud=button.cloneNode(true);hud.id='xenMultiHudBtn'
  document.querySelector('#tools .row')?.prepend(hud)
  const dialog=document.createElement('div');dialog.id='xenMultiDialog';dialog.hidden=true
  dialog.innerHTML='<section id="xenMultiCard" role="dialog" aria-modal="true" aria-label="Multiplayer"><h2>🌐 XEN DRIVE ONLINE</h2><p id="xenMultiStatus">Masuk akun Xen AI untuk bermain bersama.</p><label>Kode room<input id="xenMultiRoom" maxlength="12" value="SAGARA" autocomplete="off" placeholder="SAGARA"></label><div><button id="xenMultiJoin">Gabung Room</button><button id="xenMultiLeave">Keluar Room</button><button id="xenMultiClose">Tutup</button></div><p id="xenMultiPlayers"></p></section>'
  document.body.append(dialog)
  const el=id=>dialog.querySelector('#'+id)
  button.onclick=hud.onclick=()=>{dialog.hidden=false;update()}
  el('xenMultiClose').onclick=()=>dialog.hidden=true
  dialog.onclick=e=>{if(e.target===dialog)dialog.hidden=true}
  const status=msg=>el('xenMultiStatus').textContent=msg
  function update(){
    el('xenMultiLeave').disabled=!room
    el('xenMultiJoin').disabled=!ready
    el('xenMultiPlayers').textContent=room?'Room '+room+' · '+(peers.size+1)+' pemain online':'Belum masuk room'
    button.textContent=hud.textContent=room?'🌐 '+(peers.size+1)+' ONLINE':'🌐 MULTIPLAYER'
  }
  async function leave(){
    const old=channel;channel=null;room='';peers.clear()
    if(old && client)await client.removeChannel(old)
    status('Keluar room.');update()
  }
  async function join(){
    if(!client){status('Koneksi Supabase belum tersedia.');return}
    const {data,error}=await client.auth.getUser()
    if(error || !data?.user?.id){status('Login ke Xen AI dahulu, lalu kembali ke game.');return}
    const code=el('xenMultiRoom').value.trim().toUpperCase()
    if(!/^[A-Z0-9_-]{3,12}$/.test(code)){status('Kode room harus 3–12 huruf/angka.');return}
    await leave()
    room=code;self=data.user.id
    const next=client.channel('xen-drive-room-'+code,{config:{broadcast:{self:false},presence:{key:self}}})
    channel=next
    next.on('broadcast',{event:'car'},({payload})=>{
      if(!payload || payload.id===self || !Number.isFinite(payload.x) || !Number.isFinite(payload.z) || !Number.isFinite(payload.yaw))return
      if(Math.abs(payload.x)>10000 || Math.abs(payload.z)>10000)return
      peers.set(payload.id,{x:payload.x,z:payload.z,h:Number(payload.h)||0,yaw:payload.yaw,style:Math.max(0,Math.min(5,Number(payload.style)||0)),color:Math.max(0,Math.min(7,Number(payload.color)||0)),seen:performance.now()})
    }).on('presence',{event:'sync'},()=>{
      const present=new Set(Object.keys(next.presenceState()))
      for(const id of peers.keys())if(!present.has(id))peers.delete(id)
      update()
    }).subscribe(async state=>{
      if(channel!==next)return
      if(state==='SUBSCRIBED'){
        await next.track({joined:Date.now()})
        status('Terhubung ke room '+code+'. Mulai berkendara untuk bertemu pemain lain.')
        update();toast('Multiplayer: room '+code+' aktif')
      }else if(state==='CHANNEL_ERROR'||state==='TIMED_OUT'){
        status('Koneksi room gagal. Coba lagi.');await leave()
      }
    })
    status('Menghubungkan ke '+code+'...');update()
  }
  el('xenMultiJoin').onclick=join
  el('xenMultiLeave').onclick=leave
  function tick(){
    if(!channel || !room)return
    const now=performance.now()
    for(const [id,p] of peers)if(now-p.seen>12000)peers.delete(id)
    if(now-last<110)return
    last=now
    const p=game.p,a=game.current()
    channel.send({type:'broadcast',event:'car',payload:{id:self,x:p.x,z:p.z,h:p.h,yaw:p.yaw,style:game.carId,color:a.color}})
    update()
  }
  async function init(){
    try{
      if(!window.supabase)await new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src='../vendor/supabase.js'
        script.onload=resolve;script.onerror=reject;document.head.append(script)
      })
      client=window.supabase.createClient(URL,KEY,{auth:{storageKey:STORAGE,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})
      ready=true;update()
      client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT')leave()})
    }catch(e){status('Supabase tidak tersedia.');console.warn(e)}
  }
  init()
  window.addEventListener('pagehide',()=>{if(channel)client?.removeChannel(channel)})
  return {peers,tick}
}

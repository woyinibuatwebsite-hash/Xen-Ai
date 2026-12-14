(() => {
  const audio=document.getElementById("xinMusic");
  if(!audio)return;
  const $=id=>document.getElementById(id);
  const tracks=[
    {title:"About You",artist:"THE 1975",type:"audio",src:"assets/about-you.mp3?v=20261214-2"},
    {title:"Eeea Dia",artist:"XIN PLAYLIST",type:"audio",src:"assets/eeea-dia.mp3"},
    {title:"Somebody Else",artist:"THE 1975",type:"youtube",id:"Bimd2nZirT4"},
    {title:"Sweater Weather",artist:"THE NEIGHBOURHOOD",type:"youtube",id:"GCdwKhTtNNw"},
    {title:"Daddy Issues",artist:"THE NEIGHBOURHOOD",type:"youtube",id:"_lMlsPQJs6U"},
    {title:"Reflections",artist:"THE NEIGHBOURHOOD",type:"youtube",id:"x47TgeRJtH0"},
    {title:"Softcore",artist:"THE NEIGHBOURHOOD",type:"youtube",id:"ggG9ySCChYw"},
    {title:"The Beach",artist:"THE NEIGHBOURHOOD",type:"youtube",id:"DujKJ1OaLQE"},
    {title:"Compass",artist:"THE NEIGHBOURHOOD",type:"youtube",id:"j56dEcq7ryo"},
    {title:"Nervous",artist:"THE NEIGHBOURHOOD",type:"youtube",id:"XTDH7gSqwiQ"}
  ];
  let current=0,seeking=false,ytPlayer=null,ytReady=false,pendingAutoplay=false;
  const topPlay=$("musicToggle"),topStop=$("musicStop"),trackSelect=$("musicTrackSelect");
  const play=$("xinMusicPlay"),prev=$("xinMusicPrev"),next=$("xinMusicNext"),seek=$("xinMusicSeek"),volume=$("xinMusicVolume");
  const ytWrap=$("xinYoutubePlayerWrap");
  const time=n=>{if(!Number.isFinite(n))return"0:00";const m=Math.floor(n/60),s=Math.floor(n%60);return m+":"+String(s).padStart(2,"0")};
  const isYoutube=()=>tracks[current].type==="youtube";
  function sync(){
    let active=isYoutube()?!!(ytPlayer&&ytPlayer.getPlayerState&&ytPlayer.getPlayerState()===1):!audio.paused;
    if(topPlay){topPlay.textContent=active?"Ⅱ PAUSE":"▶ PLAY";topPlay.classList.toggle("is-playing",active)}
    if(play){play.textContent=active?"Ⅱ":"▶";play.setAttribute("aria-label",active?"Pause music":"Play music")}
    if($("xinMusicState"))$("xinMusicState").textContent=active?"PLAYING":"PAUSED";
  }
  function ensureYoutube(){
    if(ytPlayer||!window.YT||!window.YT.Player)return;
    ytPlayer=new YT.Player("xinYoutubePlayer",{
      width:"560",height:"315",videoId:tracks[current].type==="youtube"?tracks[current].id:undefined,
      playerVars:{playsinline:1,rel:0},
      events:{
        onReady:()=>{ytReady=true;if(isYoutube()){ytPlayer.cueVideoById(tracks[current].id);if(pendingAutoplay){pendingAutoplay=false;ytPlayer.playVideo()}}sync()},
        onStateChange:event=>{sync();if(event.data===YT.PlayerState.ENDED)change(1)}
      }
    });
  }
  window.onYouTubeIframeAPIReady=ensureYoutube;
  function load(index,autoplay=false){
    current=(index+tracks.length)%tracks.length;
    const track=tracks[current];
    if(trackSelect)trackSelect.value=String(current);
    $("xinMusicTitle").textContent=track.title;
    $("xinMusicArtist").textContent=track.artist;
    if(seek)seek.value=0;
    if($("xinMusicCurrent"))$("xinMusicCurrent").textContent="0:00";
    if($("xinMusicDuration"))$("xinMusicDuration").textContent="0:00";
    if(track.type==="audio"){
      pendingAutoplay=false;
      if(ytPlayer&&ytReady)ytPlayer.pauseVideo();
      if(ytWrap)ytWrap.hidden=true;
      audio.src=track.src;audio.load();
      if(autoplay)audio.play().catch(()=>sync());
    }else{
      audio.pause();
      if(ytWrap)ytWrap.hidden=false;
      if(!ytPlayer)ensureYoutube();
      if(ytPlayer&&ytReady){
        if(autoplay)ytPlayer.loadVideoById(track.id);
        else ytPlayer.cueVideoById(track.id);
      }else pendingAutoplay=autoplay;
    }
    sync();
  }
  async function toggle(){
    if(isYoutube()){
      if(!ytPlayer||!ytReady){pendingAutoplay=true;ensureYoutube();return}
      const state=ytPlayer.getPlayerState();
      if(state===1)ytPlayer.pauseVideo();else ytPlayer.playVideo();
    }else if(audio.paused){try{await audio.play()}catch(e){console.error("Music playback failed:",e)}}else audio.pause();
    sync();
  }
  function change(delta){load(current+delta,true)}
  [topPlay,play].filter(Boolean).forEach(b=>b.addEventListener("click",toggle));
  if(prev)prev.addEventListener("click",()=>change(-1));
  if(next)next.addEventListener("click",()=>change(1));
  if(trackSelect)trackSelect.addEventListener("change",()=>load(Number(trackSelect.value),true));
  if(topStop)topStop.addEventListener("click",()=>{if(isYoutube()&&ytPlayer&&ytReady)ytPlayer.stopVideo();else{audio.pause();audio.currentTime=0}sync()});
  if(seek)seek.addEventListener("input",()=>{seeking=true;if(!isYoutube()&&Number.isFinite(audio.duration))audio.currentTime=(Number(seek.value)/1000)*audio.duration;seeking=false});
  if(volume)volume.addEventListener("input",()=>{const v=Number(volume.value)/100;audio.volume=v;if(ytPlayer&&ytReady)ytPlayer.setVolume(Math.round(v*100))});
  audio.volume=.5;
  audio.addEventListener("loadedmetadata",()=>{if($("xinMusicDuration")&&!isYoutube())$("xinMusicDuration").textContent=time(audio.duration)});
  audio.addEventListener("timeupdate",()=>{if(!seeking&&!isYoutube()){if(seek&&Number.isFinite(audio.duration)&&audio.duration>0)seek.value=String(Math.round(audio.currentTime/audio.duration*1000));if($("xinMusicCurrent"))$("xinMusicCurrent").textContent=time(audio.currentTime)}});
  audio.addEventListener("play",sync);audio.addEventListener("pause",sync);audio.addEventListener("ended",()=>change(1));
  load(0,false);
})();
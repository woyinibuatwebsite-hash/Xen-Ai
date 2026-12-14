(() => {
  const audio=document.getElementById("xinMusic");
  if(!audio)return;
  const $=id=>document.getElementById(id);
  const tracks=[
    {title:"About You",artist:"THE 1975",src:"assets/about-you.mp3?v=20261214-2"},
    {title:"Eeea Dia",artist:"XIN PLAYLIST",src:"assets/eeea-dia.mp3"}
  ];
  let current=0,seeking=false;
  const topPlay=$("musicToggle"),topStop=$("musicStop"),trackSelect=$("musicTrackSelect");
  const play=$("xinMusicPlay"),prev=$("xinMusicPrev"),next=$("xinMusicNext"),seek=$("xinMusicSeek"),volume=$("xinMusicVolume");
  const time=n=>{if(!Number.isFinite(n))return"0:00";const m=Math.floor(n/60),s=Math.floor(n%60);return m+":"+String(s).padStart(2,"0")};
  function sync(){
    const active=!audio.paused;
    if(topPlay){topPlay.textContent=active?"Ⅱ PAUSE":"▶ PLAY";topPlay.classList.toggle("is-playing",active)}
    if(play){play.textContent=active?"Ⅱ":"▶";play.setAttribute("aria-label",active?"Pause music":"Play music")}
    if($("xinMusicState"))$("xinMusicState").textContent=active?"PLAYING":"PAUSED";
  }
  function load(index,autoplay=false){
    current=(index+tracks.length)%tracks.length;
    const track=tracks[current];
    if(trackSelect)trackSelect.value=String(current);
    $("xinMusicTitle").textContent=track.title;$("xinMusicArtist").textContent=track.artist;
    audio.src=track.src;audio.load();
    if(seek)seek.value=0;
    if($("xinMusicCurrent"))$("xinMusicCurrent").textContent="0:00";
    if($("xinMusicDuration"))$("xinMusicDuration").textContent="0:00";
    if(autoplay)audio.play().catch(()=>sync());
    sync();
  }
  async function toggle(){if(audio.paused){try{await audio.play()}catch(e){console.error("Music playback failed:",e)}}else audio.pause();sync()}
  function change(delta){load(current+delta,true)}
  [topPlay,play].filter(Boolean).forEach(b=>b.addEventListener("click",toggle));
  [prev].filter(Boolean).forEach(b=>b.addEventListener("click",()=>change(-1)));
  [next].filter(Boolean).forEach(b=>b.addEventListener("click",()=>change(1)));
  if(trackSelect)trackSelect.addEventListener("change",()=>load(Number(trackSelect.value),true));
  if(topStop)topStop.addEventListener("click",()=>{audio.pause();audio.currentTime=0;sync()});
  if(seek)seek.addEventListener("input",()=>{seeking=true;if(Number.isFinite(audio.duration))audio.currentTime=(Number(seek.value)/1000)*audio.duration;seeking=false});
  if(volume)volume.addEventListener("input",()=>audio.volume=Number(volume.value)/100);
  audio.volume=.5;
  audio.addEventListener("loadedmetadata",()=>{if($("xinMusicDuration"))$("xinMusicDuration").textContent=time(audio.duration)});
  audio.addEventListener("timeupdate",()=>{if(!seeking){if(seek&&Number.isFinite(audio.duration)&&audio.duration>0)seek.value=String(Math.round(audio.currentTime/audio.duration*1000));if($("xinMusicCurrent"))$("xinMusicCurrent").textContent=time(audio.currentTime)}});
  audio.addEventListener("play",sync);audio.addEventListener("pause",sync);audio.addEventListener("ended",()=>change(1));
  load(0,false);
})();
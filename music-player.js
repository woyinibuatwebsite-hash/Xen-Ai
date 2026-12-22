(() => {
  const audio = document.getElementById("xinMusic");
  if (!audio) return;
  const $ = (id) => document.getElementById(id);
  const tracks = [
    { title: "EEEA", artist: "DIA", type: "audio", src: "assets/eeea-dia.mp3" },
    { title: "ABOUT YOU", artist: "THE 1975", type: "audio", src: "assets/about-you.mp3?v=20261214-2" },
    { title: "DOA", artist: "K3BI", type: "youtube", id: "nr54tcuycZU" },
    { title: "AMNESIA", artist: "AL GHAZALI", type: "youtube", id: "Fo9o_2InL4A" },
    { title: "WISH YOU WERE HERE", artist: "NECK DEEP", type: "youtube", id: "VyPwEZTIpVc" },
    { title: "DECEMBER", artist: "NECK DEEP", type: "youtube", id: "8NnQs3EtoqU" },
    { title: "JADIKAN AKU YANG KEDUA", artist: "ASTRID", type: "youtube", id: "pA_PkrSni7Y" },
    { title: "THE ONE THAT GOT AWAY", artist: "KATY PERRY", type: "youtube", id: "Ahha3Cqe_fk" },
    { title: "THAT SHOULD BE ME", artist: "JUSTIN BIEBER", type: "youtube", id: "2Xulk9Ahqmc" },
    { title: "HOPE", artist: "XXXTENTACION", type: "youtube", id: "KyAcMpQUY5s" },
  ];
  let current = 0,
    seeking = false,
    ytPlayer = null,
    ytReady = false,
    pendingAutoplay = false;
  const topPlay = $("musicToggle"),
    topStop = $("musicStop"),
    trackSelect = $("musicTrackSelect");
  const play = $("xinMusicPlay"),
    prev = $("xinMusicPrev"),
    next = $("xinMusicNext"),
    seek = $("xinMusicSeek"),
    volume = $("xinMusicVolume");
  const ytWrap = $("xinYoutubePlayerWrap");
  const time = (n) => {
    if (!Number.isFinite(n)) return "0:00";
    const m = Math.floor(n / 60),
      s = Math.floor(n % 60);
    return m + ":" + String(s).padStart(2, "0");
  };
  const isYoutube = () => tracks[current].type === "youtube";
  function sync() {
    let active = isYoutube()
      ? !!(ytPlayer && ytPlayer.getPlayerState && ytPlayer.getPlayerState() === 1)
      : !audio.paused;
    $("musicPanelOpen").classList.toggle("playing", active);
    $("musicPanelOpen").setAttribute("aria-label", "Musik · " + tracks[current].title + (active ? " diputar" : " dijeda"));
    if (topPlay) {
      topPlay.textContent = active ? "Ⅱ PAUSE" : "▶ PLAY";
      topPlay.classList.toggle("is-playing", active);
    }
    if (play) {
      play.textContent = active ? "Ⅱ" : "▶";
      play.setAttribute("aria-label", active ? "Pause music" : "Play music");
    }
    if ($("xinMusicState")) $("xinMusicState").textContent = active ? "PLAYING" : "PAUSED";
  }
  function ensureYoutube() {
    if (ytPlayer || !isYoutube()) return;
    if (!window.YT?.Player) {
      if (!$("yt-sdk")) {
        const tag = document.createElement("script");
        tag.id = "yt-sdk";
        tag.src = "https://www.youtube.com/iframe_api";
        tag.onerror = () => {
          tag.remove();
          $("musicStatus").textContent = "YouTube belum bisa dimuat. Tekan putar untuk coba lagi.";
        };
        document.head.appendChild(tag);
      }
      return;
    }
    ytPlayer = new YT.Player("xinYoutubePlayer", {
      width: "560",
      height: "315",
      videoId: tracks[current].type === "youtube" ? tracks[current].id : undefined,
      playerVars: { playsinline: 1, rel: 0 },
      events: {
        onError: () => {
          if (!isYoutube()) return;
          $("musicStatus").textContent = "Lagu tidak bisa diputar di sini. Pilih lagu lain.";
        },
        onReady: () => {
          ytReady = true;
          ytPlayer.setVolume(Number(volume.value));
          if (isYoutube()) {
            ytPlayer.cueVideoById(tracks[current].id);
            if (pendingAutoplay) {
              pendingAutoplay = false;
              ytPlayer.playVideo();
            }
          }
          sync();
        },
        onStateChange: (event) => {
          sync();
          if (isYoutube() && event.data === YT.PlayerState.ENDED) change(1);
        },
      },
    });
  }
  window.onYouTubeIframeAPIReady = ensureYoutube;
  function load(index, autoplay = false) {
    current = (index + tracks.length) % tracks.length;
    const track = tracks[current];
    $("musicStatus").textContent = "";
    if (trackSelect) trackSelect.value = String(current);
    $("xinMusicTitle").textContent = track.title;
    $("xinMusicArtist").textContent = track.artist;
    if (seek) seek.value = 0;
    if ($("xinMusicCurrent")) $("xinMusicCurrent").textContent = "0:00";
    if ($("xinMusicDuration")) $("xinMusicDuration").textContent = "0:00";
    if (track.type === "search") {
      pendingAutoplay = false;
      audio.pause();
      if (ytPlayer && ytReady) ytPlayer.pauseVideo();
      if (ytWrap) ytWrap.hidden = true;
      $("musicStatus").textContent = "Lagu ini belum tersedia untuk diputar di dalam Xen AI.";
    } else if (track.type === "audio") {
      pendingAutoplay = false;
      if (ytPlayer && ytReady) ytPlayer.pauseVideo();
      if (ytWrap) ytWrap.hidden = true;
      audio.preload = "none";
      audio.src = track.src;
      if (autoplay) audio.play().catch(() => {
        if (track === tracks[current]) $("musicStatus").textContent = "Musik belum bisa diputar. Coba tekan putar lagi.";
        sync();
      });
    } else {
      audio.pause();
      if (ytWrap) ytWrap.hidden = false;
      if (!ytPlayer) ensureYoutube();
      if (ytPlayer && ytReady) {
        if (autoplay) ytPlayer.loadVideoById(track.id);
        else ytPlayer.cueVideoById(track.id);
      } else pendingAutoplay = autoplay;
    }
    sync();
  }
  async function toggle() {
    if (tracks[current].type === "search") {
      $("musicStatus").textContent = "Lagu ini belum tersedia di pemutar Xen AI. Pilih lagu lain.";
    } else if (isYoutube()) {
      if (!ytPlayer || !ytReady) {
        pendingAutoplay = true;
        ensureYoutube();
        return;
      }
      const state = ytPlayer.getPlayerState();
      if (state === 1) ytPlayer.pauseVideo();
      else ytPlayer.playVideo();
    } else if (audio.paused) {
      try {
        await audio.play();
      } catch (e) {
        $("musicStatus").textContent = "Gagal memutar musik. Coba lagi.";
      }
    } else audio.pause();
    sync();
  }
  function change(delta) {
    load(current + delta, true);
  }
  [topPlay, play].filter(Boolean).forEach((b) => b.addEventListener("click", toggle));
  if (prev) prev.addEventListener("click", () => change(-1));
  if (next) next.addEventListener("click", () => change(1));
  if (trackSelect) trackSelect.addEventListener("change", () => load(Number(trackSelect.value), true));
  if (topStop)
    topStop.addEventListener("click", () => {
      pendingAutoplay = false;
      if (isYoutube() && ytReady) ytPlayer.stopVideo();
      else {
        audio.pause();
        audio.currentTime = 0;
      }
      seek.value = 0;
      $("xinMusicCurrent").textContent = "0:00";
      sync();
    });
  if (seek)
    seek.addEventListener("input", () => {
      seeking = true;
      if (isYoutube() && ytReady) ytPlayer.seekTo((ytPlayer.getDuration() * Number(seek.value)) / 1000, true);
      if (!isYoutube() && Number.isFinite(audio.duration))
        audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
      seeking = false;
    });
  if (volume)
    volume.addEventListener("input", () => {
      const v = Number(volume.value) / 100;
      audio.volume = v;
      try {localStorage.setItem("xen:volume",volume.value);} catch {}
      if (ytPlayer && ytReady) ytPlayer.setVolume(Math.round(v * 100));
    });
  try {
    const saved = localStorage.getItem("xen:volume");
    if (saved !== null && Number.isFinite(Number(saved))) volume.value = saved;
  } catch {}
  audio.volume = Number(volume.value) / 100;
  audio.addEventListener("error", () => {
    if (!isYoutube()) $("musicStatus").textContent = "Audio tidak tersedia. Coba lagu lain.";
    sync();
  });
  audio.addEventListener("loadedmetadata", () => {
    if ($("xinMusicDuration") && !isYoutube()) $("xinMusicDuration").textContent = time(audio.duration);
  });
  audio.addEventListener("timeupdate", () => {
    if (!seeking && !isYoutube()) {
      if (seek && Number.isFinite(audio.duration) && audio.duration > 0)
        seek.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
      if ($("xinMusicCurrent")) $("xinMusicCurrent").textContent = time(audio.currentTime);
    }
  });
  audio.addEventListener("play", sync);
  audio.addEventListener("pause", sync);
  audio.addEventListener("ended", () => change(1));
  setInterval(() => {
    if (document.hidden || !isYoutube() || !ytReady || seeking || $("musicPanel").hidden) return;
    const at = ytPlayer.getCurrentTime(),
      duration = ytPlayer.getDuration();
    if (duration) seek.value = (1000 * at) / duration;
    $("xinMusicCurrent").textContent = time(at);
    $("xinMusicDuration").textContent = time(duration);
  }, 500);
  load(0, false);
})();

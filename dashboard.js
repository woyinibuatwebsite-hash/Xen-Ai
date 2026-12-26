(() => {
  const client = window.supabaseClient;
  const $ = (id) => document.getElementById(id);
  const notifyButton = $("xinNotifyButton");
  const notifyPanel = $("xinNotifyPanel");
  const notifyList = $("xinNotifyList");
  const notifyBadge = $("xinNotifyBadge");
  const noticeKey = "xin-notifications-v1";
  let notices = [];
  let communityChannel = null;
  let currentUser = null;
  let weatherLoaded = false;

  try {
    notices = JSON.parse(localStorage.getItem(noticeKey) || "[]");
  } catch {
    notices = [];
  }
  notices = Array.isArray(notices) ? notices.slice(0, 30) : [];

  function saveNotices() {
    localStorage.setItem(noticeKey, JSON.stringify(notices.slice(0, 30)));
    renderNotices();
  }
  function addNotice(title, detail) {
    notices.unshift({
      id: Date.now() + Math.random(),
      title,
      detail,
      time: new Date().toISOString(),
      read: false,
    });
    saveNotices();
  }
  function renderNotices() {
    if (!notifyList || !notifyBadge) return;
    const unread = notices.filter((n) => !n.read).length;
    notifyBadge.textContent = unread > 9 ? "9+" : String(unread);
    notifyBadge.hidden = unread === 0;
    notifyList.replaceChildren();
    if (!notices.length) {
      const empty = document.createElement("p");
      empty.className = "xin-empty";
      empty.textContent = "Belum ada notifikasi.";
      notifyList.appendChild(empty);
      return;
    }
    notices.forEach((n) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "xin-notice" + (n.read ? "" : " unread");
      const title = document.createElement("strong");
      title.textContent = n.title;
      const detail = document.createElement("span");
      detail.textContent = n.detail;
      const time = document.createElement("small");
      time.textContent = new Date(n.time).toLocaleString("id-ID");
      item.append(title, detail, time);
      item.addEventListener("click", () => {
        n.read = true;
        saveNotices();
      });
      notifyList.appendChild(item);
    });
  }
  notifyButton?.addEventListener("click", () => {
    notifyPanel?.classList.toggle("active");
    if (notifyPanel?.classList.contains("active")) {
      notices.forEach((n) => (n.read = true));
      saveNotices();
    }
  });
  $("xinClearNotices")?.addEventListener("click", () => {
    notices = [];
    saveNotices();
  });
  document.addEventListener("click", (event) => {
    if (notifyPanel && !notifyPanel.contains(event.target) && !notifyButton?.contains(event.target)) {
      notifyPanel.classList.remove("active");
    }
  });
  renderNotices();

  // Dashboard clock and calendar
  const clock = $("xinClock");
  const date = $("xinDate");
  function tickClock() {
    const now = new Date();
    if (clock)
      clock.textContent = now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    if (date)
      date.textContent = now.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
  }
  tickClock();
  setInterval(tickClock, 1000);

  async function loadWeather(lat, lon, label) {
    const place = $("xinWeatherPlace");
    const temp = $("xinWeatherTemp");
    const desc = $("xinWeatherDesc");
    if (place) place.textContent = label;
    try {
      const response = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=" +
          lat +
          "&longitude=" +
          lon +
          "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto",
      );
      if (!response.ok) throw new Error("Weather unavailable");
      const data = await response.json();
      const current = data.current;
      const codes = {
        0: "Cerah",
        1: "Cerah berawan",
        2: "Berawan sebagian",
        3: "Mendung",
        45: "Berkabut",
        48: "Kabut tebal",
        51: "Gerimis",
        53: "Gerimis",
        55: "Gerimis lebat",
        61: "Hujan ringan",
        63: "Hujan",
        65: "Hujan lebat",
        71: "Salju ringan",
        80: "Hujan lokal",
        81: "Hujan",
        82: "Hujan deras",
        95: "Badai petir",
      };
      if (place) place.textContent = label;
      if (temp) temp.textContent = Math.round(current.temperature_2m) + "°C";
      if (desc)
        desc.textContent =
          (codes[current.weather_code] || "Kondisi cuaca") +
          " · Terasa " +
          Math.round(current.apparent_temperature) +
          "°C · Kelembapan " +
          current.relative_humidity_2m +
          "%";
      weatherLoaded = true;
    } catch {
      weatherLoaded = false;
      if (desc) desc.textContent = "Cuaca belum bisa dimuat. Coba lagi nanti.";
    }
  }
  $("xinWeatherRefresh")?.addEventListener("click", () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => loadWeather(pos.coords.latitude, pos.coords.longitude, "Lokasi perangkat"),
        () => loadWeather(-8.65, 115.2167, "Denpasar, Bali"),
        { timeout: 7000 },
      );
    } else loadWeather(-8.65, 115.2167, "Denpasar, Bali");
  });
  window.addEventListener("xin-route", (event) => {
    if (event.detail === "xin-dashboard" && !weatherLoaded) {
      weatherLoaded = true;
      loadWeather(-8.65, 115.2167, "Denpasar, Bali");
    }
  });

  // Profile: store public profile fields in Supabase user metadata
  const profileForm = $("xinProfileForm");
  const avatar = $("xinProfileAvatar");
  const profileStatus = $("xinProfileStatus");
  function initials(name) {
    return (
      (name || "XIN")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase() || "X"
    );
  }
  $("dashSignIn").onclick = () => $("authLoginBtn").click();
  function showProfile(user) {
    $("dashSignIn").hidden = !!user;
    if (profileForm) profileForm.hidden = !user;
    const meta = user?.user_metadata || {};
    const name = String(meta.display_name || user?.email?.split("@")[0] || "Xin User").slice(0,50);
    if ($("xinProfileName")) $("xinProfileName").value = meta.display_name || "";
    if ($("xinProfileBio")) $("xinProfileBio").value = meta.bio || "";
    if ($("xinProfileAvatarUrl")) $("xinProfileAvatarUrl").value = meta.avatar_url || "";
    if ($("xinProfileEmail")) $("xinProfileEmail").textContent = user?.email || "Login untuk mengatur profil";
    if ($("xinProfileDisplayName")) $("xinProfileDisplayName").textContent = name;
    if ($("xinProfileDisplayBio"))
      $("xinProfileDisplayBio").textContent = meta.bio || "Tambahkan bio singkat tentang dirimu.";
    if (avatar) {
      avatar.textContent = initials(name);
      const valid = typeof meta.avatar_url === "string" && /^https:\/\//i.test(meta.avatar_url);
      avatar.style.backgroundImage = valid
        ? "url('" + String(meta.avatar_url).replace(/['()\\\\]/g, "") + "')"
        : "";
      avatar.classList.toggle("has-image", valid);
    }
  }
  profileForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client || !currentUser) {
      if (profileStatus) profileStatus.textContent = "Login terlebih dahulu untuk menyimpan profil.";
      return;
    }
    const display_name = $("xinProfileName").value.trim().slice(0, 50);
    const bio = $("xinProfileBio").value.trim().slice(0, 160);
    const avatar_url = $("xinProfileAvatarUrl").value.trim().slice(0, 500);
    if (avatar_url && !/^https:\/\//i.test(avatar_url)) {
      if (profileStatus) profileStatus.textContent = "URL foto harus diawali https://";
      return;
    }
    const saveButton = $("xinProfileSave");
    if (saveButton) saveButton.disabled = true;
    if (profileStatus) profileStatus.textContent = "Menyimpan profil...";
    try {
      const { data, error } = await client.auth.updateUser({ data: { display_name, bio, avatar_url } });
      if (error) throw error;
      currentUser = data.user || currentUser;
      showProfile(currentUser);
      if (profileStatus) profileStatus.textContent = "✓ Profil berhasil disimpan.";
      addNotice("Profil diperbarui", "Perubahan profil berhasil disimpan.");
    } catch (error) {
      if (profileStatus) profileStatus.textContent = error.message || "Gagal menyimpan profil.";
    } finally {
      if (saveButton) saveButton.disabled = false;
    }
  });
  $("xinProfileReset")?.addEventListener("click", () => showProfile(currentUser));

  // Realtime community using Supabase Broadcast (live room, no database table required)
  const communityMessages = $("xinCommunityMessages");
  const communityForm = $("xinCommunityForm");
  const communityInput = $("xinCommunityInput");
  const communityStatus = $("xinCommunityStatus");
  function appendCommunityMessage(message, mine = false) {
    if (!communityMessages) return;
    const row = document.createElement("article");
    row.className = "xin-community-message" + (mine ? " mine" : "");
    const author = document.createElement("strong");
    author.textContent = message.name || "Xin User";
    const body = document.createElement("p");
    body.textContent = message.text || "";
    const time = document.createElement("small");
    time.textContent = new Date(message.sentAt || Date.now()).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    row.append(author, body, time);
    communityMessages.appendChild(row);
    while (communityMessages.childElementCount > 150) communityMessages.firstElementChild.remove();
    communityMessages.scrollTop = communityMessages.scrollHeight;
  }
  function connectCommunity(user) {
    if (!client) return;
    if (communityChannel) {
      client.removeChannel(communityChannel);
      communityChannel = null;
    }
    communityMessages?.replaceChildren();
    if (!user) {
      if (communityStatus)
        communityStatus.textContent = "Login untuk mengirim pesan. Room publik dapat dibaca saat tersambung.";
    } else if (communityStatus) communityStatus.textContent = "Menghubungkan ke XIN Community...";
    communityChannel = client.channel("xin-community-global", { config: { broadcast: { self: false } } });
    const channel = communityChannel;
    communityChannel.on("broadcast", { event: "chat-message" }, ({ payload }) => {
      if (channel !== communityChannel) return;
      if (!payload || typeof payload.text !== "string" || payload.text.length > 500 || typeof payload.name !== "string" || payload.name.length > 100) return;
      appendCommunityMessage(payload, payload.userId === user?.id);
      if (payload.userId !== user?.id)
        addNotice("Pesan komunitas baru", (payload.name || "Pengguna") + ": " + payload.text.slice(0, 90));
    });
    communityChannel.subscribe((status) => {
      if (channel !== communityChannel) return;
      if (status === "SUBSCRIBED") {
        if (communityStatus) communityStatus.textContent = "● LIVE · XIN GLOBAL ROOM";
        if (user) {
          communityChannel.track({ user_id: user.id, online_at: new Date().toISOString() }).catch(() => {});
        }
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        if (communityStatus) communityStatus.textContent = "Koneksi komunitas gagal. Coba muat ulang.";
      }
    });
  }
  window.addEventListener("xin-route", (e) => {
    if (e.detail === "xin-community" && !communityChannel) connectCommunity(currentUser);
    if (e.detail !== "xin-community" && !currentUser && communityChannel) {
      client.removeChannel(communityChannel);
      communityChannel = null;
    }
  });
  communityForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = communityInput?.value.trim();
    if (!text) return;
    if (!currentUser || !communityChannel) {
      if (!currentUser) $("authLoginBtn").click();
      if (communityStatus) communityStatus.textContent = "Login dulu untuk mengirim pesan.";
      return;
    }
    const payload = {
      userId: currentUser.id,
      name: currentUser.user_metadata?.display_name || currentUser.email?.split("@")[0] || "Xin User",
      text: text.slice(0, 500),
      sentAt: new Date().toISOString(),
    };
    const button = $("xinCommunitySend");
    if (button) button.disabled = true;
    try {
      const result = await communityChannel.send({ type: "broadcast", event: "chat-message", payload });
      if (result !== "ok") throw new Error("Pesan belum terkirim. Coba lagi.");
      if (payload.userId !== currentUser?.id) return;
      appendCommunityMessage(payload, true);
      communityInput.value = "";
    } catch (error) {
      if (communityStatus) communityStatus.textContent = error.message;
    } finally {
      if (button) button.disabled = false;
      communityInput?.focus();
    }
  });

  async function syncUser(session) {
    const user = session?.user || null;
    const changed = currentUser?.id !== user?.id;
    currentUser = user;
    if (changed || !user || !profileForm?.contains(document.activeElement)) showProfile(user);
    if (changed) {
      if (user || communityChannel || document.body.dataset.route === "xin-community") connectCommunity(user);
      if (!user && communityInput) communityInput.value = "";
    }
    const badge = $("xinCommunityLoginHint");
    if (badge) badge.textContent = user ? "Akun terhubung" : "Login diperlukan untuk chat";
  }
  if (client) {
    // Consume the session published by the one central auth controller.
    window.addEventListener("xin-auth-session", (event) => {
      const name = event.detail?.event;
      if (
        ![
          "INITIAL_SESSION",
          "SIGNED_IN",
          "SIGNED_OUT",
          "TOKEN_REFRESHED",
          "USER_UPDATED",
          "SESSION_UPDATED",
          "PASSWORD_RECOVERY",
        ].includes(name)
      )
        return;
      window.setTimeout(() => syncUser(event.detail?.session || null), 0);
    });
    syncUser(window.xinCurrentSession || null);
  } else {
    showProfile(null);
    if (communityStatus) communityStatus.textContent = "Supabase belum terhubung.";
  }
})();

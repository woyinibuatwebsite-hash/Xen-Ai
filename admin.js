(() => {
  const client = window.supabaseClient;
  const section = document.getElementById("xin-admin");
  const nav = document.getElementById("xinAdminNav");
  const form = document.getElementById("xinAdminForm");
  const emailInput = document.getElementById("xinAdminEmail");
  const list = document.getElementById("xinAdminList");
  const status = document.getElementById("xinAdminStatus");
  const submit = document.getElementById("xinAdminSubmit");
  const refresh = document.getElementById("xinAdminRefresh");
  const search = document.getElementById("xinAdminSearch");
  const filter = document.getElementById("xinAdminFilter");
  if (!client || !section || !form || !list) return;

  const sort = document.getElementById("adminSort");
  const matchCount = document.getElementById("adminMatchCount");
  const names = new Intl.Collator("id",{sensitivity:"base",numeric:true});
  let superAdmin = false;
  let userCache = [];
  let currentUserId = null;

  async function requestAdmin(method = "GET", body) {
    const token = window.xinCurrentSession?.access_token;
    if (!token) throw new Error("Silakan login terlebih dahulu.");
    const response = await fetch("/api/admin", {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(result.error || "Permintaan admin gagal.");
      error.status = response.status;
      throw error;
    }
    if (result.logged === false) window.XenUI?.toast?.(result.message);
    return result;
  }

  function showStatus(message, error = false) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", error);
  }

  function updateStats(stats = {}) {
    const values = {
      xinAdminStatUsers: stats.totalUsers ?? 0,
      xinAdminStatAdmins: stats.admins ?? 0,
      xinAdminStatBanned: stats.bannedUsers ?? 0,
      xinAdminStatVerified: stats.confirmedEmails ?? 0,
      xinAdminStatUnverified: stats.unconfirmedEmails ?? 0,
    };
    Object.entries(values).forEach(([id, value]) => {
      const node = document.getElementById(id);
      if (node) node.textContent = Number(value).toLocaleString("id-ID");
    });
  }

  const insights = document.createElement("section");
  insights.className = "x5-insights";
  section.querySelector(".xin-admin-stats").after(insights);
  function drawActivity({ usage, audit, conversations, checkedAt } = {}, stats) {
    insights.replaceChildren();
    const add = (parent, tag, text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      parent.append(el);
      return el;
    };
    add(insights, "strong", `Login 7 hari · ${stats.signedInWeek ?? "—"}     /     Percakapan · ${conversations ?? "—"}`);
    add(insights, "small", "API admin dan Supabase Auth merespons · " +
      (checkedAt ? new Date(checkedAt).toLocaleTimeString("id-ID") : "—"));
    if (Array.isArray(usage)) {
      const sum = key => usage.reduce((n,d) => n + Number(d[key]), 0);
      add(insights, "p", `Chat 7 hari (WIB) · ${sum("answers")} jawaban · ${sum("backup")} via Claude · ${sum("failures")} gagal`);
      const bars = add(insights, "div", "");
      const max = Math.max(1, ...usage.map(d => d.answers));
      for (let i = 6; i >= 0; i--) {
        const day = new Date(Date.parse(checkedAt) + 7 * 3600000 - i * 86400000).toISOString().slice(0,10);
        const count = usage.find(d => d.day === day)?.answers || 0;
        const column = add(bars, "span", count);
        add(column, "i", "").style.height = (2 + 42 * count / max) + "px";
        add(column, "small", day.slice(8) + "/" + day.slice(5,7));
      }
    } else add(insights, "p", "Statistik AI belum tersedia.");
    const details = add(insights, "details", "");
    add(details, "summary", "Aktivitas admin terbaru");
    const display = id => userCache.find(u => u.id === id)?.email || "Akun lama";
    if (!audit?.length) add(details, "p", audit ? "Belum ada tindakan tercatat." : "Jurnal tidak tersedia.");
    for (const a of audit || []) add(details, "p", `${new Date(a.created_at).toLocaleString("id-ID")} · ${display(a.actor_id)} → ${a.action} · ${display(a.target_id)}`);
  }

  function dateLabel(value) {
    if (!value) return "Belum pernah";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
  }

  function makeAction(label, className, callback) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", callback);
    return button;
  }

  function renderUsers() {
    list.replaceChildren();
    const query = (search?.value || "").trim().toLowerCase();
    const selected = filter?.value || "all";
    const visible = userCache.filter((user) => {
      const matchesText =
        !query ||
        [user.email, user.displayName, user.id].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query),
        );
      const matchesRole =
        selected === "all" ||
        (selected === "banned"
          ? user.isBanned
          : selected === "verified"
            ? Boolean(user.emailConfirmedAt)
            : selected === "unverified"
              ? !user.emailConfirmedAt
              : user.role === selected);
      return matchesText && matchesRole;
    });

    if (sort.value === "name") {
      visible.sort((a,b) => names.compare(a.displayName || a.email, b.displayName || b.email));
    } else if (sort.value === "recent" || sort.value === "newest") {
      const key = sort.value === "recent" ? "lastSignInAt" : "createdAt";
      visible.sort((a,b) => (Date.parse(b[key]) || 0) - (Date.parse(a[key]) || 0));
    }
    matchCount.textContent = visible.length.toLocaleString("id-ID") + " / " + userCache.length.toLocaleString("id-ID");
    if (!visible.length) {
      const empty = document.createElement("p");
      empty.className = "xin-admin-empty";
      empty.textContent = "Tidak ada akun yang cocok dengan pencarian.";
      list.appendChild(empty);
      return;
    }

    visible.forEach((user) => {
      const row = document.createElement("article");
      row.className = "xin-admin-user";
      const details = document.createElement("div");
      details.className = "xin-admin-user-details";
      const title = document.createElement("strong");
      title.textContent = user.displayName ? `${user.displayName} · ${user.email}` : user.email;
      const meta = document.createElement("small");
      meta.textContent = `${user.role} · Daftar: ${dateLabel(user.createdAt)} · Login: ${dateLabel(user.lastSignInAt)}`;
      const state = document.createElement("span");
      state.className =
        "xin-admin-user-state" + (user.isBanned ? " is-banned" : user.emailConfirmedAt ? " is-ok" : "");
      state.textContent = user.isBanned
        ? "DIBATASI"
        : user.emailConfirmedAt
          ? "EMAIL TERVERIFIKASI"
          : "EMAIL BELUM VERIFIKASI";
      details.append(title, meta, state);
      row.appendChild(details);

      const actions = document.createElement("div");
      actions.className = "xin-admin-user-actions";
      actions.append(makeAction("PROFIL", "xin-admin-action", () => {
        const dialog = document.createElement("dialog");
        dialog.className = "x5-dialog";
        const info = document.createElement("p");
        info.textContent = [user.email, user.role, user.id, "Konfirmasi email · " + dateLabel(user.emailConfirmedAt), meta.textContent].join("\n");
        const name = document.createElement("input");
        name.value = user.displayName;
        name.placeholder = "Nama tampilan";
        name.setAttribute("aria-label", name.placeholder);
        name.maxLength = 50;
        name.disabled = !(user.role === "USER" || (superAdmin && user.role === "ADMIN"));
        const msg = document.createElement("p");
        const save = makeAction("Simpan nama", "xin-admin-action", async () => {
          save.disabled = true;
          try {
            const response = await requestAdmin("POST", {action:"rename", email:user.email, displayName:name.value});
            dialog.close();
            await loadAdminPanel();
            showStatus(response.message, !response.logged);
          } catch(e) { msg.textContent = e.message; }
          finally {save.disabled = false;}
        });
        save.hidden = name.disabled;
        dialog.append(info, name, msg, save, makeAction("Tutup", "xin-admin-action", () => dialog.close()));
        dialog.onclose = () => dialog.remove();
        insights.append(dialog);
        dialog.showModal();
      }));
      if (user.role === "USER") {
        actions.appendChild(
          makeAction(
            user.isBanned ? "PULIHKAN" : "BATASI",
            user.isBanned ? "xin-admin-action xin-admin-unban" : "xin-admin-action xin-admin-ban",
            async (event) => {
              const button = event.currentTarget;
              const action = user.isBanned ? "unban" : "ban";
              if (
                !confirm(
                  `${action === "ban" ? "Batasi akses login" : "Pulihkan akses login"} untuk ${user.email}?`,
                )
              )
                return;
              button.disabled = true;
              try {
                const result = await requestAdmin("POST", { action, email: user.email });
                showStatus(result.message);
                await loadAdminPanel();
              } catch (error) {
                showStatus(error.message, true);
                button.disabled = false;
              }
            },
          ),
        );
      }
      if (superAdmin && user.role === "USER") {
        actions.appendChild(
          makeAction("JADIKAN ADMIN", "xin-admin-action xin-admin-promote", async (event) => {
            const button = event.currentTarget;
            if (!confirm(`Jadikan ${user.email} sebagai ADMIN?`)) return;
            button.disabled = true;
            try {
              const result = await requestAdmin("POST", { action: "promote", email: user.email });
              showStatus(result.message);
              await loadAdminPanel();
            } catch (error) {
              showStatus(error.message, true);
              button.disabled = false;
            }
          }),
        );
      } else if (superAdmin && user.role === "ADMIN") {
        actions.appendChild(
          makeAction("CABUT ADMIN", "xin-admin-action xin-admin-revoke", async (event) => {
            const button = event.currentTarget;
            if (!confirm(`Cabut role ADMIN dari ${user.email}?`)) return;
            button.disabled = true;
            try {
              const result = await requestAdmin("POST", { action: "revoke", email: user.email });
              showStatus(result.message);
              await loadAdminPanel();
            } catch (error) {
              showStatus(error.message, true);
              button.disabled = false;
            }
          }),
        );
      }
      if (actions.childElementCount) row.appendChild(actions);
      list.appendChild(row);
    });
  }

  let currentRequest = 0;
  function hideAdmin() {
    ++currentRequest;
    superAdmin = false;
    window.dispatchEvent(new CustomEvent("xin-admin-access", {detail: false}));
    currentUserId = null;
    userCache = [];
    insights.replaceChildren();
    updateStats();
    section.hidden = nav.hidden = true;
    list.replaceChildren();
    form.reset();
    sort.value = "default";
    filter.value = "all";
    matchCount.textContent = "";
    if (search) search.value = "";
  }
  async function loadAdminPanel() {
    const uid = window.xinCurrentSession?.user?.id;
    if (!uid) {
      hideAdmin();
      return;
    }
    const version = ++currentRequest;
    const stale = () => version !== currentRequest || window.xinCurrentSession?.user?.id !== uid;
    try {
      showStatus("Memuat data pengguna...");
      const result = await requestAdmin();
      if (stale()) return;
      superAdmin = Boolean(result.isSuperAdmin);
      window.dispatchEvent(new CustomEvent("xin-admin-access", {detail: superAdmin}));
      currentUserId = result.currentUserId || null;
      userCache = Array.isArray(result.users) ? result.users : [];
      section.hidden = false;
      nav.hidden = false;
      const controls = document.getElementById("xinAdminControls");
      if (controls) controls.hidden = !superAdmin;
      const badge = document.getElementById("xinAdminRoleBadge");
      if (badge) badge.textContent = superAdmin ? "SUPER ADMIN ACCESS" : "ADMIN ACCESS";
      const note = document.getElementById("xinAdminRoleNote");
      if (note)
        note.textContent = superAdmin
          ? "Akses penuh: manajemen role, moderasi akun, dan statistik."
          : "Akses admin: pantau pengguna dan moderasi akun USER. Pengaturan role hanya untuk SUPER ADMIN.";
      updateStats(result.stats);
      drawActivity(result.activity, result.stats);
      renderUsers();
      showStatus(result.stats?.capped ? "Menampilkan maksimal 2.000 akun. Statistik akun mengikuti daftar ini." : `Data berhasil dimuat · ${userCache.length.toLocaleString("id-ID")} akun.`);
    } catch (error) {
      if (stale()) return;
      // Keep an already-open admin panel available after transient network/server failures.
      // Only hide it when the server explicitly rejects the session or role.
      if (error.status === 401 || error.status === 403) {
        hideAdmin();
        const controls = document.getElementById("xinAdminControls");
        if (controls) controls.hidden = true;
        list.replaceChildren();
      }
      showStatus(error.message || "Gagal memuat data admin. Coba refresh lagi.", true);
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!superAdmin) return;
    const email = emailInput.value.trim();
    if (!email) return;
    submit.disabled = true;
    try {
      const result = await requestAdmin("POST", { action: "promote", email });
      showStatus(result.message);
      emailInput.value = "";
      await loadAdminPanel();
    } catch (error) {
      showStatus(error.message, true);
    } finally {
      submit.disabled = false;
    }
  });

  refresh?.addEventListener("click", loadAdminPanel);
  search?.addEventListener("input", renderUsers);
  filter?.addEventListener("change", renderUsers);
  sort.addEventListener("change", renderUsers);
  window.addEventListener("xin-auth-session", (event) => {
    const session = event.detail?.session || null;
    if (!session?.access_token) {
      hideAdmin();
      return;
    }
    if (currentUserId && session.user?.id !== currentUserId) hideAdmin();
    window.setTimeout(loadAdminPanel, 0);
  });
  if (window.xinCurrentSession?.access_token) loadAdminPanel();
})();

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
  if (!client || !section || !form || !list) return;

  let superAdmin = false;
  let lastKnownSession = null;

  async function requestAdmin(method = "GET", body) {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    const token = data?.session?.access_token;
    lastKnownSession = data?.session || null;
    if (!token) throw new Error("Silakan login terlebih dahulu.");

    const response = await fetch("/api/admin", {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Permintaan admin gagal.");
    return result;
  }

  function showStatus(message, error = false) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", error);
  }

  function renderAdmins(admins) {
    list.replaceChildren();
    if (!admins.length) {
      const empty = document.createElement("p");
      empty.className = "xin-admin-empty";
      empty.textContent = "Belum ada admin tambahan.";
      list.appendChild(empty);
      return;
    }

    admins.forEach(admin => {
      const row = document.createElement("article");
      row.className = "xin-admin-row";
      const info = document.createElement("div");
      info.className = "xin-admin-info";
      const email = document.createElement("strong");
      email.textContent = admin.email;
      const role = document.createElement("small");
      role.textContent = admin.role;
      info.append(email, role);
      row.appendChild(info);

      if (superAdmin && admin.role !== "SUPER ADMIN") {
        const revoke = document.createElement("button");
        revoke.type = "button";
        revoke.className = "xin-admin-revoke";
        revoke.textContent = "REVOKE";
        revoke.addEventListener("click", async () => {
          if (!confirm(`Cabut akses admin dari ${admin.email}?`)) return;
          revoke.disabled = true;
          try {
            const result = await requestAdmin("POST", {
              action: "revoke",
              email: admin.email
            });
            showStatus(result.message);
            await loadAdminPanel();
          } catch (error) {
            showStatus(error.message, true);
            revoke.disabled = false;
          }
        });
        row.appendChild(revoke);
      }
      list.appendChild(row);
    });
  }

  async function loadAdminPanel() {
    try {
      const result = await requestAdmin();
      superAdmin = Boolean(result.isSuperAdmin);
      section.hidden = false;
      nav.hidden = false;
      const controls = document.getElementById("xinAdminControls");
      if (controls) controls.hidden = !superAdmin;
      renderAdmins(Array.isArray(result.admins) ? result.admins : []);
      showStatus(superAdmin
        ? "SUPER ADMIN aktif. Lu bisa mengatur admin lain."
        : "Akses admin aktif. Pengaturan role hanya untuk SUPER ADMIN.");
    } catch (error) {
      // A failed admin API request must not look like a Supabase logout.
      // Keep the panel available when the browser still has an authenticated session.
      let session = lastKnownSession;
      try {
        const { data } = await client.auth.getSession();
        session = data?.session || session;
      } catch (_) {}

      if (session?.user) {
        section.hidden = false;
        nav.hidden = false;
        const controls = document.getElementById("xinAdminControls");
        if (controls) controls.hidden = !superAdmin;
        list.replaceChildren();
        const note = document.createElement("p");
        note.className = "xin-admin-empty";
        note.textContent = "Sesi login masih aktif, tetapi data admin gagal dimuat. Tekan REFRESH untuk mencoba lagi.";
        list.appendChild(note);
        showStatus(error.message || "Gagal memuat data admin.", true);
      } else {
        section.hidden = true;
        nav.hidden = true;
        showStatus("Sesi login tidak ditemukan. Silakan login kembali.", true);
      }
    }
  }

  form.addEventListener("submit", async event => {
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
  client.auth.onAuthStateChange(() => {
    window.setTimeout(loadAdminPanel, 0);
  });
  loadAdminPanel();
})();

import { guard, request, service, record } from "../lib/server.mjs";
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BASE_URL = SUPABASE_URL && SUPABASE_URL.replace(/\/$/, "");
const SUPER_ADMIN_EMAIL = (process.env.XIN_SUPER_ADMIN_EMAIL || "").trim().toLowerCase();

function send(res, status, body) {
  return res.status(status).json(body);
}

async function activity() {
  const [conversations, usage, audit] = await Promise.allSettled([
    service("/rest/v1/xen_conversations?select=id&limit=1", {
      method: "HEAD", headers: { Prefer: "count=exact" },
    }),
    service("/rest/v1/rpc/xen_usage_v5", { method: "POST", body: "{}" }).then(r => r.ok ? r.json() : null),
    service("/rest/v1/xen_activity_v5?select=actor_id,target_id,action,created_at&kind=eq.admin&order=created_at.desc&limit=12")
      .then(r => r.ok ? r.json() : null),
  ]);
  const range = conversations.value?.ok && conversations.value.headers.get("content-range");
  return {
    conversations: range && /\/\d+$/.test(range) ? Number(range.split("/").pop()) : null,
    usage: usage.value ?? null,
    audit: audit.value ?? null,
    checkedAt: new Date().toISOString(),
  };
}

async function getAllUsers() {
  const users = [];
  for (let page = 1; page <= 20; page++) {
    const response = await service(`/auth/v1/admin/users?page=${page}&per_page=100`);
    if (!response.ok) throw new Error("Gagal mengambil daftar pengguna Supabase.");
    const data = await response.json();
    const batch = Array.isArray(data.users) ? data.users : [];
    users.push(...batch);
    if (batch.length < 100) break;
  }
  return users;
}

function safeUser(user) {
  const email = String(user.email || "").trim().toLowerCase();
  const isSuperAdmin = email === SUPER_ADMIN_EMAIL && !!user.email_confirmed_at;
  const role = isSuperAdmin ? "SUPER ADMIN" : user.app_metadata?.xin_role === "admin" ? "ADMIN" : "USER";
  const bannedUntil = user.banned_until || null;
  return {
    id: user.id,
    email: user.email || "",
    displayName: String(user.user_metadata?.display_name || "").slice(0, 100),
    role,
    createdAt: user.created_at || null,
    lastSignInAt: user.last_sign_in_at || null,
    emailConfirmedAt: user.email_confirmed_at || null,
    bannedUntil,
    isBanned: Boolean(bannedUntil && new Date(bannedUntil).getTime() > Date.now())
  };
}

export default async function handler(req, res) {
  if (!guard(req, res, "admin")) return;
  if (!["GET", "POST"].includes(req.method)) {
    res.setHeader("Allow", "GET, POST");
    return send(res, 405, { error: "Method not allowed" });
  }
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY || !SUPER_ADMIN_EMAIL) {
    return send(res, 500, { error: "Konfigurasi admin belum lengkap. Periksa environment variables Vercel." });
  }

  const accessToken = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7)
    : "";
  if (!accessToken) return send(res, 401, { error: "Login diperlukan." });

  try {
    const authResponse = await request(`${BASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${accessToken}` }
    });
    if (!authResponse.ok) return send(res, 401, { error: "Sesi login tidak valid." });

    const currentUser = await authResponse.json();
    const currentEmail = String(currentUser.email || "").trim().toLowerCase();
    if (!currentUser.id || !currentUser.email_confirmed_at || Date.parse(currentUser.banned_until) > Date.now()) return send(res, 403, {error: "Akses ditolak."});
    const isSuperAdmin = currentEmail === SUPER_ADMIN_EMAIL;
    const isAdmin = isSuperAdmin || currentUser.app_metadata?.xin_role === "admin";
    if (!isAdmin) return send(res, 403, { error: "Akses ditolak. Akun ini bukan admin." });

    const users = await getAllUsers();
    const mappedUsers = users.map(safeUser);
    const stats = {
      totalUsers: mappedUsers.length,
      capped: mappedUsers.length === 2000,
      signedInWeek: mappedUsers.filter(u => Date.parse(u.lastSignInAt) >= Date.now() - 604800000).length,
      admins: mappedUsers.filter(user => user.role === "ADMIN").length,
      superAdmins: mappedUsers.filter(user => user.role === "SUPER ADMIN").length,
      bannedUsers: mappedUsers.filter(user => user.isBanned).length,
      confirmedEmails: mappedUsers.filter(user => Boolean(user.emailConfirmedAt)).length,
      unconfirmedEmails: mappedUsers.filter(user => !user.emailConfirmedAt).length
    };

    if (req.method === "GET") {
      return send(res, 200, {
        isSuperAdmin,
        currentUserId: currentUser.id,
        currentRole: isSuperAdmin ? "SUPER ADMIN" : "ADMIN",
        stats,
        activity: await activity(),
        admins: mappedUsers.filter(user => user.role !== "USER"),
        users: mappedUsers
      });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const action = String(body.action || "");
    const targetEmail = String(body.email || "").trim().toLowerCase();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      return send(res, 400, { error: "Email tidak valid." });
    }

    const target = users.find(user => String(user.email || "").trim().toLowerCase() === targetEmail);
    if (!target) return send(res, 404, { error: "Akun tidak ditemukan. Pastikan pengguna sudah mendaftar." });
    const targetIsSuperAdmin = targetEmail === SUPER_ADMIN_EMAIL;
    const targetIsAdmin = target.app_metadata?.xin_role === "admin";
    if (targetIsSuperAdmin || target.id === currentUser.id) {
      return send(res, 400, { error: "Akun utama dan akun sendiri tidak bisa diubah lewat tindakan ini." });
    }

    let change;
    if (action === "promote" || action === "revoke") {
      if (!isSuperAdmin) return send(res, 403, { error: "Hanya SUPER ADMIN yang bisa mengatur role." });
      if (action === "promote" && (!target.email_confirmed_at || safeUser(target).isBanned))
        return send(res, 400, {error: "Pilih akun aktif dengan email terverifikasi."});
      if ((action === "promote") === targetIsAdmin)
        return send(res, 409, {error: "Role sudah berubah. Muat ulang daftar."});
      // Auth merges metadata, an omitted property would leave the old grant in place.
      change = {app_metadata: {xin_role: action === "promote" ? "admin" : null}};
    } else if (action === "ban" || action === "unban") {
      if (targetIsAdmin) return send(res, 403, {error: "Akun ADMIN tidak bisa dibatasi dari menu pengguna."});
      change = {ban_duration: action === "ban" ? "876000h" : "none"};
    } else if (action === "rename") {
      if (targetIsAdmin && !isSuperAdmin) return send(res, 403, {error: "Akses ditolak."});
      const name = typeof body.displayName === "string" ? body.displayName.trim() : "";
      if (!name || name.length > 50 || /[\x00-\x1f]/.test(name))
        return send(res, 400, {error: "Masukkan nama sepanjang 1–50 karakter."});
      change = {user_metadata: {display_name: name}};
    } else return send(res, 400, {error: "Aksi tidak dikenal."});

    const updated = await service(`/auth/v1/admin/users/${encodeURIComponent(target.id)}`, {
      method: "PUT", body: JSON.stringify(change),
    });
    if (!updated.ok) return send(res, 502, {error: "Supabase gagal menyimpan perubahan."});
    const logged = await record("admin", {action, actor_id: currentUser.id, target_id: target.id});
    return send(res, 200, {
      success: true, logged,
      message: logged ? "Perubahan akun disimpan." : "Perubahan tersimpan, jurnal admin gagal diperbarui.",
    });
  } catch {
    return send(res, 503, {error: "Layanan admin belum tersedia. Coba lagi sebentar."});
  }
}

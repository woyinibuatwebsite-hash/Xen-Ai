const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BASE_URL = SUPABASE_URL && (SUPABASE_URL.endsWith("/") ? SUPABASE_URL.slice(0, -1) : SUPABASE_URL);
const SUPER_ADMIN_EMAIL = (process.env.XIN_SUPER_ADMIN_EMAIL || "").trim().toLowerCase();

function send(res, status, body) {
  return res.status(status).json(body);
}

async function supabaseFetch(path, options = {}) {
  return fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
}

async function getAllUsers() {
  const users = [];
  for (let page = 1; page <= 20; page++) {
    const response = await supabaseFetch(
      `/auth/v1/admin/users?page=${page}&per_page=100`
    );
    if (!response.ok) {
      throw new Error("Gagal mengambil daftar pengguna Supabase.");
    }
    const data = await response.json();
    const batch = Array.isArray(data.users) ? data.users : [];
    users.push(...batch);
    if (batch.length < 100) break;
  }
  return users;
}

export default async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) {
    return send(res, 405, { error: "Method not allowed" });
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY || !SUPER_ADMIN_EMAIL) {
    return send(res, 500, {
      error: "Konfigurasi admin belum lengkap. Periksa environment variables Vercel."
    });
  }

  const accessToken = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : "";
  if (!accessToken) return send(res, 401, { error: "Login diperlukan." });

  try {
    const authResponse = await fetch(
      `${BASE_URL}/auth/v1/user`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    if (!authResponse.ok) return send(res, 401, { error: "Sesi login tidak valid." });

    const currentUser = await authResponse.json();
    const currentEmail = String(currentUser.email || "").trim().toLowerCase();
    const isSuperAdmin = currentEmail === SUPER_ADMIN_EMAIL;
    const isAdmin = isSuperAdmin || currentUser.app_metadata?.xin_role === "admin";

    if (!isAdmin) return send(res, 403, { error: "Akses ditolak. Akun ini bukan admin." });

    if (req.method === "GET") {
      const users = await getAllUsers();
      const admins = users
        .filter(user =>
          String(user.email || "").trim().toLowerCase() === SUPER_ADMIN_EMAIL ||
          user.app_metadata?.xin_role === "admin"
        )
        .map(user => ({
          id: user.id,
          email: user.email || "",
          role: String(user.email || "").trim().toLowerCase() === SUPER_ADMIN_EMAIL
            ? "SUPER ADMIN"
            : "ADMIN",
          created_at: user.created_at || null
        }));
      return send(res, 200, { isSuperAdmin, admins });
    }

    if (!isSuperAdmin) {
      return send(res, 403, { error: "Hanya SUPER ADMIN yang bisa mengatur admin." });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const action = body.action;
    const targetEmail = String(body.email || "").trim().toLowerCase();

    if (!["promote", "revoke"].includes(action) || !targetEmail || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(targetEmail)) {
      return send(res, 400, { error: "Aksi atau email tidak valid." });
    }

    if (targetEmail === SUPER_ADMIN_EMAIL) {
      return send(res, 400, { error: "Status SUPER ADMIN utama tidak bisa diubah." });
    }

    const users = await getAllUsers();
    const target = users.find(user =>
      String(user.email || "").trim().toLowerCase() === targetEmail
    );

    if (!target) {
      return send(res, 404, { error: "Akun tidak ditemukan. Pastikan pengguna sudah mendaftar." });
    }

    const metadata = { ...(target.app_metadata || {}) };
    if (action === "promote") {
      metadata.xin_role = "admin";
    } else {
      delete metadata.xin_role;
    }

    const updateResponse = await supabaseFetch(
      `/auth/v1/admin/users/${encodeURIComponent(target.id)}`,
      {
        method: "PUT",
        body: JSON.stringify({ app_metadata: metadata })
      }
    );

    if (!updateResponse.ok) {
      console.error("ADMIN ROLE UPDATE:", await updateResponse.text());
      return send(res, 502, { error: "Supabase gagal memperbarui role akun." });
    }

    return send(res, 200, {
      success: true,
      message: action === "promote"
        ? `${targetEmail} sekarang menjadi admin.`
        : `Akses admin ${targetEmail} sudah dicabut.`
    });
  } catch (error) {
    console.error("XIN ADMIN API:", error);
    return send(res, 500, { error: error.message || "Terjadi kesalahan server." });
  }
}

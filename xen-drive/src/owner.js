import { loadSDK } from './sdk.js'
// Owner-only convenience tools for the local, single-player driving simulator.
// Auth is verified against Supabase Auth, never from an email input or localStorage claim.
const OWNER = 'nelzzzstore@gmail.com'
const URL = 'https://pzhexeuukfrighqclwgx.supabase.co'
const KEY = 'sb_publishable_t_7yyQIsxcmeM8UH71pAKg_mNA5naaB'
const STORAGE = 'sb-pzhexeuukfrighqclwgx-auth-token'
export function ownerTools(g, save, toast, sync) {
  let client,
    owner = false,
    role = 'USER'
  const flags = { money: false, nitro: false, fuel: false, damage: false }
  const style = document.createElement('style')
  style.textContent = `
    #xenOwnerBtn,#xenOwnerHudBtn{border:1px solid #bda5ff;background:#251943;color:#f4eaff;border-radius:13px;padding:10px 14px;font:700 13px system-ui;cursor:pointer}
    #xenOwnerDialog[hidden]{display:none!important}
    #xenOwnerDialog{position:fixed;inset:0;z-index:99999;background:#060612d9;display:grid;place-items:center;padding:16px}
    #xenOwnerCard{width:min(440px,100%);max-height:90vh;overflow:auto;background:#13162b;color:#fff;border:1px solid #635a92;border-radius:20px;padding:22px;font:14px system-ui;box-shadow:0 20px 90px #000a}
    #xenOwnerCard header{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
    #xenOwnerCard h2{font-size:20px;margin:0}#xenOwnerCard p{color:#c8c4df;line-height:1.5}
    #xenOwnerCard button{padding:11px 13px;border:1px solid #69618e;border-radius:10px;background:#29274a;color:white;font:600 13px system-ui;cursor:pointer}
    #xenOwnerCard button:disabled{opacity:.45}#xenOwnerGrid{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:15px}
    #xenOwnerGrid button[aria-pressed=true]{background:#49317b;border-color:#b8a1ff}
    #xenOwnerCard .owner-wide{grid-column:1/-1}
  `
  document.head.append(style)
  const button = document.createElement('button')
  button.id = 'xenOwnerBtn'
  button.textContent = '✦ ADMIN'
  button.hidden = false
  button.type = 'button'
  button.onclick = async () => {
    dialog.hidden = false
    setStatus('Memeriksa akun...')
    await check()
    render()
  }
  const homeHeader = document.querySelector('#home header .row') || document.querySelector('#home header')
  homeHeader?.prepend(button)
  const hudButton = button.cloneNode(true)
  hudButton.id = 'xenOwnerHudBtn'
  hudButton.onclick = button.onclick
  document.querySelector('#tools .row')?.prepend(hudButton)
  const dialog = document.createElement('div')
  dialog.id = 'xenOwnerDialog'
  dialog.hidden = true
  dialog.innerHTML =
    '<section id="xenOwnerCard" role="dialog" aria-modal="true" aria-label="XEN Drive Owner Panel"><header><h2>✦ XEN OWNER PANEL</h2><button id="xenOwnerClose" type="button">✕</button></header><p id="xenOwnerStatus"></p><div id="xenOwnerGrid"></div></section>'
  document.body.append(dialog)
  dialog.querySelector('#xenOwnerClose').onclick = () => (dialog.hidden = true)
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.hidden = true
  })
  function setStatus(message) {
    dialog.querySelector('#xenOwnerStatus').textContent = message
  }
  function render() {
    if (!owner) {
      setStatus('Panel khusus akun OWNER atau ADMIN Xen AI. Login ke Xen AI, lalu kembali ke sini.')
      dialog.querySelector('#xenOwnerGrid').innerHTML =
        '<a href="../#ai" style="color:#c8b5ff;font-weight:700">Masuk ke Xen AI →</a>'
      return
    }
    setStatus('Akses ' + role + ' terverifikasi · Cheat hanya memengaruhi progres lokal game ini.')
    const grid = dialog.querySelector('#xenOwnerGrid')
    const items = [
      ['money', '💰 Unlimited Money'],
      ['nitro', '⚡ Unlimited Nitro'],
      ['fuel', '⛽ Unlimited Fuel'],
      ['damage', '🛡️ No Damage'],
      ['cars', '🚗 Unlock All Cars'],
      ['upgrade', '🔧 Max Upgrades'],
      ['repair', '🧰 Repair & Refill'],
      ['reset', '↩️ Matikan Cheat'],
    ]
    grid.replaceChildren()
    for (const [id, label] of items) {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = label
      if (id in flags) b.setAttribute('aria-pressed', String(flags[id]))
      b.onclick = () => {
        action(id)
        render()
      }
      grid.append(b)
    }
  }
  function action(id) {
    if (!owner) return
    const s = g.s
    if (id in flags) flags[id] = !flags[id]
    if (id === 'cars') s.garage.forEach((a) => (a.owned = true))
    if (id === 'upgrade') s.garage.forEach((a) => a.upgrades.fill(3))
    if (id === 'repair')
      s.garage.forEach((a) => {
        a.fuel = 100
        a.damage = 0
      })
    if (id === 'reset') Object.keys(flags).forEach((k) => (flags[k] = false))
    apply()
    save()
    sync()
    toast('Owner: ' + id + ' diperbarui')
  }
  function apply() {
    if (!owner) return
    const a = g.current()
    if (flags.money) g.s.money = 1e10
    if (flags.nitro) g.p.nitro = 1
    if (flags.fuel) a.fuel = 100
    if (flags.damage) a.damage = 0
  }
  async function check() {
    if (!client) return
    try {
      const { data, error } = await client.auth.getUser()
      const user = data?.user
      const verified = Boolean(user?.email_confirmed_at || user?.confirmed_at)
      const allowed = Boolean(
        !error && user?.id && verified && !user.is_anonymous && !(Date.parse(user.banned_until) > Date.now())
      )
      role =
        allowed && user.email?.toLowerCase() === OWNER
          ? 'OWNER'
          : allowed && user.app_metadata?.xin_role === 'admin'
            ? 'ADMIN'
            : 'USER'
      owner = role !== 'USER'
    } catch {
      owner = false
      role = 'USER'
    }
    button.textContent = owner ? '✦ ' + role : '✦ ADMIN'
    hudButton.textContent = button.textContent
  }
  async function init() {
    try {
      await loadSDK()
      client = window.supabase.createClient(URL, KEY, {
        auth: { storageKey: STORAGE, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
      await check()
      client.auth.onAuthStateChange(() => {
        queueMicrotask(check)
      })
      window.addEventListener('focus', check)
      // Non-owners sign in through the existing Xen AI account screen.
      if (!owner && location.hash === '#owner') {
        dialog.hidden = false
        setStatus('Masuk ke Xen AI menggunakan akun OWNER atau ADMIN, lalu kembali ke XEN Drive.')
        const grid = dialog.querySelector('#xenOwnerGrid')
        grid.innerHTML = '<a href="../#ai" style="color:#c8b5ff">Masuk melalui Xen AI</a>'
      }
    } catch (e) {
      console.warn('Owner authentication unavailable', e)
    }
  }
  if (location.protocol !== 'file:') init()
  else button.hidden = hudButton.hidden = true
  return { apply }
}

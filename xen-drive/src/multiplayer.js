import { loadSDK } from './sdk.js'
import { receiveCar, sampleCar, movePeers } from './convoy.js'
// Automatic shared-world multiplayer: no room codes or manual joining.
// Casual client-authoritative car positions via Supabase Realtime.
const URL = 'https://pzhexeuukfrighqclwgx.supabase.co'
const KEY = 'sb_publishable_t_7yyQIsxcmeM8UH71pAKg_mNA5naaB'
// Public multiplayer does not depend on Xen AI login session.
export function multiplayer(game, toast) {
  const peers = new Map()
  const self = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)
  let client,
    channel,
    ready = false,
    playing = false,
    connected = false,
    last = 0,
    retryAt = 0,
    connecting = false,
    watchdog = 0
  let seq = 0,
    trackAt = 0
  const css = document.createElement('style')
  css.textContent =
    '#xenMultiBtn,#xenMultiHudBtn{border:1px solid #55d5e9;background:#102b3b;color:#d4faff;border-radius:12px;padding:9px 11px;font:700 12px system-ui}'
  document.head.append(css)
  const button = document.createElement('button')
  button.id = 'xenMultiBtn'
  button.type = 'button'
  button.textContent = 'MABAR'
  document.querySelector('#home header .row')?.prepend(button)
  const hud = button.cloneNode(true)
  hud.id = 'xenMultiHudBtn'
  document.querySelector('#tools .row')?.prepend(hud)
  function update() {
    const label = connected
      ? 'ONLINE · ' + (peers.size + 1)
      : connecting
        ? 'SAMBUNG…'
        : !playing && ready
          ? 'MABAR'
          : 'OFFLINE'
    if (button.textContent !== label) button.textContent = hud.textContent = label
    button.dataset.online = hud.dataset.online = String(connected)
    button.title = hud.title = connected
      ? 'Semua pemain masuk Sagara yang sama.'
      : 'Otomatis terhubung saat berkendara.'
  }
  button.onclick = hud.onclick = () =>
    toast(
      connected
        ? peers.size + 1 + ' pemain di Sagara · Pemain lain ditandai hijau di peta'
        : !playing
          ? 'Mulai berkendara untuk langsung mabar'
          : connecting
            ? 'Menghubungkan ke Sagara…'
            : 'Koneksi belum tersedia'
    )
  function carState() {
    return sampleCar(game, self, ++seq)
  }
  function receive(payload) {
    receiveCar(peers, self, payload, performance.now())
  }
  async function connect() {
    if (!ready || !playing || channel || connecting) return
    connecting = true
    update()
    try {
      const next = client.channel('xen-drive-global-sagara-v1', {
        config: { broadcast: { self: false }, presence: { key: self } },
      })
      channel = next
      next
        .on('broadcast', { event: 'car' }, ({ payload }) => {
          if (channel === next) receive(payload)
        })
        .on('presence', { event: 'sync' }, () => {
          if (channel !== next) return
          const presence = next.presenceState()
          // Presence is a join snapshot. Never rewind a moving car on a peer's update.
          for (const [id, entries] of Object.entries(presence))
            if (id !== self && !peers.has(id) && entries?.[0]?.car?.id === id) receive(entries[0].car)
          for (const id of peers.keys()) if (!Object.hasOwn(presence, id)) peers.delete(id)
          update()
        })
        .subscribe(async (state) => {
          if (channel !== next) return
          if (state === 'SUBSCRIBED') {
            connected = true
            connecting = false
            retryAt = 0
            clearTimeout(watchdog)
            trackAt = performance.now() + 6000
            await next.track({ car: carState() }).catch(() => {})
            update()
          } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT' || state === 'CLOSED') {
            connected = false
            connecting = false
            retryAt = performance.now() + 5000
            channel = null
            peers.clear()
            update()
            clearTimeout(watchdog)
            client.removeChannel(next).catch(() => {})
          }
        })
      watchdog = setTimeout(() => {
        if (channel === next && !connected) {
          channel = null
          connecting = false
          retryAt = performance.now() + 5000
          client.removeChannel(next).catch(() => {})
          update()
        }
      }, 12000)
    } catch (e) {
      connecting = false
      connected = false
      retryAt = performance.now() + 5000
      channel = null
      update()
      console.warn('Multiplayer connection', e)
    }
  }
  function start() {
    playing = true
    connect()
  }
  function tick() {
    if (!playing) return
    const now = performance.now()
    movePeers(peers, now)
    if (!channel && now >= retryAt) connect()
    if (!connected || now - last < 110) return
    last = now
    const car = carState()
    channel.send({ type: 'broadcast', event: 'car', payload: car }).catch(() => {})
    if (now >= trackAt) {
      trackAt = now + 6000
      channel.track({ car }).catch(() => {})
    }
    update()
  }
  async function init() {
    try {
      if (location.protocol === 'file:') {
        button.hidden = hud.hidden = true
        return
      }
      await loadSDK()
      client = window.supabase.createClient(URL, KEY, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        realtime: { params: { eventsPerSecond: 10 } },
      })
      ready = true
      if (playing) connect()
      update()
    } catch (e) {
      console.warn('Realtime unavailable', e)
      update()
    }
  }
  init()
  function stop() {
    clearTimeout(watchdog)
    const previous = channel
    channel = null
    connecting = playing = connected = false
    retryAt = last = 0
    peers.clear()
    if (previous) client.removeChannel(previous).catch(() => {})
    update()
  }
  window.addEventListener('pagehide', stop)
  return { peers, tick, start, stop }
}

let loading
// Both clients use the bundled SDK. Keep anonymous road traffic independent
// from the persistent Xen AI sign-in used by the admin panel.
export function loadSDK() {
  if (window.supabase) return Promise.resolve(window.supabase)
  if (!loading)
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = '../vendor/supabase.js'
      script.onload = () => resolve(window.supabase)
      script.onerror = () => {
        loading = undefined
        script.remove()
        reject(new Error('SDK unavailable'))
      }
      document.head.append(script)
    })
  return loading
}

let deferredPrompt = null;

export function register(onUpdate = () => {}) {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').then(registration => {
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (worker) worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) onUpdate('New version available, refresh');
        });
      });
    }).catch(() => {});
  });

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    window.dispatchEvent(new CustomEvent('samadhan-installable'));
  });
}

export async function promptInstall() {
  const prompt = deferredPrompt;
  deferredPrompt = null;
  if (!prompt) return;
  try {
    await prompt.prompt();
    await prompt.userChoice;
  } catch {
    // The browser may withdraw the install prompt while the page is open.
  }
}

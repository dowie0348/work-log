const assets = new URL('./vendor/messenger-ocr/', import.meta.url);
let enginePromise;

function loadEngine() {
  if (!enginePromise) {
    enginePromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('tesseract.min.js', assets).href;
      script.onload = () => window.Tesseract ? resolve(window.Tesseract) : reject(new Error('OCR not available'));
      script.onerror = () => { script.remove(); reject(new Error('OCR could not load')); };
      document.head.append(script);
    }).catch(error => { enginePromise = undefined; throw error; });
  }
  return enginePromise;
}

export async function readMessengerImage(image, { signal, onReading }) {
  let worker;
  let ended = false;
  let timer;
  let abort;
  const interrupted = new Promise((_, reject) => {
    abort = () => reject(new DOMException('OCR stopped', 'AbortError'));
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
    timer = window.setTimeout(() => reject(new Error('OCR timed out')), 120_000);
  });
  try {
    const recognition = (async () => {
      const engine = await loadEngine();
      if (ended || signal.aborted) return '';
      worker = await new Promise((resolve, reject) => {
        engine.createWorker(['kor', 'eng'], engine.OEM.LSTM_ONLY, {
          workerPath: new URL('worker.min.js', assets).href,
          corePath: assets.href,
          langPath: assets.href.replace(/\/$/, ''),
          workerBlobURL: false,
          cacheMethod: 'none',
          errorHandler: reject
        }).then(ready => {
          if (ended || signal.aborted) void ready.terminate();
          resolve(ready);
        }, reject);
      });
      if (ended || signal.aborted) return '';
      onReading();
      const canvas = document.createElement('canvas');
      const scale = Math.min(2, Math.max(1, 1500 / image.naturalWidth), 3200 / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const { data } = await worker.recognize(canvas);
      return data.text.replace(/\r\n?/g, '\n').trim();
    })();
    return await Promise.race([recognition, interrupted]);
  } finally {
    ended = true;
    window.clearTimeout(timer);
    signal.removeEventListener('abort', abort);
    if (worker) await worker.terminate();
  }
}

let ocrWorker = null;
let ocrReady = false;
let ocrInitError = null;
let ocrProgressCb = null;

function isTesseractAvailable() {
  return typeof Tesseract !== 'undefined' && Tesseract && typeof Tesseract.createWorker === 'function';
}

async function initOCR(onProgress) {
  if (ocrReady && ocrWorker) return true;
  if (ocrInitError) return false;
  if (!isTesseractAvailable()) {
    ocrInitError = 'OCR non disponibile: la libreria Tesseract.js non si è caricata. Controlla la connessione internet e ricarica la pagina.';
    return false;
  }
  try {
    ocrProgressCb = onProgress || null;
    ocrWorker = await Tesseract.createWorker('ita+eng', 1, {
      logger: (m) => {
        if (ocrProgressCb && m) {
          if (typeof m.progress === 'number') ocrProgressCb(m.status || 'elaborazione', m.progress);
        }
      }
    });
    ocrReady = true;
    return true;
  } catch (e) {
    ocrInitError = 'OCR non avviato: ' + (e && e.message ? e.message : 'errore sconosciuto') + '. Riprova o ricarica la pagina.';
    ocrWorker = null;
    ocrReady = false;
    return false;
  }
}

async function runOCR(file, onProgress) {
  if (!ocrReady) {
    const ok = await initOCR(onProgress);
    if (!ok) throw new Error(ocrInitError || 'OCR non disponibile');
  }
  if (onProgress) ocrProgressCb = onProgress;
  try {
    const { data } = await ocrWorker.recognize(file);
    return (data && data.text) ? data.text : '';
  } catch (e) {
    throw new Error('OCR fallito: ' + (e && e.message ? e.message : 'errore sconosciuto'));
  }
}

async function terminateOCR() {
  if (ocrWorker) {
    try { await ocrWorker.terminate(); } catch (e) {}
    ocrWorker = null;
    ocrReady = false;
  }
}

function resetOCRError() {
  ocrInitError = null;
}

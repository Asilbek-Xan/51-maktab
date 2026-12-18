// PDF.js 6.4.299 worker protocol. Read only the first two pages, entirely on device.
export async function pdfText(file: File, signal: AbortSignal) {
  const data = new Uint8Array(await file.arrayBuffer());
  if (signal.aborted) return '';
  const worker = new Worker('/vendor/pdfjs/pdf.worker.min.mjs', { type: 'module' });
  return new Promise<string>(resolve => {
    let text = '';
    let target = '';
    let pages = 0;
    let page = 0;
    const finish = () => {
      clearTimeout(timeout);
      worker.terminate();
      signal.removeEventListener('abort', finish);
      resolve(text);
    };
    const timeout = setTimeout(finish, 8000);
    signal.addEventListener('abort', finish);
    worker.onerror = finish;
    const send = (action: string, payload = {}) => worker.postMessage({
      sourceName: 'cv', targetName: target, action, ...payload,
    });
    const readPage = () => send('GetTextContent', {
      streamId: page + 1, desiredSize: 100000, data: { pageIndex: page, pageId: page },
    });
    worker.onmessage = ({ data: msg }) => {
      if (msg.action === 'ready') {
        worker.postMessage({
          sourceName: 'main', targetName: 'worker', action: 'GetDocRequest', callbackId: 1,
          data: { docId: 'cv', apiVersion: '6.4.299', data, evaluatorOptions: {
            useSystemFonts: true, useWorkerFetch: false, ignoreErrors: true, isEvalSupported: false,
          } },
        }, [data.buffer]);
      } else if (msg.callback === 1) {
        target = msg.data;
        send('Ready');
      } else if (msg.action === 'GetDoc') {
        pages = Math.min(2, msg.data.pdfInfo.numPages);
        readPage();
      } else if (msg.stream === 4) {
        for (const item of msg.chunk.items) {
          if (typeof item.str === 'string') text += item.str + (item.hasEOL ? '\n' : ' ');
          if (text.length > 32000) return finish();
        }
      } else if (msg.stream === 3) {
        text += '\n';
        if (++page < pages) readPage();
        else finish();
      } else if (msg.stream === 5 || msg.callback === 2 || ['DocException', 'PasswordRequest'].includes(msg.action)) {
        finish();
      } else if (msg.callbackId && msg.action) {
        worker.postMessage({ sourceName: 'cv', targetName: target, callbackId: msg.callbackId, callback: 1, data: null });
      }
    };
  });
}

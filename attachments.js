(() => {
  'use strict';

  const fileMemory = new Map();
  const localFile = window.location.protocol === 'file:';
  const messageOrigin = localFile ? '*' : window.location.origin;
  const sameOrigin = event => event.origin === window.location.origin || (localFile && event.origin === 'null');
  let fileDatabase;

  function openFileDatabase() {
    if (!fileDatabase) {
      fileDatabase = new Promise((resolve, reject) => {
        const request = indexedDB.open('4r-showcase-attachments', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('files');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(Error('附件存储暂不可用。'));
      });
    }
    return fileDatabase;
  }

  function stageFile(key, file) {
    fileMemory.set(key, file);
  }

  async function keepFile(key, file) {
    stageFile(key, file);
    try {
      const database = await openFileDatabase();
      await new Promise((resolve, reject) => {
        const transaction = database.transaction('files', 'readwrite');
        transaction.objectStore('files').put(file, key);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
      return true;
    } catch {
      return false;
    }
  }

  async function getFile(key) {
    if (fileMemory.has(key)) return fileMemory.get(key);
    try {
      const database = await openFileDatabase();
      return await new Promise((resolve, reject) => {
        const request = database.transaction('files').objectStore('files').get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } catch {
      return null;
    }
  }

  function presentationFormat(file) {
    if (file?.type === 'application/pdf' || /\.pdf$/i.test(file?.name)) return 'pdf';
    if (/\.pptx$/i.test(file?.name)) return 'pptx';
    if (/\.ppt$/i.test(file?.name)) return 'ppt';
    return '';
  }

  function viewerFormat(attachment) {
    const presentation = presentationFormat(attachment);
    if (presentation) return presentation;
    if (attachment.type?.startsWith('image/')) return 'image';
    if (attachment.type?.startsWith('video/')) return 'video';
    if (attachment.type === 'text/plain' || /\.txt$/i.test(attachment.name)) return 'text';
    return '';
  }

  function openAttachmentViewer(attachment, title) {
    const url = new URL('./attachment-viewer.html', window.location.href);
    const name = attachment.name || '附件';
    const parameters = new URLSearchParams({
      title: title || name,
      name,
      format: viewerFormat(attachment)
    });
    if (attachment.url) parameters.set('asset', attachment.url.replace(/^\.\//, ''));
    if (attachment.sample) parameters.set('sample', attachment.sample);
    const key = attachment.id;
    const token = key && Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join('-');
    if (key) {
      parameters.set('key', key);
      parameters.set('token', token);
    }
    url.hash = parameters.toString();
    const viewer = window.open(url.href, '_blank');
    if (!viewer) return false;
    if (key) {
      const expire = window.setTimeout(() => window.removeEventListener('message', sendFile), 15000);
      async function sendFile(event) {
        const port = event.ports[0];
        if (!port || event.source !== viewer || !sameOrigin(event) || event.data?.type !== '4r-read-attachment' || event.data.token !== token) return;
        window.removeEventListener('message', sendFile);
        window.clearTimeout(expire);
        port.postMessage(await getFile(key));
        port.close();
      }
      window.addEventListener('message', sendFile);
    }
    return true;
  }

  async function readViewerFile(key, token) {
    const opener = window.opener;
    if (!opener || !token) return getFile(key);
    const file = await new Promise(resolve => {
      const channel = new MessageChannel();
      const expire = window.setTimeout(() => finish(null), 2000);
      function finish(value) {
        window.clearTimeout(expire);
        channel.port1.close();
        resolve(value);
      }
      channel.port1.onmessage = event => finish(event.data instanceof Blob ? event.data : null);
      try {
        opener.postMessage({ type: '4r-read-attachment', token }, messageOrigin, [channel.port2]);
      } catch {
        channel.port2.close();
        finish(null);
      }
    });
    if (file) stageFile(key, file);
    return file || getFile(key);
  }

  window.TeachingFiles = {
    stageFile, keepFile, getFile, openAttachmentViewer, readViewerFile,
    isPresentationFile: attachment => Boolean(presentationFormat(attachment))
  };
})();

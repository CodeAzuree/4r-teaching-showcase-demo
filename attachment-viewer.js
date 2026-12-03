(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const parameters = new URLSearchParams(window.location.hash.slice(1));
  const name = parameters.get('name') || '附件';
  const title = parameters.get('title') || name;
  const format = parameters.get('format');
  const status = byId('status');
  const download = byId('download');
  const fullscreen = byId('fullscreen');
  byId('file-title').textContent = title;
  document.title = title + ' · 文件阅读';

  if (document.fullscreenEnabled) {
    fullscreen.hidden = false;
    fullscreen.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        // Browser or device settings can limit fullscreen.
      }
    });
    document.addEventListener('fullscreenchange', () => {
      fullscreen.textContent = document.fullscreenElement ? '退出全屏' : '全屏';
    });
  }

  function renderSlides(slides) {
    const canvas = byId('slide');
    const previous = byId('previous');
    const next = byId('next');
    let index = 0;
    function render() {
      const slide = slides[index];
      canvas.style.setProperty('--slide-ratio', slide.width / slide.height);
      canvas.replaceChildren(...slide.shapes.map(shape => {
        const box = document.createElement('div');
        box.className = 'slide-shape';
        Object.assign(box.style, shape.style);
        if (shape.url) {
          const image = document.createElement('img');
          image.src = shape.url;
          image.alt = '';
          box.append(image);
        }
        for (const paragraph of shape.paragraphs || []) {
          const text = document.createElement('p');
          text.textContent = paragraph.text;
          text.style.fontSize = paragraph.size + 'cqw';
          if (paragraph.bold) text.style.fontWeight = '700';
          if (paragraph.color) text.style.color = paragraph.color;
          box.append(text);
        }
        return box;
      }));
      previous.disabled = index === 0;
      next.disabled = index === slides.length - 1;
      byId('page').textContent = '第 ' + (index + 1) + ' / ' + slides.length + ' 页';
    }
    function advance(delta) {
      const target = index + delta;
      if (target >= 0 && target < slides.length) { index = target; render(); }
    }
    previous.addEventListener('click', () => advance(-1));
    next.addEventListener('click', () => advance(1));
    document.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') advance(-1);
      if (event.key === 'ArrowRight') advance(1);
    });
    render();
    status.hidden = true;
    byId('slides').hidden = false;
  }

  function showFileContent(content) {
    const container = byId('file-content');
    container.replaceChildren(content);
    container.hidden = false;
    status.hidden = true;
    content.addEventListener('error', () => {
      container.hidden = true;
      status.textContent = '此文件暂无法预览，可下载原文件。';
      status.hidden = false;
    });
  }

  async function openFile() {
    const asset = parameters.get('asset') || '';
    const key = parameters.get('key');
    let file = key && await window.TeachingFiles.readViewerFile(key, parameters.get('token'));
    if (parameters.get('sample') === 'teaching-review') file = window.getTeachingSamplePresentation();
    if (format === 'pdf' && file && file.type !== 'application/pdf') file = new Blob([file], { type: 'application/pdf' });
    // Only resolve the bundled PDF path supplied by the prototype.
    const url = file ? URL.createObjectURL(file) : asset === 'assets/4r-user-guide.pdf' ? './' + asset : '';
    if (!url) { status.textContent = '找不到文件，请从原页面重新打开。'; return; }
    download.href = url;
    download.download = name;
    download.hidden = false;
    if (format === 'pdf') {
      const pdf = byId('pdf');
      pdf.title = title;
      pdf.src = url + '#toolbar=0&navpanes=0&view=FitH';
      status.hidden = true;
      pdf.hidden = false;
    } else if (format === 'pptx' && file) {
      const deck = await window.readTeachingSlides(file);
      renderSlides(deck.slides);
    } else if (format === 'image' || format === 'video') {
      const media = document.createElement(format === 'image' ? 'img' : 'video');
      if (format === 'image') media.alt = name;
      else media.controls = true;
      showFileContent(media);
      media.src = url;
    } else if (format === 'text' && file) {
      const text = document.createElement('pre');
      text.textContent = await file.text();
      showFileContent(text);
    } else {
      status.textContent = '请下载文件后打开。';
    }
  }

  openFile().catch(() => {
    status.textContent = download.hidden ? '暂时无法打开文件，请从原页面重试。' : '此文件暂无法预览，可下载原文件。';
  });
})();

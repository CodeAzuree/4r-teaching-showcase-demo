(() => {
  'use strict';

  const { ref, onMounted, onBeforeUnmount } = Vue;
  const { ElMessage } = ElementPlus;
  const rasterTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const articleTags = ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'h1', 'h2', 'h3', 'h4', 'h5', 'ul', 'ol', 'li', 'blockquote', 'img', 'a', 'hr', 'span', 'div', 'table', 'tbody', 'thead', 'tr', 'td', 'th', 'pre', 'code'];

  function webLink(value, base) {
    try {
      const url = new URL(String(value ?? '').trim(), base);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }

  function imageLink(source) {
    const value = String(source ?? '').trim();
    if (/^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(value)) return value;
    if (/^(?:\.\/)?assets\/[\w-]+\.(?:jpe?g|png|webp|gif)$/i.test(value)) return value;
    return webLink(value);
  }

  function htmlFragment(html) {
    const fragment = window.DOMPurify.sanitize(html || '', {
      ALLOWED_TAGS: articleTags,
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'colspan', 'rowspan'],
      ALLOW_DATA_ATTR: false,
      ALLOW_ARIA_ATTR: false,
      RETURN_DOM_FRAGMENT: true
    });
    for (const image of fragment.querySelectorAll('img')) {
      const source = imageLink(image.getAttribute('src'));
      if (source) image.setAttribute('src', source);
      else image.remove();
    }
    for (const link of fragment.querySelectorAll('a')) {
      const url = webLink(link.getAttribute('href'));
      if (url) {
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      } else {
        link.removeAttribute('href');
      }
    }
    return fragment;
  }

  function cleanHtml(html) {
    const container = document.createElement('div');
    container.append(htmlFragment(html));
    return container.innerHTML;
  }

  function hasArticleContent(html, ignoreHeadings = false) {
    const fragment = htmlFragment(html);
    if (ignoreHeadings) fragment.querySelectorAll('h1, h2, h3, h4, h5').forEach(heading => heading.remove());
    return Boolean(fragment.textContent.trim() || fragment.querySelector('img'));
  }

  const toBlob = (canvas, quality) => new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('无法导出图片。')), 'image/jpeg', quality);
  });

  function loadImage(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(Error('无法读取图片。'));
      image.src = source;
    });
  }

  async function articleImage(file) {
    if (!rasterTypes.includes(file.type)) throw Error('请选择 JPEG、PNG、WebP 或 GIF 图片。');
    const url = URL.createObjectURL(file);
    try {
      const image = await loadImage(url);
      const scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', .78);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function legacyArticle(blocks, body, keepImage) {
    const container = document.createElement('div');
    for (const block of (blocks?.length ? blocks : [{ type: 'text', text: body }])) {
      if (block.type === 'image') {
        let source = imageLink(block.media?.url);
        if (!source && block.media?.id) {
          try {
            const file = await window.TeachingFiles.getFile(block.media.id);
            if (file) source = await articleImage(file);
          } catch { /* Unconverted case images can still be displayed as attachments. */ }
        }
        if (!source) {
          if (block.media) keepImage?.(block);
          continue;
        }
        const line = document.createElement('p');
        const image = document.createElement('img');
        image.src = source;
        image.alt = block.text || block.media?.name || '';
        line.append(image);
        container.append(line);
        if (block.text) addText('p', block.text);
      } else {
        if (block.heading) addText('h2', block.heading);
        for (const paragraph of String(block.text || '').split(/\n+/)) if (paragraph.trim()) addText('p', paragraph);
      }
    }
    function addText(tag, value) {
      const element = document.createElement(tag);
      element.textContent = value;
      container.append(element);
    }
    return container.innerHTML;
  }

  const ArticleEditor = {
    template: '#article-editor-template',
    props: { modelValue: String, placeholder: { type: String, default: '在这里编写图文正文…' } },
    emits: ['update:modelValue'],
    setup(props, { emit }) {
      const toolbarHost = ref(null);
      const editorHost = ref(null);
      let editor;
      let toolbar;
      onMounted(() => {
        const api = window.wangEditor;
        api.i18nChangeLanguage('zh-CN');
        editor = api.createEditor({
          selector: editorHost.value,
          html: cleanHtml(props.modelValue),
          config: {
            placeholder: props.placeholder,
            onChange(instance) {
              const html = instance.getHtml();
              if (html !== props.modelValue) emit('update:modelValue', html);
            },
            customPaste(instance, event) {
              const clipboard = event.clipboardData;
              const file = Array.from(clipboard?.files || []).find(entry => rasterTypes.includes(entry.type));
              if (file) {
                event.preventDefault();
                articleImage(file).then(source => {
                  if (editor === instance) instance.dangerouslyInsertHtml('<p><img src="' + source + '"></p>');
                }).catch(error => ElMessage.warning(error.message));
                return false;
              }
              const html = clipboard?.getData('text/html');
              if (!html) return true;
              event.preventDefault();
              instance.dangerouslyInsertHtml(cleanHtml(html));
              return false;
            },
            MENU_CONF: {
              uploadImage: {
                allowedFileTypes: rasterTypes,
                async customUpload(file, insert) {
                  const current = editor;
                  try {
                    const source = await articleImage(file);
                    if (editor === current && editor) insert(source);
                  } catch (error) {
                    ElMessage.warning(error.message);
                  }
                }
              }
            }
          }
        });
        toolbar = api.createToolbar({
          editor, selector: toolbarHost.value,
          config: { toolbarKeys: ['headerSelect', 'bold', 'italic', 'underline', '|', 'bulletedList', 'numberedList', 'blockquote', '|', 'insertLink', 'uploadImage', '|', 'undo', 'redo'] }
        });
      });
      onBeforeUnmount(() => {
        const current = editor;
        editor = null;
        toolbar?.destroy?.();
        current?.destroy();
      });
      return { toolbarHost, editorHost };
    }
  };

  function coverTarget(item) {
    if (item.type === 'link') return webLink(item.url);
    if (item.type !== 'attachment') return '';
    const { id, url, sample } = item.attachment || {};
    return id || url || sample || '';
  }

  function bundledCover(attachment) {
    if (attachment?.url?.replace(/^\.\//, '') === 'assets/4r-user-guide.pdf') {
      return { url: './assets/4r-guide-cover.jpg', type: 'image/jpeg', source: 'pdf', name: 'PDF 首页快照' };
    }
    if (attachment?.sample === 'teaching-review') {
      return { url: './assets/4r-slides-cover.jpg', type: 'image/jpeg', source: 'pptx', name: 'PPTX 首页快照' };
    }
    return null;
  }

  function coverFor(item, configured) {
    if (!item) return null;
    if (configured && (!configured.target || configured.target === coverTarget(item))) return configured;
    if (item.type === 'attachment') return bundledCover(item.attachment);
    if (item.type !== 'article' && !item.body) return null;
    const image = item.articleHtml !== undefined && htmlFragment(item.articleHtml).querySelector('img')?.getAttribute('src');
    if (image) return { url: image, type: 'image/jpeg', source: 'article', name: '正文首图' };
    if (item.articleHtml === undefined) {
      const block = item.blocks?.find(entry => entry.type === 'image' && entry.media);
      if (block) return { ...block.media, source: 'article' };
    }
    return item.cover ? { url: item.cover, type: 'image/jpeg', source: 'article', name: '稿件封面' } : null;
  }

  let pdfLibrary;
  function loadPdfLibrary() {
    pdfLibrary ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './vendor/pdf-cover.min.js';
      script.onload = () => resolve(window.TeachingPDF);
      script.onerror = () => { pdfLibrary = null; script.remove(); reject(Error('PDF 快照组件加载失败。')); };
      document.head.append(script);
    });
    return pdfLibrary;
  }

  async function pdfSnapshot(file) {
    const api = await loadPdfLibrary();
    const task = api.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      isEvalSupported: false, useWasm: false, disableFontFace: true, useSystemFonts: false
    });
    let timeout;
    async function render() {
      const pdf = await task.promise;
      const page = await pdf.getPage(1);
      const initial = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 1440 / Math.max(initial.width, initial.height) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      // Offscreen captures should not wait on the browser's animation frames.
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport, intent: 'print' }).promise;
      return toBlob(canvas, .88);
    }
    try {
      return await Promise.race([render(), new Promise((_, reject) => {
        timeout = setTimeout(() => reject(Error('PDF 快照生成超时，可上传封面图片。')), 12000);
      })]);
    } finally {
      clearTimeout(timeout);
      task.destroy().catch(() => {});
    }
  }

  async function slideSnapshot(file) {
    const deck = await window.readTeachingSlides(file, 1);
    try {
      const slide = deck.slides[0];
      const canvas = document.createElement('canvas');
      const scale = 1280 / Math.max(slide.width, slide.height);
      canvas.width = Math.max(1, Math.round(slide.width * scale));
      canvas.height = Math.max(1, Math.round(slide.height * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      for (const shape of slide.shapes) {
        const x = parseFloat(shape.style.left) / 100 * canvas.width;
        const y = parseFloat(shape.style.top) / 100 * canvas.height;
        const w = parseFloat(shape.style.width) / 100 * canvas.width;
        const h = parseFloat(shape.style.height) / 100 * canvas.height;
        if (shape.url) {
          const image = await loadImage(shape.url);
          const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
          context.drawImage(image, x, y, image.naturalWidth * scale, image.naturalHeight * scale);
        }
        context.save();
        context.beginPath();
        context.rect(x, y, w, h);
        context.clip();
        context.textBaseline = 'top';
        let top = y;
        for (const paragraph of shape.paragraphs || []) {
          const size = paragraph.size * canvas.width / 100;
          context.fillStyle = paragraph.color || '#152338';
          context.font = `${paragraph.bold ? 700 : 400} ${size}px sans-serif`;
          for (const line of paragraph.text.split('\n')) {
            context.fillText(line, x, top, w);
            top += size * 1.23;
          }
        }
        context.restore();
      }
      return await toBlob(canvas, .88);
    } finally {
      deck.urls.forEach(url => URL.revokeObjectURL(url));
    }
  }

  function snapshotFormat(attachment) {
    if (attachment?.type === 'application/pdf' || /\.pdf$/i.test(attachment?.name)) return 'pdf';
    if (/\.pptx$/i.test(attachment?.name)) return 'pptx';
    return '';
  }

  async function captureCover(item) {
    const existing = bundledCover(item.attachment);
    if (existing) return { cover: { ...existing, target: coverTarget(item) } };
    const format = snapshotFormat(item.attachment);
    const file = item.attachment?.id && await window.TeachingFiles.getFile(item.attachment.id);
    if (!file || !format) throw Error('请选择已上传的 PDF 或 PPTX 文件。');
    const blob = await (format === 'pdf' ? pdfSnapshot(file) : slideSnapshot(file));
    return { blob, cover: { source: format, type: blob.type, name: format.toUpperCase() + ' 首页快照', target: coverTarget(item) } };
  }

  async function shareCover(value) {
    const target = webLink(value);
    if (!target) throw Error('请先填写完整网页链接。');
    try {
      const signal = AbortSignal.timeout(8000);
      const response = await fetch(target, { credentials: 'omit', referrerPolicy: 'no-referrer', signal });
      if (!response.ok) throw Error();
      const template = document.createElement('template');
      template.innerHTML = await response.text();
      const image = template.content.querySelector('meta[property="og:image:secure_url"], meta[property="og:image"], meta[name="twitter:image"]');
      const url = image?.content && webLink(image.content, response.url || target);
      if (!url) throw Error();
      if (signal.aborted) throw Error();
      await Promise.race([loadImage(url), new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      })]);
      return { url, type: 'image/jpeg', source: 'share', name: '网页分享图', target };
    } catch {
      throw Error('原网页未提供可读取的分享图，可手动上传截图。');
    }
  }

  const sourceLabels = { pdf: 'PDF 首页快照', pptx: 'PPTX 首页快照', share: '网页分享图', upload: '手动上传', article: '稿件图片' };
  window.TeachingResourceContent = {
    ArticleEditor, cleanHtml, hasArticleContent, legacyArticle, webLink,
    coverFor, coverTarget, captureCover, shareCover, snapshotFormat,
    coverSource: cover => sourceLabels[cover?.source] || '默认背景'
  };
})();

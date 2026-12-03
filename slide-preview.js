(() => {
  'use strict';

  const decode = new TextDecoder();
  const parser = new DOMParser();
  const textNodes = (node, name) => Array.from(node.getElementsByTagNameNS('*', name));
  const first = (node, name) => textNodes(node, name)[0];

  async function openArchive(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const view = new DataView(bytes.buffer);
    const entries = new Map();
    let end = bytes.length - 22;
    const limit = Math.max(0, end - 65535);
    while (end >= limit && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < limit) throw Error('无法读取演示文稿。');
    const count = view.getUint16(end + 10, true);
    let offset = view.getUint32(end + 16, true);
    for (let i = 0; i < count; i++) {
      if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) break;
      const nameSize = view.getUint16(offset + 28, true);
      const name = decode.decode(bytes.subarray(offset + 46, offset + 46 + nameSize));
      entries.set(name, {
        method: view.getUint16(offset + 10, true),
        size: view.getUint32(offset + 20, true),
        fullSize: view.getUint32(offset + 24, true),
        offset: view.getUint32(offset + 42, true)
      });
      offset += 46 + nameSize + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
    }
    async function read(name) {
      const entry = entries.get(name);
      if (!entry || entry.offset + 30 > bytes.length || entry.fullSize > 50 * 1024 * 1024) return null;
      const start = entry.offset + 30 + view.getUint16(entry.offset + 26, true) + view.getUint16(entry.offset + 28, true);
      const payload = bytes.subarray(start, start + entry.size);
      if (entry.method === 0) return new Blob([payload]);
      if (entry.method !== 8) return null;
      return new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    }
    async function xml(name) {
      const payload = await read(name);
      return payload ? parser.parseFromString(await payload.text(), 'application/xml') : null;
    }
    return { read, xml, names: [...entries.keys()] };
  }

  function relationValue(node) {
    return node?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') ||
      node?.getAttribute('r:id');
  }

  async function relations(archive, folder, filename) {
    const doc = await archive.xml(folder + '/_rels/' + filename + '.rels');
    return new Map(doc ? textNodes(doc, 'Relationship')
      .filter(item => item.getAttribute('TargetMode') !== 'External')
      .map(item => [item.getAttribute('Id'),
        new URL(item.getAttribute('Target'), 'https://pptx.local/' + folder + '/').pathname.slice(1)]) : []);
  }

  function geometry(shape, width, height, fallback) {
    const transform = first(shape, 'xfrm');
    const position = transform && first(transform, 'off');
    const size = transform && first(transform, 'ext');
    if (!position || !size) return { left: '7%', top: (8 + fallback * 14) + '%', width: '86%', height: '14%' };
    return {
      left: Number(position.getAttribute('x')) / width * 100 + '%',
      top: Number(position.getAttribute('y')) / height * 100 + '%',
      width: Number(size.getAttribute('cx')) / width * 100 + '%',
      height: Number(size.getAttribute('cy')) / height * 100 + '%'
    };
  }

  function slideParagraph(node, shapeStyle, width) {
    const styles = [first(node, 'rPr'), first(node, 'defRPr'), shapeStyle].filter(Boolean);
    const attribute = name => styles.map(style => style.getAttribute(name)).find(value => value !== null);
    const points = (Number(attribute('sz')) || 2000) / 100;
    const rgb = styles.map(style => first(style, 'srgbClr')?.getAttribute('val')).find(value => /^[a-f0-9]{6}$/i.test(value));
    return {
      text: textNodes(node, 't').map(child => child.textContent).join(''),
      size: Math.min(12, Math.max(.85, points * 12700 / width * 100)),
      bold: ['1', 'true'].includes(attribute('b')),
      color: rgb ? '#' + rgb : undefined
    };
  }

  const imageTypes = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp' };
  window.readTeachingSlides = async (file, limit) => {
    const archive = await openArchive(file);
    const presentation = await archive.xml('ppt/presentation.xml');
    if (!presentation) throw Error('未找到幻灯片清单。');
    const deckRelations = await relations(archive, 'ppt', 'presentation.xml');
    const ordering = textNodes(presentation, 'sldId').map(node => deckRelations.get(relationValue(node))).filter(Boolean);
    const slidePaths = ordering.length ? ordering : archive.names
      .filter(path => /^ppt\/slides\/slide\d+\.xml$/.test(path))
      .sort((a, b) => Number(a.match(/(\d+)\.xml$/)[1]) - Number(b.match(/(\d+)\.xml$/)[1]));
    const format = first(presentation, 'sldSz');
    const width = Number(format?.getAttribute('cx')) || 12192000;
    const height = Number(format?.getAttribute('cy')) || 6858000;
    const slides = [];
    const urls = [];
    try {
      for (const path of slidePaths.slice(0, limit ?? slidePaths.length)) {
        const doc = await archive.xml(path);
        if (!doc) continue;
        const slash = path.lastIndexOf('/');
        const links = await relations(archive, path.slice(0, slash), path.slice(slash + 1));
        const shapes = [];
        const tree = first(doc, 'spTree');
        if (!tree) continue;
        for (const node of tree.children) {
          const style = geometry(node, width, height, shapes.length);
          if (node.localName === 'sp') {
            const shapeStyle = first(node, 'defRPr');
            const paragraphs = textNodes(node, 'p').map(p => slideParagraph(p, shapeStyle, width)).filter(p => p.text.trim());
            if (paragraphs.length) shapes.push({ style, paragraphs });
          } else if (node.localName === 'pic') {
            const blip = first(node, 'blip');
            const rel = blip?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') || blip?.getAttribute('r:embed');
            const path = links.get(rel);
            const mime = imageTypes[path?.split('.').pop()?.toLowerCase()];
            const image = mime && await archive.read(path);
            if (image) {
              const url = URL.createObjectURL(new Blob([image], { type: mime }));
              urls.push(url);
              shapes.push({ style, url });
            }
          }
        }
        slides.push({ width, height, shapes });
      }
      if (!slides.length) throw Error('没有可显示的幻灯片。');
      return { slides, urls };
    } catch (error) {
      urls.forEach(url => URL.revokeObjectURL(url));
      throw error;
    }
  };
})();

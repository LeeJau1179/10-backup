const { Plugin } = require('obsidian');
const selector = '.scene-card[data-path],.timeline-card';
function grade(value) {
  const n = Math.abs(Number(value));
  if (!Number.isInteger(n) || n > 10 || n < 4) return '';
  return n >= 9 ? 'S' : n >= 7 ? 'A' : n === 6 ? 'B' : 'C';
}
module.exports = class Intensity extends Plugin {
  onload() {
    const { workspace, metadataCache } = this.app;
    const observers = new Map();
    const draw = card => {
      const path = card.closest('[data-path]')?.dataset.path;
      const fm = path && metadataCache.getCache(path)?.frontmatter;
      const rank = fm?.type === 'scene' ? grade(fm.intensity) : '';
      if (rank) card.dataset.slRank = rank;
      else delete card.dataset.slRank;
    };
    function scan(doc) {
      doc.querySelectorAll(selector).forEach(draw);
    }
    function attach(doc) {
      if (observers.has(doc)) return;
      const observer = new doc.defaultView.MutationObserver(records => {
        for (const r of records) {
          if (r.type === 'attributes') {
            draw(r.target);
            r.target.querySelectorAll(selector).forEach(draw);
          } else for (const el of r.addedNodes) {
            if (el.nodeType !== 1) continue;
            if (el.matches(selector)) draw(el);
            el.querySelectorAll(selector).forEach(draw);
          }
        }
      });
      observer.observe(doc.body, {subtree:true, childList:true, attributes:true, attributeFilter:['data-path']});
      observers.set(doc,observer);
      scan(doc);
    }
    function detach(doc) {
      observers.get(doc)?.disconnect();
      observers.delete(doc);
      doc.querySelectorAll('[data-sl-rank]').forEach(el => delete el.dataset.slRank);
    }
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => observers.forEach((_,doc) => scan(doc)), 80);
    };
    this.register(() => { clearTimeout(timer); observers.forEach((_,doc) => detach(doc)); });
    this.registerEvent(metadataCache.on('changed',refresh));
    this.registerEvent(metadataCache.on('resolved',refresh));
    this.registerEvent(workspace.on('window-open',(_,win)=>attach(win.document)));
    this.registerEvent(workspace.on('window-close',(_,win)=>detach(win.document)));
    attach(document);
    workspace.iterateAllLeaves(leaf=>attach(leaf.containerEl.ownerDocument));
  }
};

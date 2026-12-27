const { Plugin, Menu, setIcon, setTooltip } = require("obsidian");

const PLOTLINES_VIEW_TYPE = "story-line-storyline";
const PATCH_FLAG = "__slPlotlinesUxPatched";

function isNumericValue(v) {
  if (typeof v === "number") return Number.isFinite(v);
  if (typeof v === "string") return v.trim() !== "" && !Number.isNaN(Number(v));
  return false;
}

function compareNumOrStr(a, b) {
  const emptyA = a == null || a === "";
  const emptyB = b == null || b === "";
  if (emptyA && emptyB) return 0;
  if (emptyA) return 1;
  if (emptyB) return -1;
  if (isNumericValue(a) && isNumericValue(b)) return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

function compareScenes(a, b) {
  const actCmp = compareNumOrStr(a.act, b.act);
  if (actCmp !== 0) return actCmp;
  const chCmp = compareNumOrStr(a.chapter, b.chapter);
  if (chCmp !== 0) return chCmp;
  return (a.sequence ?? 0) - (b.sequence ?? 0);
}

function normalizeTag(tag) {
  return String(tag || "").trim().toLowerCase();
}

function formatActShortLabel(actNum) {
  if (actNum === 0) return "序幕";
  if (actNum === 99) return "尾声";
  return `第 ${actNum} 幕`;
}

function clamp(val, min, max) {
  if (max < min) return min;
  return Math.max(min, Math.min(max, val));
}

function positionPopover(popoverEl, anchorRect, doc) {
  const win = doc.defaultView || window;
  const vw = win.innerWidth || 1200;
  const vh = win.innerHeight || 800;
  const margin = 12;

  popoverEl.style.left = "0px";
  popoverEl.style.top = "0px";
  const popRect = popoverEl.getBoundingClientRect();

  let left = anchorRect.left;
  if (left + popRect.width > vw - margin) {
    left = anchorRect.right - popRect.width;
  }
  left = clamp(left, margin, Math.max(margin, vw - popRect.width - margin));

  let top = anchorRect.bottom + 6;
  if (top + popRect.height > vh - margin && anchorRect.top - popRect.height - 6 >= margin) {
    top = anchorRect.top - popRect.height - 6;
  }
  top = clamp(top, margin, Math.max(margin, vh - popRect.height - margin));

  popoverEl.style.left = `${Math.round(left)}px`;
  popoverEl.style.top = `${Math.round(top)}px`;
}

class StoryLinePlotlinesUxPlugin extends Plugin {
  onload() {
    this.unloading = false;
    this.patchedProtos = new Map(); // proto -> { renderView, renderSubwayMap }
    this.viewStates = new WeakMap(); // view -> state
    this.activePopovers = new Set(); // { close() }

    this.registerEvent(
      this.app.workspace.on("layout-change", () => this.ensureAllViewsPatched())
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => this.ensureAllViewsPatched())
    );

    this.app.workspace.onLayoutReady(() => {
      if (!this.unloading) this.ensureAllViewsPatched();
    });

    this.ensureAllViewsPatched();
  }

  onunload() {
    this.unloading = true;
    for (const pop of Array.from(this.activePopovers)) {
      try {
        pop.close();
      } catch (_) {}
    }
    this.activePopovers.clear();

    for (const [proto, originals] of this.patchedProtos.entries()) {
      try {
        if (originals.renderView) proto.renderView = originals.renderView;
        if (originals.renderSubwayMap) proto.renderSubwayMap = originals.renderSubwayMap;
        delete proto[PATCH_FLAG];
      } catch (_) {}
    }
    this.patchedProtos.clear();

    const leaves = this.app.workspace.getLeavesOfType(PLOTLINES_VIEW_TYPE);
    for (const leaf of leaves) {
      const view = leaf?.view;
      const state = view && this.viewStates.get(view);
      if (state) {
        this.cleanupViewListeners(state);
      }
      if (view && typeof view.refresh === "function") {
        try {
          view.refresh();
        } catch (_) {}
      }
    }
  }

  getViewState(view) {
    let state = this.viewStates.get(view);
    if (!state) {
      state = {
        rootScrollTop: 0,
        rootScrollLeft: 0,
        contentScrollTop: 0,
        contentScrollLeft: 0,
        subwayScrollLeft: 0,
        subwayScrollTop: 0,
        hasSavedScroll: false,
        wasAllHiddenEmpty: false,
        lastProjectPath: null,
        lastArcFilter: null,
        lastScenes: [],
        acts: [],
        labelWidth: 160,
        colWidth: 220,
        allGroupedTags: [],
        visibleTags: [],
        groupedMap: new Map(),
        tagColors: new Map(),
        anchorSeq: null,
        anchorAct: null,
        pendingJumpScrollLeft: null,
        pendingHighlightIdx: null,
        preSoloHidden: null,
        filterPopover: null,
        jumpPopover: null,
        scrollCleanup: null,
        rafRestoreId: null,
      };
      this.viewStates.set(view, state);
    }
    return state;
  }

  cleanupViewListeners(state) {
    if (state.scrollCleanup) {
      try {
        state.scrollCleanup();
      } catch (_) {}
      state.scrollCleanup = null;
    }
    if (state.rafRestoreId != null) {
      try {
        cancelAnimationFrame(state.rafRestoreId);
      } catch (_) {}
      state.rafRestoreId = null;
    }
    if (state.filterPopover) {
      try {
        state.filterPopover.close();
      } catch (_) {}
      state.filterPopover = null;
    }
    if (state.jumpPopover) {
      try {
        state.jumpPopover.close();
      } catch (_) {}
      state.jumpPopover = null;
    }
  }

  ensureAllViewsPatched() {
    if (this.unloading) return;
    const leaves = this.app.workspace.getLeavesOfType(PLOTLINES_VIEW_TYPE);
    for (const leaf of leaves) {
      const view = leaf?.view;
      if (!view) continue;
      const proto = Object.getPrototypeOf(view);
      if (!proto || typeof proto.renderView !== "function") continue;
      const newlyPatched = this.patchPrototype(proto);
      const alreadyEnhanced = Boolean(
        view.rootContainer?.querySelector(".sl-ux-filter-btn, .sl-ux-jump-bar, .sl-ux-all-hidden")
      );
      if (newlyPatched || !alreadyEnhanced) {
        if (view.rootContainer) {
          try {
            view.renderView(view.rootContainer);
          } catch (err) {
            console.error("[storyline-plotlines-ux] initial enhance failed:", err);
          }
        }
      }
    }
  }

  patchPrototype(proto) {
    if (proto[PATCH_FLAG]) return false;
    const plugin = this;
    const origRenderView = proto.renderView;
    const origRenderSubwayMap = proto.renderSubwayMap;

    this.patchedProtos.set(proto, {
      renderView: origRenderView,
      renderSubwayMap: origRenderSubwayMap,
    });
    proto[PATCH_FLAG] = true;

    if (typeof origRenderSubwayMap === "function") {
      proto.renderSubwayMap = function (contentEl, allScenes, groupedMap, visibleTags) {
        return plugin.handleRenderSubwayMap(
          this,
          origRenderSubwayMap,
          contentEl,
          allScenes,
          groupedMap,
          visibleTags
        );
      };
    }

    proto.renderView = function (container) {
      return plugin.handleRenderView(this, origRenderView, container);
    };

    return true;
  }

  getAllPlotlineTags(view, state) {
    const queryTags =
      (view.sceneManager?.queryService?.getAllTags &&
        view.sceneManager.queryService.getAllTags()) ||
      [];
    const merged = new Set([...queryTags, ...(state.allGroupedTags || [])]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
  }

  getVisibleTagsAmongAll(view, allTags) {
    const hidden = view.hiddenPlotlines || new Set();
    return allTags.filter((t) => !hidden.has(t));
  }

  captureScrollState(view, container, state) {
    const root = view.rootContainer || container;
    if (!root) return;

    const projectPath = view.sceneManager?.activeProject?.filePath || null;
    if (state.lastProjectPath && projectPath && state.lastProjectPath !== projectPath) {
      state.rootScrollTop = 0;
      state.rootScrollLeft = 0;
      state.contentScrollTop = 0;
      state.contentScrollLeft = 0;
      state.subwayScrollLeft = 0;
      state.subwayScrollTop = 0;
      state.hasSavedScroll = false;
      state.wasAllHiddenEmpty = false;
      state.anchorSeq = null;
      state.anchorAct = null;
      state.preSoloHidden = null;
      state.lastProjectPath = projectPath;
      return;
    }
    state.lastProjectPath = projectPath;

    const content = root.querySelector(".story-line-storyline-content");
    const wrap = root.querySelector(".subway-map-wrapper");

    if (!state.wasAllHiddenEmpty) {
      state.rootScrollTop = root.scrollTop;
      state.rootScrollLeft = root.scrollLeft;
      if (content) {
        state.contentScrollTop = content.scrollTop;
        state.contentScrollLeft = content.scrollLeft;
      }
      state.hasSavedScroll = true;
    }

    if (wrap && wrap.scrollWidth > 0) {
      state.subwayScrollLeft = wrap.scrollLeft;
      state.subwayScrollTop = wrap.scrollTop;
      state.hasSavedScroll = true;
      this.updateAnchorFromScroll(state, wrap.scrollLeft);
    }
  }

  updateAnchorFromScroll(state, scrollLeft) {
    const scenes = state.lastScenes;
    if (!scenes || scenes.length === 0) return;
    const colWidth = state.colWidth || 220;
    const idx = clamp(Math.floor((scrollLeft + colWidth * 0.25) / colWidth), 0, scenes.length - 1);
    const scene = scenes[idx];
    if (scene) {
      state.anchorSeq = Number(scene.sequence) || 0;
      state.anchorAct = Number(scene.act) || 0;
    }
  }

  computeSubwayScenes(allScenes) {
    const tagged = (allScenes || []).filter((s) => s.tags && s.tags.length > 0);
    const dedup = [];
    const seen = new Set();
    for (const s of tagged) {
      if (!seen.has(s.filePath)) {
        seen.add(s.filePath);
        dedup.push(s);
      }
    }
    dedup.sort(compareScenes);
    return dedup;
  }

  computeActs(scenes, view) {
    const byAct = new Map();
    scenes.forEach((scene, idx) => {
      const actNum = Number(scene.act) || 0;
      if (!byAct.has(actNum)) {
        byAct.set(actNum, {
          actNum,
          firstIdx: idx,
          lastIdx: idx,
          count: 0,
          minSeq: scene.sequence,
          maxSeq: scene.sequence,
        });
      }
      const entry = byAct.get(actNum);
      entry.lastIdx = idx;
      entry.count += 1;
      entry.maxSeq = scene.sequence;
    });

    const actLabels =
      view.sceneManager?.activeProject?.actLabels ||
      view.plugin?.settings?.actLabels ||
      {};

    return Array.from(byAct.values())
      .sort((a, b) => a.actNum - b.actNum)
      .map((entry) => ({
        ...entry,
        shortLabel: formatActShortLabel(entry.actNum),
        customLabel: actLabels[String(entry.actNum)] || actLabels[entry.actNum] || "",
      }));
  }

  handleRenderSubwayMap(view, origRenderSubwayMap, contentEl, allScenes, groupedMap, visibleTags) {
    const state = this.getViewState(view);
    state.groupedMap = groupedMap || new Map();
    state.allGroupedTags = Array.from(state.groupedMap.keys());
    state.visibleTags = Array.isArray(visibleTags) ? [...visibleTags] : [];

    const subwayScenes = this.computeSubwayScenes(allScenes);
    state.lastScenes = subwayScenes;
    state.acts = this.computeActs(subwayScenes, view);

    // Handle "all hidden" gracefully without falling back to blank list view
    if (
      state.visibleTags.length === 0 &&
      state.groupedMap.size > 0 &&
      view.hiddenPlotlines &&
      view.hiddenPlotlines.size > 0
    ) {
      state.wasAllHiddenEmpty = true;
      this.renderAllHiddenEmptyState(view, contentEl, state);
      return;
    }

    state.wasAllHiddenEmpty = false;
    origRenderSubwayMap.call(view, contentEl, allScenes, groupedMap, visibleTags);

    // Inspect rendered geometry & harvest plotline colors
    const wrap = contentEl.querySelector(".subway-map-wrapper");
    if (wrap) {
      const labelCol = wrap.querySelector(".subway-label-col");
      const parsedLabelW = labelCol ? parseFloat(labelCol.style.width) : NaN;
      state.labelWidth = Number.isFinite(parsedLabelW) && parsedLabelW > 0 ? parsedLabelW : 160;

      const svg = wrap.querySelector("svg");
      const svgW = svg ? parseFloat(svg.getAttribute("width")) : NaN;
      if (Number.isFinite(svgW) && subwayScenes.length > 0) {
        const inferredColW = (svgW - state.labelWidth - 60) / subwayScenes.length;
        state.colWidth =
          Number.isFinite(inferredColW) && inferredColW > 40 ? inferredColW : 220;
      } else {
        state.colWidth = 220;
      }

      this.enhanceLaneLabels(view, wrap, state);
    }
  }

  renderAllHiddenEmptyState(view, contentEl, state) {
    const total = this.getAllPlotlineTags(view, state).length;
    const box = contentEl.createDiv({
      cls: "sl-ux-all-hidden",
      attr: { "data-no-translate": "" },
    });
    const iconWrap = box.createDiv({ cls: "sl-ux-all-hidden-icon" });
    setIcon(iconWrap, "eye-off");
    box.createDiv({
      cls: "sl-ux-all-hidden-title",
      text: `已隐藏全部 ${total} 条故事线`,
    });
    box.createDiv({
      cls: "sl-ux-all-hidden-desc",
      text: "在筛选面板中勾选想看的故事线即可恢复显示，当前浏览位置会自动保留。",
    });
    const actions = box.createDiv({ cls: "sl-ux-all-hidden-actions" });

    const showAllBtn = actions.createEl("button", {
      cls: "mod-cta",
      text: "显示全部故事线",
    });
    showAllBtn.addEventListener("click", () => {
      view.hiddenPlotlines.clear();
      state.preSoloHidden = null;
      this.syncOpenFilterPopover(view, state);
      view.refresh();
    });

    const openFilterBtn = actions.createEl("button", {
      text: "打开筛选面板",
    });
    openFilterBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const filterBtn = view.rootContainer?.querySelector(".sl-ux-filter-btn") || openFilterBtn;
      this.openFilterPopover(view, state, filterBtn);
    });
  }

  handleRenderView(view, origRenderView, container) {
    const state = this.getViewState(view);

    // Disconnect old scroll listeners before DOM gets emptied
    if (state.scrollCleanup) {
      try {
        state.scrollCleanup();
      } catch (_) {}
      state.scrollCleanup = null;
    }
    if (state.rafRestoreId != null) {
      try {
        cancelAnimationFrame(state.rafRestoreId);
      } catch (_) {}
      state.rafRestoreId = null;
    }

    const prevArcFilter = state.lastArcFilter;
    this.captureScrollState(view, container, state);

    origRenderView.call(view, container);

    const root = view.rootContainer || container;
    if (!root) return;

    if (view.plotlineViewMode === "subway") {
      this.upgradeFilterButton(view, root, state);
      this.renderQuickJumpBar(view, root, state);
    } else {
      state.wasAllHiddenEmpty = false;
      if (state.filterPopover) state.filterPopover.close();
      if (state.jumpPopover) state.jumpPopover.close();
    }

    this.restoreScrollPosition(view, root, state, prevArcFilter);
    this.bindScrollTracking(view, root, state);
    state.lastArcFilter = view.arcAnchorFilter;

    // Keep open filter popover synced & anchored to the newly created button
    if (state.filterPopover) {
      const newFilterBtn = root.querySelector(".sl-ux-filter-btn");
      if (newFilterBtn) state.filterPopover.anchorEl = newFilterBtn;
      this.syncOpenFilterPopover(view, state);
    }
  }

  upgradeFilterButton(view, root, state) {
    const controls = root.querySelector(".story-line-toolbar-controls");
    if (!controls) return;

    const nativeBtn = Array.from(controls.querySelectorAll("button")).find((btn) =>
      btn.querySelector("svg.lucide-filter")
    );
    if (!nativeBtn) return;

    const allTags = this.getAllPlotlineTags(view, state);
    const visibleCount = this.getVisibleTagsAmongAll(view, allTags).length;
    const hasHidden = view.hiddenPlotlines && view.hiddenPlotlines.size > 0;

    const btn = nativeBtn.ownerDocument.createElement("button");
    btn.className = `clickable-icon sl-ux-filter-btn${hasHidden ? " is-active" : ""}`;
    btn.setAttribute("data-no-translate", "");
    const iconSpan = btn.createSpan();
    setIcon(iconSpan, "filter");

    if (allTags.length > 0) {
      const badge = btn.createSpan({
        cls: "sl-ux-filter-badge",
        text: `${visibleCount}/${allTags.length}`,
      });
      badge.setAttribute("data-no-translate", "");
    }

    setTooltip(
      btn,
      hasHidden
        ? `筛选故事线（已显示 ${visibleCount}/${allTags.length}）`
        : "筛选故事线（支持全选 / 全不选 / 只看）"
    );

    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (state.filterPopover) {
        state.filterPopover.close();
      } else {
        this.openFilterPopover(view, state, btn);
      }
    });

    nativeBtn.replaceWith(btn);
  }

  renderQuickJumpBar(view, root, state) {
    const toolbar = root.querySelector(".story-line-toolbar");
    if (!toolbar) return;

    const existing = toolbar.querySelector(".sl-ux-jump-bar");
    if (existing) existing.remove();

    const scenes = state.lastScenes || [];
    const acts = state.acts || [];
    const wrap = root.querySelector(".subway-map-wrapper");
    const allTags = this.getAllPlotlineTags(view, state);
    const visibleCount = this.getVisibleTagsAmongAll(view, allTags).length;
    const hasHidden = view.hiddenPlotlines && view.hiddenPlotlines.size > 0;

    if (scenes.length === 0 && !hasHidden) return;

    const bar = toolbar.createDiv({
      cls: "sl-ux-jump-bar",
      attr: { "data-no-translate": "" },
    });

    if (wrap && acts.length > 0) {
      bar.createSpan({ cls: "sl-ux-jump-label", text: "快捷跳转" });

      const actGroup = bar.createDiv({ cls: "sl-ux-act-group" });
      for (const act of acts) {
        const actBtn = actGroup.createEl("button", {
          cls: "sl-ux-act-btn",
          text: act.shortLabel,
          attr: { "data-act": String(act.actNum) },
        });
        const tipParts = [act.customLabel || act.shortLabel, `${act.count} 场`];
        if (act.minSeq != null && act.maxSeq != null) {
          tipParts.push(`#${act.minSeq}–#${act.maxSeq}`);
        }
        setTooltip(actBtn, tipParts.join(" · "));

        actBtn.addEventListener("click", () => {
          this.jumpToAct(view, root, state, act);
        });
      }

      bar.createDiv({ cls: "sl-ux-jump-divider" });

      const sceneBtn = bar.createEl("button", {
        cls: "sl-ux-scene-jump-btn",
      });
      const searchIcon = sceneBtn.createSpan();
      setIcon(searchIcon, "compass");
      sceneBtn.createSpan({ text: "跳至场景…" });
      setTooltip(sceneBtn, "按序号、章号或标题搜索并定位场景");
      sceneBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (state.jumpPopover) {
          state.jumpPopover.close();
        } else {
          this.openSceneJumpPopover(view, root, state, sceneBtn);
        }
      });

      bar.createSpan({
        cls: "sl-ux-position-indicator",
        text: "",
      });
    }

    bar.createDiv({ cls: "sl-ux-jump-spacer" });

    if (hasHidden && allTags.length > 0) {
      const statusWrap = bar.createDiv({ cls: "sl-ux-filter-status" });
      statusWrap.createSpan({
        text: `已显示 ${visibleCount}/${allTags.length} 条故事线`,
      });
      const resetBtn = statusWrap.createEl("button", {
        cls: "sl-ux-inline-link-btn",
        text: "显示全部",
      });
      resetBtn.addEventListener("click", () => {
        view.hiddenPlotlines.clear();
        state.preSoloHidden = null;
        this.syncOpenFilterPopover(view, state);
        view.refresh();
      });
    }
  }

  getOrderedRenderedTags(view, visibleTags) {
    const offPageSet = new Set(
      (view.plugin?.arcManager?.getAll?.() || [])
        .filter((a) => a.offPage === true)
        .map((a) => normalizeTag(a.name))
    );
    const onPage = visibleTags.filter((t) => !offPageSet.has(normalizeTag(t)));
    const offPage = visibleTags.filter((t) => offPageSet.has(normalizeTag(t)));
    return [...onPage, ...offPage];
  }

  enhanceLaneLabels(view, wrap, state) {
    const labelEls = Array.from(wrap.querySelectorAll(".subway-lane-label"));
    const orderedTags = this.getOrderedRenderedTags(view, state.visibleTags || []);
    const allTags = this.getAllPlotlineTags(view, state);
    const visibleAll = this.getVisibleTagsAmongAll(view, allTags);

    labelEls.forEach((labelEl, idx) => {
      const tag = orderedTags[idx];
      if (!tag) return;

      const color = labelEl.style.color;
      if (color) state.tagColors.set(tag, color);

      const isSoloed = visibleAll.length === 1 && visibleAll[0] === tag && allTags.length > 1;
      labelEl.classList.add("sl-ux-lane-enhanced");
      if (isSoloed) labelEl.classList.add("is-soloed");

      const displayText = labelEl.textContent || "";
      labelEl.textContent = "";
      labelEl.createSpan({ cls: "sl-ux-lane-name", text: displayText });

      const actions = labelEl.createSpan({
        cls: "sl-ux-lane-actions",
        attr: { "data-no-translate": "" },
      });

      const soloBtn = actions.createEl("button", {
        cls: `sl-ux-lane-icon-btn${isSoloed ? " is-active" : ""}`,
      });
      setIcon(soloBtn, "crosshair");
      setTooltip(soloBtn, isSoloed ? "恢复之前显示的故事线" : "只看此故事线（Solo）");
      soloBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.toggleSoloTag(view, state, tag);
      });

      const hideBtn = actions.createEl("button", {
        cls: "sl-ux-lane-icon-btn",
      });
      setIcon(hideBtn, "eye-off");
      setTooltip(hideBtn, "隐藏此故事线");
      hideBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        view.hiddenPlotlines.add(tag);
        state.preSoloHidden = null;
        this.syncOpenFilterPopover(view, state);
        view.refresh();
      });

      const nextBtn = actions.createEl("button", {
        cls: "sl-ux-lane-icon-btn",
      });
      setIcon(nextBtn, "arrow-right");
      setTooltip(nextBtn, "跳到此故事线的下一场（循环）");
      nextBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.jumpToNextSceneOfTag(view, view.rootContainer, state, tag, false);
      });

      // Capture-phase contextmenu to enrich native right-click menu while preserving off-page option
      labelEl.addEventListener(
        "contextmenu",
        (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          ev.stopImmediatePropagation();

          const menu = new Menu();
          menu.addItem((item) => {
            item
              .setTitle(isSoloed ? "恢复之前显示的故事线" : "只看此故事线（Solo）")
              .setIcon("crosshair")
              .onClick(() => this.toggleSoloTag(view, state, tag));
          });
          menu.addItem((item) => {
            item
              .setTitle("隐藏此故事线")
              .setIcon("eye-off")
              .onClick(() => {
                view.hiddenPlotlines.add(tag);
                state.preSoloHidden = null;
                this.syncOpenFilterPopover(view, state);
                view.refresh();
              });
          });
          if (view.hiddenPlotlines && view.hiddenPlotlines.size > 0) {
            menu.addItem((item) => {
              item
                .setTitle("显示全部故事线")
                .setIcon("eye")
                .onClick(() => {
                  view.hiddenPlotlines.clear();
                  state.preSoloHidden = null;
                  this.syncOpenFilterPopover(view, state);
                  view.refresh();
                });
            });
          }
          menu.addSeparator();
          menu.addItem((item) => {
            item
              .setTitle("跳到此线下一场")
              .setIcon("arrow-right")
              .onClick(() => this.jumpToNextSceneOfTag(view, view.rootContainer, state, tag, false));
          });
          menu.addItem((item) => {
            item
              .setTitle("跳到此线第一场")
              .setIcon("skip-back")
              .onClick(() => this.jumpToNextSceneOfTag(view, view.rootContainer, state, tag, true));
          });
          if (typeof view.addOffPageMenuItem === "function") {
            menu.addSeparator();
            view.addOffPageMenuItem(menu, tag);
          }
          menu.showAtMouseEvent(ev);
        },
        true
      );
    });
  }

  toggleSoloTag(view, state, tag) {
    const allTags = this.getAllPlotlineTags(view, state);
    const visible = this.getVisibleTagsAmongAll(view, allTags);
    const alreadySoloed = visible.length === 1 && visible[0] === tag;

    if (alreadySoloed) {
      if (state.preSoloHidden && state.preSoloHidden.size < allTags.length) {
        view.hiddenPlotlines.clear();
        for (const t of state.preSoloHidden) view.hiddenPlotlines.add(t);
      } else {
        view.hiddenPlotlines.clear();
      }
      state.preSoloHidden = null;
    } else {
      state.preSoloHidden = new Set(view.hiddenPlotlines);
      view.hiddenPlotlines.clear();
      for (const t of allTags) {
        if (t !== tag) view.hiddenPlotlines.add(t);
      }
    }

    this.syncOpenFilterPopover(view, state);
    view.refresh();
  }

  getScrollLeftForAct(state, act) {
    const colWidth = state.colWidth || 220;
    return Math.max(0, Math.round(act.firstIdx * colWidth - 16));
  }

  getScrollLeftForSceneIdx(wrap, state, sceneIdx) {
    const labelWidth = state.labelWidth || 160;
    const colWidth = state.colWidth || 220;
    const centerX = labelWidth + sceneIdx * colWidth + colWidth / 2;
    const visibleWidth = Math.max(200, (wrap?.clientWidth || 1000) - labelWidth);
    const raw = centerX - labelWidth - visibleWidth * 0.35;
    const maxScroll = wrap ? Math.max(0, wrap.scrollWidth - wrap.clientWidth) : raw;
    return Math.round(clamp(raw, 0, Math.max(0, maxScroll)));
  }

  scrollSubwayTo(wrap, state, targetLeft, highlightIdx = null) {
    if (!wrap) return;
    const maxScroll = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
    const clamped = Math.round(clamp(targetLeft, 0, maxScroll));
    const distance = Math.abs(wrap.scrollLeft - clamped);

    if (distance < 2600 && typeof wrap.scrollTo === "function") {
      wrap.scrollTo({ left: clamped, behavior: "smooth" });
    } else {
      wrap.scrollLeft = clamped;
    }
    state.subwayScrollLeft = clamped;
    this.updateAnchorFromScroll(state, clamped);

    if (highlightIdx != null) {
      this.flashSceneHighlight(wrap, state, highlightIdx);
    }
  }

  flashSceneHighlight(wrap, state, sceneIdx) {
    const existing = wrap.querySelector(".sl-ux-jump-highlight");
    if (existing) existing.remove();

    const labelWidth = state.labelWidth || 160;
    const colWidth = state.colWidth || 220;
    const centerX = labelWidth + sceneIdx * colWidth + colWidth / 2;
    const svg = wrap.querySelector("svg");
    const svgH = svg ? parseFloat(svg.getAttribute("height")) : wrap.scrollHeight;

    const marker = wrap.createDiv({ cls: "sl-ux-jump-highlight" });
    marker.style.left = `${Math.round(centerX)}px`;
    marker.style.height = `${Math.max(80, Math.round((svgH || 200) - 48))}px`;

    const win = wrap.ownerDocument?.defaultView || window;
    win.setTimeout(() => {
      if (marker.isConnected) marker.remove();
    }, 1700);
  }

  jumpToAct(view, root, state, act) {
    const wrap = root?.querySelector(".subway-map-wrapper");
    if (!wrap) return;
    const targetLeft = this.getScrollLeftForAct(state, act);
    this.scrollSubwayTo(wrap, state, targetLeft, null);
    this.updateScrollIndicators(root, wrap, state, targetLeft);
  }

  jumpToSceneIdx(root, state, sceneIdx) {
    const wrap = root?.querySelector(".subway-map-wrapper");
    if (!wrap) return;
    const targetLeft = this.getScrollLeftForSceneIdx(wrap, state, sceneIdx);
    this.scrollSubwayTo(wrap, state, targetLeft, sceneIdx);
    this.updateScrollIndicators(root, wrap, state, targetLeft);
  }

  jumpToNextSceneOfTag(view, root, state, tag, fromStart) {
    const wrap = root?.querySelector(".subway-map-wrapper");
    const scenes = state.lastScenes || [];
    if (!wrap || scenes.length === 0) return;

    const norm = normalizeTag(tag);
    const indices = [];
    scenes.forEach((s, idx) => {
      if ((s.tags || []).some((t) => normalizeTag(t) === norm)) {
        indices.push(idx);
      }
    });
    if (indices.length === 0) return;

    let targetIdx = indices[0];
    if (!fromStart) {
      const labelWidth = state.labelWidth || 160;
      const colWidth = state.colWidth || 220;
      // Current center reference X slightly right of the left edge so repeated clicks advance cleanly
      const currentRefX = wrap.scrollLeft + labelWidth + Math.max(120, (wrap.clientWidth - labelWidth) * 0.4);
      const next = indices.find((idx) => labelWidth + idx * colWidth + colWidth / 2 > currentRefX + 20);
      targetIdx = next !== undefined ? next : indices[0];
    }

    this.jumpToSceneIdx(root, state, targetIdx);
  }

  restoreScrollPosition(view, root, state, prevArcFilter) {
    if (!state.hasSavedScroll && state.pendingJumpScrollLeft == null) return;

    const content = root.querySelector(".story-line-storyline-content");
    const wrap = root.querySelector(".subway-map-wrapper");

    let targetSubwayLeft = state.subwayScrollLeft;
    if (state.pendingJumpScrollLeft != null) {
      targetSubwayLeft = state.pendingJumpScrollLeft;
      state.pendingJumpScrollLeft = null;
    } else if (
      wrap &&
      prevArcFilter &&
      prevArcFilter !== view.arcAnchorFilter &&
      state.anchorSeq != null &&
      state.lastScenes.length > 0
    ) {
      // Arc filter changed column count -> keep closest scene by sequence
      let bestIdx = 0;
      let bestDist = Infinity;
      state.lastScenes.forEach((scene, idx) => {
        const seq = Number(scene.sequence) || 0;
        const dist = Math.abs(seq - state.anchorSeq);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      targetSubwayLeft = this.getScrollLeftForSceneIdx(wrap, state, bestIdx);
    }

    const apply = () => {
      if (!root.isConnected) return;
      const maxRootTop = Math.max(0, root.scrollHeight - root.clientHeight);
      const maxRootLeft = Math.max(0, root.scrollWidth - root.clientWidth);
      root.scrollTop = clamp(state.rootScrollTop, 0, maxRootTop);
      root.scrollLeft = clamp(state.rootScrollLeft, 0, maxRootLeft);

      if (content && content.isConnected) {
        content.scrollTop = clamp(
          state.contentScrollTop,
          0,
          Math.max(0, content.scrollHeight - content.clientHeight)
        );
        content.scrollLeft = clamp(
          state.contentScrollLeft,
          0,
          Math.max(0, content.scrollWidth - content.clientWidth)
        );
      }

      if (wrap && wrap.isConnected) {
        const maxSubLeft = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
        const maxSubTop = Math.max(0, wrap.scrollHeight - wrap.clientHeight);
        wrap.scrollLeft = clamp(targetSubwayLeft, 0, maxSubLeft);
        wrap.scrollTop = clamp(state.subwayScrollTop, 0, maxSubTop);
        state.subwayScrollLeft = wrap.scrollLeft;
        state.subwayScrollTop = wrap.scrollTop;
        this.updateScrollIndicators(root, wrap, state, wrap.scrollLeft);
      }
    };

    apply();
    const win = root.ownerDocument?.defaultView || window;
    state.rafRestoreId = win.requestAnimationFrame(() => {
      state.rafRestoreId = null;
      apply();
    });
  }

  bindScrollTracking(view, root, state) {
    const content = root.querySelector(".story-line-storyline-content");
    const wrap = root.querySelector(".subway-map-wrapper");
    const win = root.ownerDocument?.defaultView || window;

    let rafTick = null;
    const onWrapScroll = () => {
      if (!wrap) return;
      state.subwayScrollLeft = wrap.scrollLeft;
      state.subwayScrollTop = wrap.scrollTop;
      state.hasSavedScroll = true;
      if (rafTick != null) return;
      rafTick = win.requestAnimationFrame(() => {
        rafTick = null;
        if (!wrap.isConnected) return;
        this.updateAnchorFromScroll(state, wrap.scrollLeft);
        this.updateScrollIndicators(root, wrap, state, wrap.scrollLeft);
      });
    };

    const onRootScroll = () => {
      if (state.wasAllHiddenEmpty) return;
      state.rootScrollTop = root.scrollTop;
      state.rootScrollLeft = root.scrollLeft;
      state.hasSavedScroll = true;
    };

    const onContentScroll = () => {
      if (!content || state.wasAllHiddenEmpty) return;
      state.contentScrollTop = content.scrollTop;
      state.contentScrollLeft = content.scrollLeft;
      state.hasSavedScroll = true;
    };

    root.addEventListener("scroll", onRootScroll, { passive: true });
    if (content) content.addEventListener("scroll", onContentScroll, { passive: true });
    if (wrap) {
      wrap.addEventListener("scroll", onWrapScroll, { passive: true });
      this.updateScrollIndicators(root, wrap, state, wrap.scrollLeft);
    }

    state.scrollCleanup = () => {
      if (rafTick != null) {
        win.cancelAnimationFrame(rafTick);
        rafTick = null;
      }
      root.removeEventListener("scroll", onRootScroll);
      if (content) content.removeEventListener("scroll", onContentScroll);
      if (wrap) wrap.removeEventListener("scroll", onWrapScroll);
    };
  }

  updateScrollIndicators(root, wrap, state, scrollLeft) {
    const scenes = state.lastScenes || [];
    const acts = state.acts || [];
    if (!root || scenes.length === 0 || acts.length === 0) return;

    const colWidth = state.colWidth || 220;
    const visibleIdx = clamp(
      Math.floor((scrollLeft + colWidth * 0.35) / colWidth),
      0,
      scenes.length - 1
    );
    const currentScene = scenes[visibleIdx];
    const currentActNum = Number(currentScene?.act) || 0;

    const actButtons = root.querySelectorAll(".sl-ux-act-btn");
    actButtons.forEach((btn) => {
      const isCurrent = Number(btn.getAttribute("data-act")) === currentActNum;
      btn.classList.toggle("is-active", isCurrent);
    });

    const indicator = root.querySelector(".sl-ux-position-indicator");
    if (indicator && currentScene) {
      const seqStr = currentScene.sequence != null ? `#${currentScene.sequence}` : "";
      indicator.textContent = `当前：${formatActShortLabel(currentActNum)}${seqStr ? ` · ${seqStr}` : ""}`;
    }
  }

  openFilterPopover(view, state, anchorBtn) {
    if (state.jumpPopover) state.jumpPopover.close();
    if (state.filterPopover) state.filterPopover.close();

    const doc = anchorBtn.ownerDocument || document;
    const win = doc.defaultView || window;
    const pop = doc.body.createDiv({
      cls: "sl-ux-popover sl-ux-filter-popover",
      attr: { "data-no-translate": "" },
    });

    const header = pop.createDiv({ cls: "sl-ux-popover-header" });
    header.createSpan({ cls: "sl-ux-popover-title", text: "筛选故事线" });
    const countEl = header.createSpan({ cls: "sl-ux-popover-count" });
    const closeBtn = header.createEl("button", { cls: "sl-ux-popover-close" });
    setIcon(closeBtn, "x");
    setTooltip(closeBtn, "关闭（Esc）");

    const actions = pop.createDiv({ cls: "sl-ux-popover-actions" });
    const selectAllBtn = actions.createEl("button", {
      cls: "sl-ux-action-pill",
      text: "全选",
    });
    const hideAllBtn = actions.createEl("button", {
      cls: "sl-ux-action-pill",
      text: "全不选",
    });
    const invertBtn = actions.createEl("button", {
      cls: "sl-ux-action-pill",
      text: "反选",
    });

    const searchWrap = pop.createDiv({ cls: "sl-ux-popover-search-wrap" });
    const searchInput = searchWrap.createEl("input", {
      cls: "sl-ux-search-input",
      attr: { type: "text", placeholder: "搜索故事线名称…" },
    });

    const listEl = pop.createDiv({ cls: "sl-ux-popover-list" });

    const ctx = {
      el: pop,
      anchorEl: anchorBtn,
      countEl,
      listEl,
      searchInput,
      renderList: () => this.renderFilterPopoverList(view, state, ctx),
      close: () => {
        doc.removeEventListener("pointerdown", onDocPointerDown, true);
        doc.removeEventListener("keydown", onKeyDown, true);
        win.removeEventListener("resize", onReposition);
        if (pop.isConnected) pop.remove();
        if (state.filterPopover === ctx) state.filterPopover = null;
        this.activePopovers.delete(ctx);
      },
    };

    const onDocPointerDown = (ev) => {
      const target = ev.target;
      if (pop.contains(target)) return;
      if (ctx.anchorEl && ctx.anchorEl.isConnected && ctx.anchorEl.contains(target)) return;
      ctx.close();
    };

    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ctx.close();
      }
    };

    const onReposition = () => {
      if (ctx.anchorEl && ctx.anchorEl.isConnected && pop.isConnected) {
        positionPopover(pop, ctx.anchorEl.getBoundingClientRect(), doc);
      }
    };

    closeBtn.addEventListener("click", () => ctx.close());

    selectAllBtn.addEventListener("click", () => {
      view.hiddenPlotlines.clear();
      state.preSoloHidden = null;
      ctx.renderList();
      view.refresh();
    });

    hideAllBtn.addEventListener("click", () => {
      const allTags = this.getAllPlotlineTags(view, state);
      view.hiddenPlotlines.clear();
      for (const t of allTags) view.hiddenPlotlines.add(t);
      state.preSoloHidden = null;
      ctx.renderList();
      view.refresh();
    });

    invertBtn.addEventListener("click", () => {
      const allTags = this.getAllPlotlineTags(view, state);
      for (const t of allTags) {
        if (view.hiddenPlotlines.has(t)) view.hiddenPlotlines.delete(t);
        else view.hiddenPlotlines.add(t);
      }
      state.preSoloHidden = null;
      ctx.renderList();
      view.refresh();
    });

    searchInput.addEventListener("input", () => ctx.renderList());

    state.filterPopover = ctx;
    this.activePopovers.add(ctx);
    ctx.renderList();

    positionPopover(pop, anchorBtn.getBoundingClientRect(), doc);
    doc.addEventListener("pointerdown", onDocPointerDown, true);
    doc.addEventListener("keydown", onKeyDown, true);
    win.addEventListener("resize", onReposition);
  }

  syncOpenFilterPopover(view, state) {
    if (state.filterPopover && state.filterPopover.el.isConnected) {
      state.filterPopover.renderList();
    }
  }

  renderFilterPopoverList(view, state, ctx) {
    const prevListScroll = ctx.listEl.scrollTop;
    const allTags = this.getAllPlotlineTags(view, state);
    const visibleTags = this.getVisibleTagsAmongAll(view, allTags);
    const query = (ctx.searchInput.value || "").trim().toLowerCase();

    ctx.countEl.textContent = `已选 ${visibleTags.length} / ${allTags.length}`;
    ctx.listEl.empty();

    const filtered = query
      ? allTags.filter((tag) => {
          const formatted =
            typeof view.formatPlotlineName === "function"
              ? view.formatPlotlineName(tag)
              : tag;
          return (
            tag.toLowerCase().includes(query) ||
            formatted.toLowerCase().includes(query)
          );
        })
      : allTags;

    if (filtered.length === 0) {
      ctx.listEl.createDiv({
        cls: "sl-ux-popover-empty",
        text: "没有匹配的故事线",
      });
      return;
    }

    const customColors = view.plugin?.settings?.tagColors || {};

    for (const tag of filtered) {
      const isHidden = view.hiddenPlotlines.has(tag);
      const isSoloed =
        visibleTags.length === 1 && visibleTags[0] === tag && allTags.length > 1;
      const formatted =
        typeof view.formatPlotlineName === "function"
          ? view.formatPlotlineName(tag)
          : tag;
      const sceneCount = (state.groupedMap?.get(tag) || []).length;
      const dotColor = state.tagColors.get(tag) || customColors[tag] || "var(--text-faint)";

      const row = ctx.listEl.createDiv({
        cls: `sl-ux-tag-row${isHidden ? " is-hidden" : ""}`,
      });

      const checkbox = row.createEl("input", { type: "checkbox" });
      checkbox.checked = !isHidden;

      const dot = row.createSpan({ cls: "sl-ux-tag-dot" });
      dot.style.backgroundColor = dotColor;

      row.createSpan({ cls: "sl-ux-tag-name", text: formatted });
      row.createSpan({ cls: "sl-ux-tag-count", text: `${sceneCount}` });

      const soloBtn = row.createEl("button", {
        cls: `sl-ux-solo-btn${isSoloed ? " is-active" : ""}`,
        text: isSoloed ? "已单选" : "只看",
      });
      setTooltip(soloBtn, isSoloed ? "恢复之前显示的故事线" : `仅显示「${formatted}」`);

      const toggleTag = () => {
        if (view.hiddenPlotlines.has(tag)) view.hiddenPlotlines.delete(tag);
        else view.hiddenPlotlines.add(tag);
        state.preSoloHidden = null;
        ctx.renderList();
        view.refresh();
      };

      checkbox.addEventListener("click", (ev) => {
        ev.stopPropagation();
        toggleTag();
      });

      row.addEventListener("click", () => toggleTag());

      soloBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.toggleSoloTag(view, state, tag);
      });
    }
    ctx.listEl.scrollTop = prevListScroll;
  }

  openSceneJumpPopover(view, root, state, anchorBtn) {
    if (state.filterPopover) state.filterPopover.close();
    if (state.jumpPopover) state.jumpPopover.close();

    const doc = anchorBtn.ownerDocument || document;
    const win = doc.defaultView || window;
    const pop = doc.body.createDiv({
      cls: "sl-ux-popover sl-ux-jump-popover",
      attr: { "data-no-translate": "" },
    });

    const header = pop.createDiv({ cls: "sl-ux-popover-header" });
    header.createSpan({ cls: "sl-ux-popover-title", text: "跳至场景" });
    const countEl = header.createSpan({ cls: "sl-ux-popover-count" });
    const closeBtn = header.createEl("button", { cls: "sl-ux-popover-close" });
    setIcon(closeBtn, "x");

    const searchWrap = pop.createDiv({ cls: "sl-ux-popover-search-wrap" });
    const searchInput = searchWrap.createEl("input", {
      cls: "sl-ux-search-input",
      attr: { type: "text", placeholder: "输入序号（如 145 / 3-145）、标题或故事线…" },
    });

    const hasHidden = view.hiddenPlotlines && view.hiddenPlotlines.size > 0;
    const onlyVisibleLabel = searchWrap.createEl("label", {
      cls: "sl-ux-only-visible-label",
    });
    const onlyVisibleCheckbox = onlyVisibleLabel.createEl("input", {
      type: "checkbox",
    });
    onlyVisibleCheckbox.checked = Boolean(hasHidden);
    onlyVisibleLabel.createSpan({ text: "仅显示当前勾选的故事线场景" });

    const listEl = pop.createDiv({ cls: "sl-ux-popover-list" });

    let currentMatches = [];
    let selectedIndex = 0;

    const ctx = {
      el: pop,
      anchorEl: anchorBtn,
      close: () => {
        doc.removeEventListener("pointerdown", onDocPointerDown, true);
        doc.removeEventListener("keydown", onKeyDown, true);
        win.removeEventListener("resize", onReposition);
        if (pop.isConnected) pop.remove();
        if (state.jumpPopover === ctx) state.jumpPopover = null;
        this.activePopovers.delete(ctx);
      },
    };

    const renderMatches = () => {
      const scenes = state.lastScenes || [];
      const query = (searchInput.value || "").trim().toLowerCase();
      const onlyVisible = onlyVisibleCheckbox.checked;
      const visibleSet = new Set((state.visibleTags || []).map(normalizeTag));

      currentMatches = [];
      scenes.forEach((scene, idx) => {
        if (onlyVisible && visibleSet.size > 0) {
          const hasVisibleTag = (scene.tags || []).some((t) => visibleSet.has(normalizeTag(t)));
          if (!hasVisibleTag) return;
        }
        const actStr = String(scene.act ?? "");
        const seqStr = String(scene.sequence ?? "");
        const codeStr = `${actStr.padStart(2, "0")}-${seqStr.padStart(2, "0")}`;
        const shortCode = `${actStr}-${seqStr}`;
        const title = String(scene.title || "未命名");
        const tagsJoined = (scene.tags || []).join(" ");
        const haystack = `${codeStr} ${shortCode} #${seqStr} 第${actStr}幕 第${scene.chapter ?? ""}章 ${title} ${tagsJoined}`.toLowerCase();

        if (!query || haystack.includes(query)) {
          currentMatches.push({ scene, idx, codeStr, title });
        }
      });

      selectedIndex = clamp(selectedIndex, 0, Math.max(0, currentMatches.length - 1));
      const prevJumpListScroll = listEl.scrollTop;
      countEl.textContent = `${currentMatches.length} 场`;
      listEl.empty();

      if (currentMatches.length === 0) {
        listEl.createDiv({ cls: "sl-ux-popover-empty", text: "没有找到匹配的场景" });
        return;
      }

      const displayList = currentMatches.slice(0, 120);
      displayList.forEach((item, listIdx) => {
        const row = listEl.createDiv({
          cls: `sl-ux-scene-row${listIdx === selectedIndex ? " is-selected" : ""}`,
        });
        const mainLine = row.createDiv({ cls: "sl-ux-scene-row-main" });
        mainLine.createSpan({
          cls: "sl-ux-scene-code",
          text: `[${item.codeStr}]`,
        });
        mainLine.createSpan({
          cls: "sl-ux-scene-title",
          text: item.title,
        });

        const metaLine = row.createDiv({ cls: "sl-ux-scene-meta" });
        metaLine.createSpan({ text: formatActShortLabel(Number(item.scene.act) || 0) });
        if (item.scene.chapter != null && item.scene.chapter !== "") {
          metaLine.createSpan({ text: `· 第${item.scene.chapter}章` });
        }
        for (const t of (item.scene.tags || []).slice(0, 4)) {
          metaLine.createSpan({ cls: "sl-ux-scene-tag-chip", text: t });
        }

        row.addEventListener("click", () => {
          this.jumpToSceneIdx(root, state, item.idx);
          ctx.close();
        });
      });

      if (currentMatches.length > displayList.length) {
        listEl.createDiv({
          cls: "sl-ux-popover-empty",
          text: `仅展示前 ${displayList.length} 场，请输入关键词缩小范围`,
        });
      }
      listEl.scrollTop = prevJumpListScroll;
    };

    const onDocPointerDown = (ev) => {
      const target = ev.target;
      if (pop.contains(target)) return;
      if (ctx.anchorEl && ctx.anchorEl.isConnected && ctx.anchorEl.contains(target)) return;
      ctx.close();
    };

    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ctx.close();
      } else if (ev.key === "ArrowDown" && currentMatches.length > 0) {
        ev.preventDefault();
        selectedIndex = Math.min(Math.min(currentMatches.length, 120) - 1, selectedIndex + 1);
        renderMatches();
        listEl.querySelector(".sl-ux-scene-row.is-selected")?.scrollIntoView({ block: "nearest" });
      } else if (ev.key === "ArrowUp" && currentMatches.length > 0) {
        ev.preventDefault();
        selectedIndex = Math.max(0, selectedIndex - 1);
        renderMatches();
        listEl.querySelector(".sl-ux-scene-row.is-selected")?.scrollIntoView({ block: "nearest" });
      } else if (ev.key === "Enter" && currentMatches[selectedIndex]) {
        ev.preventDefault();
        this.jumpToSceneIdx(root, state, currentMatches[selectedIndex].idx);
        ctx.close();
      }
    };

    const onReposition = () => {
      if (ctx.anchorEl && ctx.anchorEl.isConnected && pop.isConnected) {
        positionPopover(pop, ctx.anchorEl.getBoundingClientRect(), doc);
      }
    };

    closeBtn.addEventListener("click", () => ctx.close());
    searchInput.addEventListener("input", () => {
      selectedIndex = 0;
      renderMatches();
    });
    onlyVisibleCheckbox.addEventListener("change", () => {
      selectedIndex = 0;
      renderMatches();
    });

    state.jumpPopover = ctx;
    this.activePopovers.add(ctx);
    renderMatches();

    positionPopover(pop, anchorBtn.getBoundingClientRect(), doc);
    doc.addEventListener("pointerdown", onDocPointerDown, true);
    doc.addEventListener("keydown", onKeyDown, true);
    win.addEventListener("resize", onReposition);
    searchInput.focus();
  }
}

module.exports = StoryLinePlotlinesUxPlugin;

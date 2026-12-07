const {
  Plugin,
  Modal,
  Notice,
  Setting,
  MenuItem,
  ButtonComponent,
  ExtraButtonComponent,
  DropdownComponent,
  TextComponent,
  TextAreaComponent,
} = require("obsidian");

const MARKER = "data-storyline-zh-cn";

const TRANSLATIONS = {
  "StoryLine": "StoryLine",
  "Board": "看板",
  "Corkboard": "灵感板",
  "Plotgrid": "情节网格",
  "Plot grid": "情节网格",
  "Timeline": "时间轴",
  "Plotlines": "故事线",
  "Plotline": "故事线",
  "Plotlines / Timeline": "故事线 / 时间轴",
  "Characters": "人物",
  "Character": "人物",
  "Locations": "地点",
  "Location": "地点",
  "Codex": "设定集",
  "Stats": "统计",
  "Statistics": "统计",
  "Statistics dashboard": "统计面板",
  "Manuscript": "正文",
  "Navigator": "导航器",
  "Synopsis": "梗概",
  "Research": "研究资料",
  "Notes": "笔记",
  "Note": "笔记",
  "Scenes": "场景",
  "Scene": "场景",
  "Scene notes": "场景笔记",
  "Scene Notes": "场景笔记",
  "Acts": "幕",
  "Act": "幕",
  "Chapters": "章节",
  "Chapter": "章",
  "Status": "状态",
  "Statuses": "状态",
  "Settings": "设置",
  "General": "常规",
  "Export": "导出",
  "Import": "导入",
  "Save": "保存",
  "Save snapshot": "保存快照",
  "Snapshots": "快照",
  "Cancel": "取消",
  "Close": "关闭",
  "Delete": "删除",
  "Remove": "移除",
  "Rename": "重命名",
  "Edit": "编辑",
  "Add": "添加",
  "Create": "创建",
  "Done": "完成",
  "Apply": "应用",
  "Confirm": "确认",
  "Restore": "恢复",
  "Open": "打开",
  "Search": "搜索",
  "Filter": "筛选",
  "Filters": "筛选",
  "Clear": "清除",
  "Reset": "重置",
  "Refresh": "刷新",
  "Yes": "是",
  "No": "否",
  "None": "无",
  "All": "全部",
  "Name": "名称",
  "Title": "标题",
  "Description": "描述",
  "Tags": "标签",
  "Tag": "标签",
  "Color": "颜色",
  "Colors": "颜色",
  "Date": "日期",
  "Dates": "日期",
  "Words": "字数",
  "Word count": "字数",
  "Characters count": "字符数",
  "Target word count": "目标字数",
  "Progress": "进度",
  "Project": "项目",
  "Projects": "项目",
  "New project": "新建项目",
  "New scene": "新建场景",
  "New character": "新建人物",
  "New location": "新建地点",
  "New template": "新建模板",
  "Edit Template": "编辑模板",
  "New Template": "新建模板",
  "Template name": "模板名称",
  "Default status": "默认状态",
  "Default emotion": "默认情绪",
  "Default tags": "默认标签",
  "Body template": "正文模板",
  "Untitled": "未命名",
  "No active project": "没有活动项目",
  "No scenes": "暂无场景",
  "No snapshots yet": "暂无快照",
  "No issues detected": "未发现问题",
  "Open board view": "打开看板视图",
  "Open timeline view": "打开时间轴视图",
  "Open plotgrid view": "打开情节网格视图",
  "Open plotlines view": "打开故事线视图",
  "Open character view": "打开人物视图",
  "Open statistics dashboard": "打开统计面板",
  "Open location view": "打开地点视图",
  "Open Codex": "打开设定集",
  "Open manuscript view": "打开正文视图",
  "Open navigator view": "打开导航器视图",
  "Open research view": "打开研究资料视图",
  "Open navigator": "打开导航器",
  "Open help": "打开帮助",
  "Open scene details sidebar": "打开场景详情侧边栏",
  "Open scene notes sidebar": "打开场景笔记侧边栏",
  "Open scene notes as file": "以文件形式打开场景笔记",
  "Open scene synopsis sidebar": "打开场景梗概侧边栏",
  "Open scene details in own pane": "在独立窗格中打开场景详情",
  "Open research sidebar": "打开研究资料侧边栏",
  "Create new scene": "新建场景",
  "Create new project": "新建项目",
  "Open or switch project": "打开或切换项目",
  "Fork current project": "派生当前项目",
  "Delete current project": "删除当前项目",
  "Undo last scene change": "撤销上一次场景更改",
  "Redo last scene change": "重做上一次场景更改",
  "Export project": "导出项目",
  "Create new series from current project": "从当前项目创建新系列",
  "Add current project to existing series": "将当前项目添加到现有系列",
  "Remove current project from series": "将当前项目移出系列",
  "Rename current project": "重命名当前项目",
  "Manage view snapshots": "管理视图快照",
  "Import Scrivener project": "导入 Scrivener 项目",
  "Convert note to scene": "将笔记转换为场景",
  "Show in details view": "在详情视图中显示",
  "Synchronize scene filenames from metadata": "根据元数据同步场景文件名",
  "StoryLine projects": "StoryLine 项目",
  "Theme Stated": "主题陈述",
  "Set-Up": "铺垫",
  "Catalyst": "激励事件",
  "Debate": "争论",
  "Break into Two": "进入第二幕",
  "B Story": "B 故事",
  "Fun and Games": "游戏时间",
  "Fun & Games": "游戏时间",
  "Bad Guys Close In": "坏人逼近",
  "All Is Lost": "一无所有",
  "Dark Night of the Soul": "灵魂的黑夜",
  "Break into Three": "进入第三幕",
  "Finale": "结局",
  "Final Image": "终场画面",
  "Resolution": "结局",
  "Dénouement": "收场",
  "Push": "推进",
  "Trials": "考验",
  "Power Within": "内在力量",
  "Old World Contrast": "旧世界对照",
  "Build Up": "蓄势",
  "Converge": "汇聚",
  "Action": "行动",
  "Actions": "操作",
  "Arc Point": "弧点",
  "Arc point": "弧点",
  "Arc Points": "弧点",
  "Active": "活跃",
  "Inactive": "非活跃",
  "Inactive scene": "非活跃场景",
  "Search scenes...": "搜索场景…",
  "All Characters": "所有人物",
  "Add acts": "添加幕",
  "Assistant": "助手",
  "Character Arc": "人物弧光",
  "Characters:": "人物：",
  "Codex:": "设定集：",
  "Content:": "内容：",
  "Create profile": "创建档案",
  "Daily word goal": "每日字数目标",
  "Default PoV character": "默认视角人物",
  "Hide frontmatter": "隐藏 Frontmatter",
  "Items": "物品",
  "Lore": "背景设定",
  "No Act": "未分幕",
  "Opening Image": "开场画面",
  "Plotlines / Tags:": "故事线 / 标签：",
  "Tags / plotlines": "标签 / 故事线",
  "Location detail image height": "地点详情图片高度",
  "Location detail image width": "地点详情图片宽度",
  "Location tree thumbnail size": "地点树缩略图大小",
  "Location:": "地点：",
  "Locations from scenes (no profile yet)": "场景中的地点（暂无档案）",
  "Character card portrait size": "人物卡头像尺寸",
  "Character detail portrait size": "人物详情头像尺寸",
  "Save the Cat": "救猫咪",
  "Scene presence": "场景出场",
  "Sequence": "序号",
  "StoryLine navigator": "StoryLine 导航器",
  "Synopsis:": "梗概：",
  "Tests, Allies, Enemies": "考验、盟友、敌人",
  "The Inkling": "疑虑初现",
  "Residency": "居住地",
  "Rename…": "重命名…",
  "Create series???": "创建系列",
  "Manage series???": "管理系列",
  "Outlined": "大纲",
  "Written": "已写完",
  "Final": "终稿",
  "Built-in status colors": "内置状态颜色",
  "Reset built-in status colors": "重置内置状态颜色",
  "Add custom scene statuses after the built-in six (idea — final). Useful for editorial workflows like \"sent to team\", \"waiting\", \"published\", etc.": "在内置的六种状态（想法—终稿）之后添加自定义场景状态，适用于“已交给团队”“等待中”“已发布”等编辑流程。",
  "Target number of words per week (monday — today, shown in stats view)": "每周目标字数（周一至今天，在统计视图中显示）",
  "Project deadline": "项目截止日期",
  "Optional deadline for the active project": "当前项目的可选截止日期",
  "Include weekends before deadline": "截止日期前包含周末",
  "Count saturdays and sundays as available writing days": "将周六和周日计为可写作日期",
  "Issue #73 — when on, scene fields like pov, location, characters, setup_scenes and payoff_scenes are stored as Obsidian [[wikilinks]] so they auto-update on rename. Existing plain-text values keep working.": "启用后，pov、location、characters、setup_scenes、payoff_scenes 等场景字段会保存为 Obsidian [[双链]]，重命名时自动更新。已有的纯文本值仍可使用。",
  "When on, character and location suggestions in the scene inspector are sorted by how often they appear across scenes (most used first), then alphabetically. Off = alphabetical only. (issue #238 feedback.)": "启用后，场景检查器中的人物和地点建议会按其在各场景中的出现频率排序（常用优先），再按字母排序；关闭后仅按字母排序。",
  "Issue #71 — when on, universal field values are also written as top-level YAML keys (using each template's \"top-level key\") so they show up in Obsidian properties, bases, and dataview. Reserved StoryLine keys are skipped automatically.": "启用后，通用字段值也会使用各模板指定的“顶层键”写入顶层 YAML，以便显示在 Obsidian 属性、Bases 和 Dataview 中。StoryLine 保留键会自动跳过。",
  "Issue #78 — strip Obsidian comment blocks (anything between `%%` markers) before counting words. Keeps `wordcount` aligned with what readers will actually see.": "统计字数前移除 Obsidian 注释块（`%%` 标记之间的内容），让 `wordcount` 与读者实际看到的文本一致。",
  "Issue #78 — also drop Markdown task lines from the wordcount. Off by default because some authors keep checklists in the manuscript body.": "字数统计时也排除 Markdown 任务行。默认关闭，因为有些作者会在正文中保留清单。",
  "Auto-detect from text": "从文本自动检测",
  "Straight \"text\"": "直引号 \"text\"",
  "Curly “text”": "弯引号 “text”",
  "High ”text”": "高位引号 ”text”",
  "Low-high „text“": "低高位引号 „text“",
  "Guillemets «text»": "法式尖括号 «text»",
  "Reverse guillemets »text«": "反向法式尖括号 »text«",
  "Single straight 'text'": "单直引号 'text'",
  "Single curly ‘text’": "单弯引号 ‘text’",
  "Single high ’text’": "单高位引号 ’text’",
  "Single low-high ‚text’": "单低高位引号 ‚text’",
  "Corner brackets 「text」": "直角引号「text」",
  "White corner brackets 『text』": "空心直角引号『text』",
  "Default scene frontmatter": "默认场景 Frontmatter",
  "Issue #77 — raw YAML merged into the frontmatter of every newly-created scene. Useful for companion plugins (e.g. `cssclasses: [fountain]`). StoryLine's own keys (type, title, act, chapter, sequence, status…) always win on conflict.": "将原始 YAML 合并到每个新建场景的 Frontmatter 中，便于配合其他插件使用（如 `cssclasses: [fountain]`）。发生冲突时，始终以 StoryLine 自己的键（type、title、act、chapter、sequence、status…）为准。",
  "Auto-assign this character as the PoV of every newly-created scene. Useful for single-pov stories so you don't have to pick it each time. Leave blank to choose manually. (issue #238 feedback.)": "自动将此人物设为每个新建场景的视角人物，适用于单一视角故事，无需每次手动选择。留空则手动选择。",
  "— None (pick manually) —": "— 无（手动选择）—",
  "Pixels scrolled per animation frame while dragging near the edge (1–30).": "拖动到边缘附近时，每个动画帧滚动的像素数（1–30）。",
  "Pixel distance from the viewport edge where drag-scrolling activates (20–200).": "距视口边缘多少像素时触发拖动滚动（20–200）。",
  "By status": "按状态",
  "By pov character": "按视角人物",
  "By emotion": "按情绪",
  "By act": "按幕",
  "By tag / plotline": "按标签 / 故事线",
  "First lines of draft": "草稿开头几行",
  "Image & frame sizes": "图片与框架尺寸",
  "Reset to defaults": "重置为默认值",
  "Statistics view": "统计视图",
  "Use the redesigned statistics layout or keep the original renderer": "使用重新设计的统计布局，或保留原来的渲染方式",
  "Redesigned": "新版",
  "Original": "原版",
  "Focus mode settings": "专注模式设置",
  "Control how the UI changes when focus mode is enabled in manuscript view.": "控制正文视图启用专注模式时的界面变化。",
  "Dim surrounding text": "淡化周围文本",
  "Keep the current paragraph at full opacity in focus mode": "专注模式下保持当前段落完全不透明",
  "Darken": "变暗",
  "Blur": "模糊",
  "Text opacity": "文本不透明度",
  "Plotline color scheme": "故事线配色方案",
  "Pastel on light": "浅色粉彩",
  "Soft on mid-dark": "中深色柔和",
  "Muted on dark": "深色低饱和",
  "Pastel on darkest": "极深色粉彩",
  "Moods": "情绪",
  "Spring": "春",
  "Fresh & floral": "清新花色",
  "Morning": "清晨",
  "Warm & golden": "温暖金色",
  "Summer": "夏",
  "Vivid & bold": "鲜明浓烈",
  "Dusk": "黄昏",
  "Warm & moody": "温暖忧郁",
  "Midnight": "午夜",
  "Deep & mysterious": "深邃神秘",
  "Autumn": "秋",
  "Earthy & harvest": "大地丰收",
  "Ocean": "海洋",
  "Aquatic blues": "水色蓝调",
  "Forest": "森林",
  "Woodland greens": "林地绿色",
  "Sunset": "日落",
  "Fiery & dramatic": "炽烈戏剧",
  "Arctic": "极地",
  "Icy & crisp": "冰爽清透",
  "Vintage": "复古",
  "Muted & nostalgic": "柔和怀旧",
  "Neon": "霓虹",
  "Electric & vivid": "电光鲜亮",
  "Custom": "自定义",
  "Manual per-tag": "逐标签手动设置",
  "Colors are auto-assigned to plotline tags. To override a specific tag color, use the color picker in the plotlines view.": "颜色会自动分配给故事线标签。要覆盖某个标签的颜色，请在故事线视图中使用取色器。",
  "Global adjustments": "全局调整",
  "Hue shift": "色相偏移",
  "Saturation": "饱和度",
  "Lightness": "明度",
  "Reset adjustments": "重置调整",
  "Sticky note colors": "便签颜色",
  "Theme": "主题",
  "Classic": "经典",
  "Traditional sticky note tones": "传统便签色调",
  "Pastel": "粉彩",
  "Very light & airy": "轻盈浅色",
  "Warm": "暖色",
  "Sunny, warm-shifted tones": "明亮偏暖色调",
  "Cool": "冷色",
  "Crisp, cool-shifted tones": "清爽偏冷色调",
  "Earth": "大地色",
  "Muted, natural colours": "柔和自然色",
  "Vivid": "鲜艳",
  "Brighter, punchy pastels": "更明亮醒目的粉彩",
  "Font color": "字体颜色",
  "Set a dark color for light note backgrounds and a light color for dark note backgrounds. Leave on \"auto\" to derive the text color from each note's background.": "浅色便签背景使用深色文字，深色便签背景使用浅色文字。保持“自动”可根据每张便签的背景推导文字颜色。",
  "On light notes": "浅色便签文字",
  "Auto": "自动",
  "On dark notes": "深色便签文字",
  "Preview & individual overrides": "预览与单独覆盖",
  "Yellow": "黄色",
  "Gold": "金色",
  "Orange": "橙色",
  "Coral": "珊瑚色",
  "Pink": "粉色",
  "Rose": "玫瑰色",
  "Lavender": "薰衣草紫",
  "Violet": "紫罗兰色",
  "Blue": "蓝色",
  "Sky": "天蓝色",
  "Teal": "青色",
  "Mint": "薄荷绿",
  "Green": "绿色",
  "Sage": "鼠尾草绿",
  "Click a swatch to override that colour. Right-click to reset it. Sliders tint all 14 colours at once.": "点击色块可覆盖该颜色，右键点击可重置。滑块会同时调整全部 14 种颜色。",
  "Custom templates pre-fill fields and body text when creating new scenes. Built-in templates are always available.": "自定义模板会在新建场景时预填字段和正文。内置模板始终可用。",
  "No custom templates yet. Built-in templates (blank, action scene, dialogue scene, flashback, opening chapter) are always available.": "暂无自定义模板。内置模板（空白、动作场景、对话场景、闪回、开篇章节）始终可用。",
  "Add template": "添加模板",
  "Define your own metadata fields that appear on every scene???s inspector. Useful for story grid functions, truby aspects, beat-sheet labels, genre conventions, and any other scene tagging your method requires. Dropdown and multi-select fields can also be used to filter and group scenes on the board.": "定义显示在每个场景检查器中的自定义元数据字段，可用于情节网格、Truby 要素、节拍表标签、类型约定及其他场景标记。下拉和多选字段也可用于看板筛选与分组。",
  "Add scene field": "添加场景字段",
  "Add your own location types (e.g. Planet, star system, galaxy, dimension) — they appear in the type dropdown alongside the built-in options.": "添加自定义地点类型（如行星、恒星系、星系、维度），它们会与内置选项一起显示在类型下拉菜单中。",
  "Separator used between scenes in manuscript exports (Markdown, word, PDF, and HTML).": "设置正文导出（Markdown、Word、PDF 和 HTML）中场景之间的分隔符。",
  "Blank Line": "空行",
  "Custom Separator": "自定义分隔符",
  "Docx export settings": "DOCX 导出设置",
  "Configure word (.docx) export behavior. These settings apply when exporting via the export dialog.": "配置 Word（.docx）导出行为。这些设置会在通过导出对话框导出时生效。",
  "Maintain original Markdown formatting in the output (bold, italic, code, etc.).": "在输出中保留原始 Markdown 格式（粗体、斜体、代码等）。",
  "Preprocess Markdown before conversion (normalise line-breaks, clean up).": "转换前预处理 Markdown（规范化换行并清理格式）。",
  "PDF export settings": "PDF 导出设置",
  "Configure PDF export behavior. Uses PDF-lib for cross-platform generation (works on mobile).": "配置 PDF 导出行为。使用 PDF-lib 跨平台生成，支持移动端。",
  "Helvetica (sans-serif)": "Helvetica（无衬线）",
  "Times Roman (serif)": "Times Roman（衬线）",
  "Courier (monospace)": "Courier（等宽）",
  "Import a Scrivener project (.scriv folder) as a new StoryLine project. Converts scenes, characters, locations, and research notes. Desktop only.": "将 Scrivener 项目（.scriv 文件夹）导入为新的 StoryLine 项目，并转换场景、人物、地点和研究笔记。仅限桌面端。",
  "Import .scriv": "导入 .scriv",
  "Show scene details in right sidebar": "在右侧边栏显示场景详情",
  "When enabled, selecting a scene opens its details in the right sidebar. Turn this off to use the inspector inside the current view.": "启用后，选择场景会在右侧边栏打开详情；关闭后则使用当前视图内的检查器。",
  "Open entities in StoryLine view from file explorer": "从文件管理器在 StoryLine 视图中打开条目",
  "Clicking a character, location or Codex file in the file explorer opens its matching StoryLine view. Ctrl/Cmd-click, middle-click and modified clicks still open the raw file.": "在文件管理器中点击人物、地点或设定集文件，会打开对应的 StoryLine 视图。Ctrl/Cmd+点击、中键点击及其他组合点击仍打开原始文件。",
  "Hide frontmatter in scene files": "隐藏场景文件中的 Frontmatter",
  "Hide the properties/frontmatter block in direct StoryLine scene editors. Your global Obsidian \"properties in document\" setting is left untouched.": "在 StoryLine 场景编辑器中隐藏属性／Frontmatter 区块，不更改 Obsidian 的全局“文档中的属性”设置。",
  "Hide frontmatter in manuscript view": "隐藏正文视图中的 Frontmatter",
  "Hide the properties/frontmatter block in scene editors embedded in manuscript view. This does not change the scene file or Obsidian's global properties setting.": "隐藏正文视图内嵌场景编辑器中的属性／Frontmatter 区块，不更改场景文件或 Obsidian 的全局属性设置。",
  "Saves ~30–45px of vertical space at the top of every StoryLine view. The view-switcher tabs and project name still appear; only the duplicated \"StoryLine\" header is removed.": "每个 StoryLine 视图顶部可节省约 30–45px 的垂直空间。视图切换标签和项目名仍保留，只移除重复的 StoryLine 标题。",
  "When the StoryLine toolbar is too narrow to fit every view-tab label, show only the icon (corkboard, timeline, etc.). Disable to always show both icon and text — the labels will wrap or be clipped if the toolbar is small.": "当 StoryLine 工具栏太窄、无法容纳所有视图标签时，只显示图标（灵感板、时间轴等）。关闭后始终显示图标和文字；工具栏太窄时，标签可能换行或被裁切。",
  "Default section state": "默认分区展开状态",
  "Choose whether character, location, Codex, and stats sections start expanded, collapsed, or remember their last state.": "选择人物、地点、设定集和统计分区默认展开、折叠，或记住上次状态。",
  "Expanded": "展开",
  "Collapsed": "折叠",
  "Remember last state": "记住上次状态",
  "Additional source folders (experimental)": "额外来源文件夹（实验性）",
  "⚠ experimental — back up your files before linking external folders. Files in linked folders may be modified when you edit entities in StoryLine.": "⚠ 实验性功能：链接外部文件夹前请备份文件。在 StoryLine 中编辑条目时，链接文件夹内的文件可能被修改。",
  "Point StoryLine to any folder in your vault. All .md files inside will be scanned and automatically sorted by their frontmatter type: field.": "可让 StoryLine 使用库中的任意文件夹。系统会扫描其中所有 .md 文件，并根据 Frontmatter 的 type 字段自动分类。",
  "(none)": "（无）",
  "Blank": "空白",
  "Action Scene": "动作场景",
  "Dialogue Scene": "对话场景",
  "Flashback": "闪回",
  "Opening Chapter": "开篇章节",
  "Scene title...": "场景标题…",
  "Search characters…": "搜索人物…",
  "Search locations…": "搜索地点…",
  "Add character…": "添加人物…",
  "Write your scene draft here…": "在此撰写场景草稿…",
  "What is the main conflict?": "主要冲突是什么？",
  "Add plotline…": "添加故事线…",
  "Create & edit": "创建并编辑",
  "Auto-generate sequence": "自动生成序号",
  "Lore:": "背景设定：",
  "Organizations:": "组织：",
  "Systems:": "系统：",
  "Linear": "线性",
  "Flash-forward": "闪前",
  "Parallel timeline": "平行时间线",
  "Frame narrative": "框架叙事",
  "Simultaneous": "同时发生",
  "Time skip": "时间跳跃",
  "Dream / Vision": "梦境 / 幻象",
  "Mythic / Legend": "神话 / 传说",
  "Circular": "循环",
  "Strand": "分支",
  "Click to add notes…": "点击添加备注…",
  "Setup / Payoff:": "铺垫 / 回收：",
  "Set up by:": "铺垫于：",
  "Inactive scenes stay in the project but are hidden from Manuscript and exports by default.": "非活跃场景保留在项目中，但默认在正文和导出中隐藏。",
  "Pov character": "视角人物",
  "New Character": "新建人物",
  "Characters from scenes (no profile yet)": "场景中的人物（暂无档案）",
  "Reading Order": "阅读顺序",
  "Chronological Order": "故事时间顺序",
  "Align": "对齐",
  "Left": "左对齐",
  "Center": "居中",
  "Right": "右对齐",
  "Word Count": "字数",
  "Modified": "修改时间",
  "Last edited": "最近编辑",
  "Date created": "创建日期",
  "Role": "人物定位",
  "Manual": "手动",
  "All books": "全部书籍",
  "Search entries…": "搜索条目…",
  "+ new plotline": "+ 新建故事线",
  "+ New plotline": "+ 新建故事线",
  "+ New Plotline": "+ 新建故事线",
  "SUPPORTING": "配角",
  "Supporting": "配角",
  "supporting": "配角",
  "DEUTERAGONIST": "第二主角",
  "Deuteragonist": "第二主角",
  "PROTAGONIST": "主角",
  "Protagonist": "主角",
  "ANTAGONIST": "反派",
  "Antagonist": "反派",
  "MENTOR": "导师",
  "Mentor": "导师",
  "No scenes yet": "暂无场景",
  "IDEA": "想法",
  "idea": "想法",
  "OUTLINED": "大纲",
  "outlined": "大纲",
  "DRAFT": "草稿",
  "draft": "草稿",
  "WRITTEN": "已写完",
  "written": "已写完",
  "REVISED": "已修订",
  "FINAL": "终稿",
  "final": "终稿",
  "Loading…": "加载中…",
  "Focus mode": "专注模式",
  "Clear formatting": "清除格式",
  "Italic": "斜体",
  "Strikethrough": "删除线",
  "Underline": "下划线",
  "Highlight": "高亮",
  "Lists": "列表",
  "Checklist": "任务清单",
  "Numbered list": "有序列表",
  "Bulleted list": "无序列表",
  "Outdent": "减少缩进",
  "Indent": "增加缩进",
  "Find in manuscript…": "在正文中查找…",
  "Previous match": "上一个匹配",
  "Next match": "下一个匹配",
  "Match case": "区分大小写",
  "Whole word": "全字匹配",
  "Regular expression": "正则表达式",
  "Replace…": "替换…",
  "Replace this match": "替换此匹配",
  "Replace all matches": "替换全部匹配",
  "Zoom out": "缩小",
  "Zoom in": "放大",
  "Fit corkboard to viewport": "让灵感板适应视口",
  "Focus selected": "聚焦选中项",
  "Reset zoom to 1:1": "重置缩放至 1:1",
  "What to include in the export": "选择导出内容",
  "Manuscript (scene text in order)": "正文（按顺序排列的场景文本）",
  "Outline (metadata, stats, table)": "大纲（元数据、统计、表格）",
  "Format": "格式",
  "Include inactive scenes": "包含非活跃场景",
  "Include parked scenes marked inactive. Off by default.": "包含标记为非活跃的搁置场景。默认关闭。",
  "Include scene titles": "包含场景标题",
  "Show \"#### scene title\" before each scene. Disable for a clean reader copy.": "在每个场景前显示“#### 场景标题”。如需纯净的阅读版本，请关闭。",
  "Number scenes (1, 2, 3…)": "为场景编号（1、2、3…）",
  "Replace scene titles with sequential numbers in the export.": "导出时使用连续序号替换场景标题。",
  "Include corkboard notes": "包含灵感板笔记",
  "Include sticky / brainstorm notes from the corkboard. Off by default.": "包含灵感板中的便签／头脑风暴笔记。默认关闭。",
  "Separator used between scenes in manuscript exports.": "设置正文导出中场景之间的分隔符。",
  "Project statistics": "项目统计",
  "Read Time": "阅读时间",
  "Project Overview": "项目概览",
  "Writing Sprint": "写作冲刺",
  "Duration:": "时长：",
  "Duration": "时长",
  "min": "分钟",
  "Start": "开始",
  "Stop": "停止",
  "This week": "本周",
  "SESSION (SINCE PROJECT OPENED)": "本次会话（自打开项目以来）",
  "Session": "本次会话",
  "Speed": "速度",
  "Streak": "连续写作",
  "Revisions": "修订量",
  "Progress Breakdown": "进度分布",
  "STATUS BREAKDOWN": "状态分布",
  "scenes": "场景",
  "CHAPTER WORD COUNTS": "各章字数",
  "CHAPTER WORD GOALS": "各章字数目标",
  "ACT BALANCE": "幕次占比",
  "Writing History": "写作历史",
  "Trend": "趋势",
  "Less": "较少",
  "More": "较多",
  "Daily goal": "每日目标",
  "Writing Trail": "写作轨迹",
  "Export CSV": "导出 CSV",
  "Current words": "当前字数",
  "Net tracked": "净变化",
  "Words added": "新增字数",
  "Words deleted": "删除字数",
  "Active days": "活跃写作日",
  "DAILY ACTIVITY": "每日活动",
  "RECENT SCENE MILESTONES": "最近场景里程碑",
  "Future scene snapshots will appear here.": "今后的场景快照会显示在这里。",
  "Characters & World": "人物与世界观",
  "POV DISTRIBUTION": "视角分布",
  "POV voices": "视角人物",
  "CHARACTER SCENE COVERAGE": "人物场景覆盖",
  "LOCATION FREQUENCY": "地点出现频率",
  "CHARACTER — CHAPTER HEATMAP": "人物—章节热力图",
  "Darker cells = more scene appearances in that chapter.": "单元格颜色越深，表示人物在该章出现的场景越多。",
  "Ch": "章",
  "Pacing & Tension": "节奏与张力",
  "AVG SCENE LENGTH PER ACT": "各幕平均场景长度",
  "Add intensity values from -10 to +10 to at least three scenes to draw the tension curve.": "为至少三个场景添加 -10 至 +10 的强度值，即可绘制张力曲线。",
  "WORD COUNT DISTRIBUTION": "字数分布",
  "Pacing Coach": "节奏指导",
  "PACING COACH": "节奏指导",
  "Scene length (bars) with conflict presence (dots). Long scenes without conflict may slow pacing.": "场景长度（条形）与冲突情况（圆点）。没有冲突的长场景可能会拖慢节奏。",
  "With conflict": "有冲突",
  "No conflict": "无冲突",
  "Prose Analysis": "文本分析",
  "Analyzing prose…": "正在分析文本…",
  "Dialogue vs Narrative": "对话与叙述",
  "DIALOGUE VS NARRATIVE": "对话与叙述",
  "dialogue": "对话",
  "Dialogue": "对话",
  "Narrative": "叙述",
  "Setup & Payoff Map": "铺垫与回收图",
  "Each row shows a setup scene and where it pays off.": "每行显示一个铺垫场景及其回收位置。",
  "Previous year": "上一年",
  "Calendar year": "日历年",
  "Next year": "下一年",
  "Falling Action": "下降动作",
  "Exposition": "背景交代",
  "Inciting Incident": "激励事件",
  "Flaws": "缺点",
  "Personality": "性格",
  "Tagline": "一句话简介",
  "Presence gaps": "出场空档",
  "Auto-Note: On": "自动建笔记：开启",
  "Auto-Note: Off": "自动建笔记：关闭",
  "Break Up": "分手",
  "No Way #1": "不可能 #1",
  "No Way #2": "不可能 #2",
  "Approach to the Inmost Cave": "接近隐秘深处",
  "Shields Up": "竖起心防",
  "Write scene references as wikilinks": "将场景引用写为双链",
  "wikilink": "双链",
  "Saved Presets": "已保存的预设",
  "+ save current": "+ 保存当前预设",
  "Clear all filters": "清除所有筛选",
  "Session (since project opened)": "本次会话（自打开项目以来）",
  "Status breakdown": "状态分布",
  "Act balance": "幕次占比",
  "Daily activity": "每日活动",
  "Recent scene milestones": "最近场景里程碑",
  "Pov distribution": "视角分布",
  "Character scene coverage": "人物场景覆盖",
  "Location frequency": "地点出现频率",
  "Character — chapter heatmap": "人物—章节热力图",
  "Avg scene length per act": "各幕平均场景长度",
  "word count distribution": "字数分布",
  "Pacing coach": "节奏指导",
  "Dialogue vs narrative": "对话与叙述",
  "Chapter word counts": "各章字数",
  "Chapter word goals": "各章字数目标",
  "Setups": "铺垫",
  "Payoffs": "回收",
  "Links": "链接",
  "Echo Finder": "重复表达检查",
  "Finding echoes…": "正在检查重复表达…",
  "Folder Word Counts": "文件夹字数统计",
  "Warnings": "警告",
  "Setup/Payoff": "铺垫 / 回收",
  "Structure": "结构",
  "Project Info": "项目信息",
  "idea, outlined, draft, written, revised, final": "想法、大纲、草稿、已写完、已修订、终稿",
  "Custom metadata fields": "自定义元数据字段",
  "StoryLine version": "StoryLine 版本",
  "BCP-47 tag used for word counting, reading time, dialogue %, stop-word filtering and PDF line wrapping. Choose Auto-detect to infer the script from manuscript text. Existing projects that still use the old default are updated too; otherwise set per-project by editing `language:` in the project frontmatter.": "用于字数统计、阅读时间、对话占比、停用词过滤和 PDF 换行的 BCP-47 语言标签。选择“自动检测”可根据正文文本推断文字系统。使用旧默认值的现有项目也会更新；也可编辑项目 Frontmatter 中的 `language:` 按项目设置。"
};

const TEXT_SKIP_SELECTORS = [
  ".cm-content",
  ".cm-line",
  ".markdown-source-view",
  ".markdown-reading-view",
  ".markdown-preview-view",
  ".markdown-embed",
  ".internal-embed",
  ".hover-popover",
  "code",
  "pre",
  "input",
  "textarea",
  "[contenteditable=true]",
  "[data-no-translate]",
  ".prompt",
  ".suggestion-container",
  ".sl-suggest-dropdown",
  ".scene-card-title",
  ".scene-card-preview",
  ".scene-card-body",
  ".scene-title",
  ".sl-scene-title",
  ".sl-scene-content",
  ".character-name",
  ".location-name",
  ".codex-entry-name",
  ".entity-name",
  ".stats-scene-link",
  ".internal-link"
];

function calledByStoryLine() {
  const stack = new Error().stack || "";
  return /plugins[\\/]storyline[\\/]main\.js|obsidian-storyline[\\/]|plugin:storyline(?:\b|:)/.test(stack);
}

class StoryLineChinesePlugin extends Plugin {
  async onload() {
    this.dictionary = new Map();
    this.restores = [];
    this.observers = new Map();
    this.markedElements = new Set();
    this.textChanges = new WeakMap();
    this.textRecords = new Set();
    this.attributeChanges = new WeakMap();
    this.attributeRecords = new Set();
    this.commandNames = new Map();
    this.settingsScanTimer = null;
    this.unloading = false;
    this.configDir = this.app.vault.configDir || ".obsidian";
    this.pluginDir = this.manifest.dir || `${this.configDir}/plugins/${this.manifest.id}`;
    this.translationsPath = `${this.pluginDir}/translations.json`;

    await this.loadTranslations();
    this.patchObsidianApi();
    this.translateCommands();
    this.scanDocuments();

    this.registerEvent(this.app.workspace.on("layout-change", () => {
      this.translateCommands();
      this.scanDocuments();
    }));
    this.app.workspace.onLayoutReady(() => {
      this.translateCommands();
      this.scanDocuments();
    });
  }

  async loadTranslations() {
    const adapter = this.app.vault.adapter;
    let imported = false;
    let stored = null;

    try {
      stored = JSON.parse(await adapter.read(this.translationsPath));
    } catch {
      stored = null;
    }

    if (stored && typeof stored === "object" && !Array.isArray(stored)) {
      for (const [source, target] of Object.entries(stored)) {
        this.addTranslation(source, target);
      }
    } else {
      try {
        const cachePath = `${this.configDir}/plugins/universal-ui-translator/translation-cache.json`;
        const storylinePath = `${this.configDir}/plugins/storyline/main.js`;
        const [cacheText, storylineCode] = await Promise.all([
          adapter.read(cachePath),
          adapter.read(storylinePath),
        ]);
        const cache = JSON.parse(cacheText);
        for (const entry of Object.values(cache.entries || {})) {
          if (!entry || entry.lang !== "zh-CN") continue;
          if (typeof entry.src !== "string" || typeof entry.tgt !== "string") continue;
          if (!entry.src.trim() || !entry.tgt.trim() || entry.src.length > 2000) continue;
          if (storylineCode.includes(entry.src)) {
            imported = this.addTranslation(entry.src, entry.tgt) || imported;
          }
        }
      } catch (error) {
        console.warn("[StoryLine 汉化] 未能导入已有缓存，将使用内置词库。", error);
      }
    }

    for (const [source, target] of Object.entries(TRANSLATIONS)) {
      this.dictionary.set(source, target);
    }

    const shouldSave = imported || !stored || Object.entries(TRANSLATIONS).some(([source, target]) => stored[source] !== target);
    if (shouldSave) {
      try {
        const output = Object.fromEntries([...this.dictionary.entries()].sort((a, b) => a[0].localeCompare(b[0])));
        await adapter.write(this.translationsPath, JSON.stringify(output, null, 2));
      } catch (error) {
        console.warn("[StoryLine 汉化] 无法保存离线词库。", error);
      }
    }
    console.info(`[StoryLine 汉化] 已加载 ${this.dictionary.size} 条离线译文。`);
  }

  addTranslation(source, target) {
    if (typeof source !== "string" || typeof target !== "string") return false;
    const key = source.trim();
    const value = target.trim();
    if (!key || !value || key === value || this.dictionary.has(key)) return false;
    this.dictionary.set(key, value);
    return true;
  }

  dynamicTranslation(text) {
    let match = text.match(/^Current:\s*/i);
    if (match) return `当前：${text.slice(match[0].length)}`;
    match = text.match(/^Project:\s*/i);
    if (match) return `项目：${text.slice(match[0].length)}`;
    match = text.match(/^Save color settings into "(.+)" instead of using the global defaults\.$/);
    if (match) return `将颜色设置保存到“${match[1]}”，而不使用全局默认设置。`;
    match = text.match(/^(\d{4}年\d{1,2}月\d{1,2}日星期[一二三四五六日]):\s*([\d,]+) words$/);
    if (match) return `${match[1]}：${match[2]} 字`;
    match = text.match(/^Chapter\s+(\d+)\.\s*([\d,]+) words, no goal set\. Set word goal\.$/i);
    if (match) return `第 ${match[1]} 章：${match[2]} 字，未设置目标。设置字数目标。`;
    match = text.match(/^Tracked activity only · since (\d{4}-\d{2}-\d{2})$/);
    if (match) return `仅统计已记录活动 · 自 ${match[1]} 起`;
    match = text.match(/^Today:\s*([\d,]+)\s*\/\s*([\d,]+) words$/i);
    if (match) return `今天：${match[1]} / ${match[2]} 字`;
    match = text.match(/^([\d,]+)\s*\/\s*([\d,]+) words\s*\((\d+)%\)$/i);
    if (match) return `${match[1]} / ${match[2]} 字（${match[3]}%）`;
    match = text.match(/^([\d,]+) words\s*\|\s*(\d+) active days$/i);
    if (match) return `${match[1]} 字 | ${match[2]} 个活跃写作日`;
    match = text.match(/^([\d,]+) words · Set goal$/i);
    if (match) return `${match[1]} 字 · 设置目标`;
    match = text.match(/^(\d+) of (\d+) goals set$/i);
    if (match) return `已设置 ${match[1]} / ${match[2]} 个目标`;
    match = text.match(/^Show (\d+) more…$/i);
    if (match) return `显示其余 ${match[1]} 项…`;
    match = text.match(/^SCENE LENGTH OUTLIERS \((\d+)\)$/i);
    if (match) return `场景长度异常值（${match[1]}）`;
    match = text.match(/^SETUP → PAYOFF CHAINS \((\d+) LINKS\)$/i);
    if (match) return `铺垫 → 回收链（${match[1]} 条链接）`;
    match = text.match(/^\+ New chapter \((\d+)\)$/i);
    if (match) return `+ 新建章节（${match[1]}）`;
    match = text.match(/^(Plotlines|Chapters|Characters|Locations|Scenes) \((\d+)\)$/i);
    if (match) {
      const labels = { plotlines: "故事线", chapters: "章节", characters: "人物", locations: "地点", scenes: "场景" };
      return `${labels[match[1].toLowerCase()]}（${match[2]}）`;
    }
    match = text.match(/^(\d[\d,]*) scenes? · ([\d,]+) words?$/i);
    if (match) return `${match[1]} 个场景 · ${match[2]} 字`;
    match = text.match(/^(\d[\d,]*) scenes? · ([\d,]+) characters?$/i);
    if (match) return `${match[1]} 个场景 · ${match[2]} 个字符`;
    match = text.match(/^([\d,]+) words? · ([\d,]+) documents?$/i);
    if (match) return `${match[1]} 字 · ${match[2]} 个文档`;
    match = text.match(/^(\d+) errors?$/i);
    if (match) return `${match[1]} 个错误`;
    match = text.match(/^(\d+) warnings?$/i);
    if (match) return `${match[1]} 个警告`;
    match = text.match(/^(\d+) info$/i);
    if (match) return `${match[1]} 条信息`;
    match = text.match(/^(\d+) scene\(s\) have no POV character assigned$/i);
    if (match) return `${match[1]} 个场景未分配视角人物`;
    match = text.match(/^(\d+) scene\(s\) have no plotline tags$/i);
    if (match) return `${match[1]} 个场景没有故事线标签`;
    match = text.match(/^Act imbalance: Act (\d+) has (\d+) scenes vs Act (\d+) with (\d+) scenes \(([\d.]+)× ratio\)$/i);
    if (match) return `幕次不均衡：第 ${match[1]} 幕有 ${match[2]} 个场景，第 ${match[3]} 幕有 ${match[4]} 个场景（相差 ${match[5]} 倍）`;
    match = text.match(/^(\d[\d,]*) (?:sc|scenes?)$/i);
    if (match) return `${match[1]} 个场景`;
    match = text.match(/^(\d[\d,]*) words?$/i);
    if (match) return `${match[1]} 字`;
    match = text.match(/^(\d[\d,]*) characters?$/i);
    if (match) return `${match[1]} 个字符`;
    match = text.match(/^(\d+(?:\.\d+)?)kw$/i);
    if (match) return `${match[1]} 千字`;
    match = text.match(/^(\d+(?:\.\d+)?)w$/i);
    if (match) return `${match[1]} 字`;
    match = text.match(/^(\d+)h\s*(\d+)m$/i);
    if (match) return `${match[1]} 小时 ${match[2]} 分钟`;
    match = text.match(/^(\d+)h$/i);
    if (match) return `${match[1]} 小时`;
    match = text.match(/^(\d+)\s*min$/i);
    if (match) return `${match[1]} 分钟`;
    match = text.match(/^(\d+)\s*wpm$/i);
    if (match) return `${match[1]} 字/分钟`;
    match = text.match(/^(\d+) days?$/i);
    if (match) return `${match[1]} 天`;
    match = text.match(/^(\d+(?:\.\d+)?)% complete$/i);
    if (match) return `已完成 ${match[1]}%`;
    match = text.match(/^(\d+) POV$/i);
    if (match) return `${match[1]} 个视角场景`;
    match = text.match(/^([\d,]+) scenes? \(avg ([\d,]+) words?\)$/i);
    if (match) return `${match[1]} 个场景（平均 ${match[2]} 字）`;
    match = text.match(/^([\d,]+) avg$/i);
    if (match) return `平均 ${match[1]} 字`;
    match = text.match(/^Median:\s*([\d,]+) words · Flagged outside (.+) range$/i);
    if (match) return `中位数：${match[1]} 字 · 标记超出 ${match[2]} 范围的场景`;
    match = text.match(/^—\s*([\d,]+) words$/);
    if (match) return `— ${match[1]} 字`;
    match = text.match(/^(.+?) — ([\d,]+) words$/);
    if (match) return `${match[1]} — ${match[2]} 字`;
    match = text.match(/^POV:\s*/i);
    if (match) return `视角：${text.slice(match[0].length)}`;
    match = text.match(/^A(\d+)C(.*)$/);
    if (match) {
      const chapter = match[2] === "?" ? "未定章" : /^\d+$/.test(match[2]) ? `第 ${match[2]} 章` : match[2] || "未分章";
      return `第 ${match[1]} 幕 · ${chapter}`;
    }
    const structureSuffix = (suffix) => suffix
      .replace(/^:\s*/, "：")
      .replace(/\s*\((\d+) scenes?\)\s*$/i, "（$1 个场景）")
      .replace(/\s*\((\d+)\)\s*$/, "（$1）");
    match = text.match(/^Act\s+(\d+)(.*)$/i);
    if (match) return `第 ${match[1]} 幕${structureSuffix(match[2])}`;
    match = text.match(/^(?:Chapter|Ch)\s+(\d+)(.*)$/i);
    if (match) return `第 ${match[1]} 章${structureSuffix(match[2])}`;
    match = text.match(/^(?:Chapter|Ch)\s+(.+)$/i);
    if (match) {
      const exact = this.dictionary.get(text);
      if (exact) return exact;
      return `章节：${match[1]}`;
    }
    match = text.match(/^Heading (\d+)$/i);
    if (match) return `标题 ${match[1]}`;
    match = text.match(/^(\d+) beats? · (\d+) acts?$/i);
    if (match) return `${match[1]} 个节拍 · ${match[2]} 幕`;
    return null;
  }

  translate(value) {
    if (typeof value !== "string" || !value) return value;
    const match = value.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!match) return value;
    const [, leading, source, trailing] = match;
    if (!source || !/[A-Za-z]/.test(source)) return value;
    const target = this.dynamicTranslation(source) || this.dictionary.get(source);
    if (!target || target === source) return value;
    return `${leading}${target}${trailing}`;
  }

  patchObsidianApi() {
    const textMethods = [
      [Setting, "setName", 0],
      [Setting, "setHeading", 0],
      [Setting, "setDesc", 0],
      [MenuItem, "setTitle", 0],
      [Notice, "setMessage", 0],
      [ButtonComponent, "setButtonText", 0],
      [ButtonComponent, "setTooltip", 0],
      [ExtraButtonComponent, "setTooltip", 0],
      [DropdownComponent, "addOption", 1],
      [TextComponent, "setPlaceholder", 0],
      [TextAreaComponent, "setPlaceholder", 0],
    ];
    for (const [component, method, argumentIndex] of textMethods) {
      this.patchMethod(component?.prototype, method, argumentIndex);
    }
    this.patchMethod(Modal?.prototype, "open", null);
    this.patchSettingsTab();
  }

  patchSettingsTab() {
    const tabs = this.app.setting?.pluginTabs || [];
    const tab = tabs.find((item) => (item.manifest?.id || item.plugin?.manifest?.id || item.id) === "storyline");
    if (!tab || typeof tab.display !== "function") return;
    const original = tab.display;
    const plugin = this;
    const wrapped = function (...args) {
      const result = original.apply(this, args);
      const scan = () => {
        plugin.mark(this.containerEl);
        plugin.translateTree(this.containerEl);
      };
      if (result && typeof result.then === "function") {
        return result.then((value) => {
          scan();
          plugin.scheduleSettingsScan();
          return value;
        });
      }
      scan();
      plugin.scheduleSettingsScan();
      return result;
    };
    tab.display = wrapped;
    this.restores.push(() => {
      if (tab.display === wrapped) tab.display = original;
    });
  }

  patchMethod(prototype, method, argumentIndex) {
    if (!prototype || typeof prototype[method] !== "function") return;
    const original = prototype[method];
    const plugin = this;
    const wrapped = function (...args) {
      const active = calledByStoryLine();
      if (active && prototype === DropdownComponent?.prototype && method === "addOption" && args[0] === "chars") {
        args[1] = "字符";
      } else if (active && argumentIndex !== null && typeof args[argumentIndex] === "string") {
        args[argumentIndex] = plugin.translate(args[argumentIndex]);
      }
      if (active) plugin.markComponent(this);
      const result = original.apply(this, args);
      if (active) {
        plugin.markComponent(this);
        const root = plugin.componentRoot(this);
        if (root) plugin.translateTree(root);
      }
      return result;
    };
    prototype[method] = wrapped;
    this.restores.push(() => {
      if (prototype[method] === wrapped) prototype[method] = original;
    });
  }

  componentRoot(component) {
    return component.modalEl || component.settingEl || component.contentEl || component.messageEl ||
      component.buttonEl || component.inputEl || component.selectEl || component.titleEl ||
      component.nameEl || component.descEl || component.controlEl || null;
  }

  markComponent(component) {
    const roots = [
      component.modalEl,
      component.settingEl,
      component.contentEl,
      component.messageEl,
      component.buttonEl,
      component.inputEl,
      component.selectEl,
      component.titleEl,
      component.nameEl,
      component.descEl,
      component.controlEl,
    ];
    for (const element of roots) {
      if (element && typeof element.setAttribute === "function") this.mark(element);
    }
  }

  mark(element) {
    if (!element || element.hasAttribute(MARKER)) return;
    element.setAttribute(MARKER, "");
    this.markedElements.add(element);
  }

  isStoryLineTab(element) {
    const setting = this.app.setting;
    const tab = setting?.activeTab;
    if (!tab || !element) return false;
    const id = tab.manifest?.id || tab.plugin?.manifest?.id || tab.id;
    return id === "storyline" && Boolean(tab.containerEl?.contains(element) || setting.modalEl?.contains(element));
  }

  isInScope(node) {
    const element = node.nodeType === 3 ? node.parentElement : node;
    if (!element || typeof element.closest !== "function") return false;
    if (element.closest(`[${MARKER}]`)) return true;
    const leaf = element.closest(".workspace-leaf-content");
    const type = leaf?.getAttribute("data-type") || "";
    if (/^story-?line(?:-|$)/i.test(type)) return true;
    if (this.isStoryLineTab(element)) return true;
    const notice = element.closest(".notice");
    if (notice) {
      const text = (node.nodeValue || element.textContent || "").trim();
      return this.dictionary.has(text) || Boolean(this.dynamicTranslation(text));
    }
    return false;
  }

  shouldSkipText(element) {
    if (!element || typeof element.closest !== "function") return true;
    return TEXT_SKIP_SELECTORS.some((selector) => element.closest(selector));
  }

  translateTextNode(node) {
    if (!node || node.nodeType !== 3 || this.unloading) return;
    const parent = node.parentElement;
    if (!parent || this.shouldSkipText(parent) || !this.isInScope(node)) return;
    const current = node.nodeValue || "";
    const previous = this.textChanges.get(node);
    if (previous && current === previous.translated) return;
    const translated = this.translate(current);
    if (translated === current) {
      if (previous) {
        this.textChanges.delete(node);
        this.textRecords.delete(previous);
      }
      return;
    }
    const record = previous || { node, original: current, translated };
    record.original = current;
    record.translated = translated;
    if (!previous) {
      this.textChanges.set(node, record);
      this.textRecords.add(record);
    }
    node.nodeValue = translated;
  }

  translateAttribute(element, name) {
    if (!element || element.nodeType !== 1 || this.unloading) return;
    if (element.closest("[data-no-translate], .cm-content, .markdown-source-view, .markdown-reading-view, .internal-link, [data-path]")) return;
    if (!this.isInScope(element)) return;
    const current = element.getAttribute(name);
    if (current === null) return;
    let records = this.attributeChanges.get(element);
    const previous = records?.get(name);
    if (previous && current === previous.translated) return;
    const translated = this.translate(current);
    if (translated === current) {
      if (previous) {
        records.delete(name);
        this.attributeRecords.delete(previous);
      }
      return;
    }
    if (!records) {
      records = new Map();
      this.attributeChanges.set(element, records);
    }
    const record = previous || { element, name, original: current, translated };
    record.original = current;
    record.translated = translated;
    records.set(name, record);
    if (!previous) this.attributeRecords.add(record);
    element.setAttribute(name, translated);
  }

  translateElement(element) {
    for (const name of ["title", "placeholder", "aria-label", "data-tooltip"]) {
      this.translateAttribute(element, name);
    }
  }

  translateTree(root) {
    if (!root || this.unloading) return;
    if (root.nodeType === 3) {
      this.translateTextNode(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    const element = root.nodeType === 1 ? root : null;
    if (element) {
      if (this.isInScope(element)) this.translateElement(element);
      if (this.shouldSkipText(element)) return;
    }
    const scope = element || root;
    if (typeof scope.querySelectorAll === "function") {
      for (const child of scope.querySelectorAll("[title], [placeholder], [aria-label], [data-tooltip]")) {
        this.translateElement(child);
      }
    }
    const documentRef = root.ownerDocument || (root.nodeType === 9 ? root : document);
    if (!documentRef?.createTreeWalker) return;
    const walker = documentRef.createTreeWalker(root, 4);
    let node = walker.nextNode();
    while (node) {
      this.translateTextNode(node);
      node = walker.nextNode();
    }
  }

  scheduleSettingsScan() {
    if (this.settingsScanTimer !== null || this.unloading) return;
    const settings = this.app.setting;
    const view = settings?.modalEl?.ownerDocument?.defaultView || window;
    this.settingsScanTimer = view.setTimeout(() => {
      this.settingsScanTimer = null;
      if (this.unloading) return;
      const tab = this.app.setting?.activeTab;
      const id = tab?.manifest?.id || tab?.plugin?.manifest?.id || tab?.id;
      if (id === "storyline" && tab.containerEl) {
        this.mark(tab.containerEl);
        this.translateTree(tab.containerEl);
      }
    }, 50);
  }

  observeDocument(documentRef) {
    if (!documentRef?.body || this.observers.has(documentRef)) return;
    const Observer = documentRef.defaultView?.MutationObserver || globalThis.MutationObserver;
    if (!Observer) return;
    const observer = new Observer((records) => {
      if (this.unloading) return;
      for (const record of records) {
        if (record.type === "characterData") {
          this.translateTextNode(record.target);
        } else if (record.type === "attributes") {
          this.translateAttribute(record.target, record.attributeName);
        } else {
          for (const node of record.addedNodes) this.translateTree(node);
        }
      }
      const settingsModal = this.app.setting?.modalEl;
      if (settingsModal && records.some((record) => settingsModal.contains(record.target))) {
        this.scheduleSettingsScan();
      }
    });
    observer.observe(documentRef.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["title", "placeholder", "aria-label", "data-tooltip"],
    });
    this.observers.set(documentRef, observer);
  }

  scanDocuments() {
    if (this.unloading || typeof document === "undefined") return;
    const documents = new Set([document]);
    this.app.workspace.iterateAllLeaves((leaf) => {
      const owner = leaf.view?.containerEl?.ownerDocument;
      if (owner) documents.add(owner);
    });
    const settingsDocument = this.app.setting?.modalEl?.ownerDocument;
    if (settingsDocument) documents.add(settingsDocument);

    for (const documentRef of documents) {
      this.observeDocument(documentRef);
      for (const leaf of documentRef.querySelectorAll('.workspace-leaf-content[data-type^="story-line"], .workspace-leaf-content[data-type^="storyline"]')) {
        this.mark(leaf);
      }
      for (const ribbon of documentRef.querySelectorAll('.side-dock-ribbon-action[aria-label^="StoryLine"]')) {
        this.mark(ribbon);
      }
      const tab = this.app.setting?.activeTab;
      const id = tab?.manifest?.id || tab?.plugin?.manifest?.id || tab?.id;
      if (id === "storyline" && tab.containerEl) this.mark(tab.containerEl);
      if (documentRef.body) this.translateTree(documentRef.body);
    }
  }

  translateCommands() {
    const manager = this.app.commands;
    const commands = manager?.commands ? Object.values(manager.commands) : manager?.listCommands?.() || [];
    for (const command of commands) {
      if (!command.id?.startsWith("storyline:")) continue;
      if (!this.commandNames.has(command.id)) this.commandNames.set(command.id, command.name);
      const original = this.commandNames.get(command.id);
      const prefixed = original.match(/^StoryLine:\s*(.+)$/i);
      command.name = prefixed ? `StoryLine: ${this.translate(prefixed[1])}` : this.translate(original);
    }
  }

  onunload() {
    this.unloading = true;
    if (this.settingsScanTimer !== null) {
      clearTimeout(this.settingsScanTimer);
      this.settingsScanTimer = null;
    }
    for (const observer of this.observers.values()) observer.disconnect();
    this.observers.clear();
    for (const restore of this.restores.reverse()) restore();
    this.restores = [];
    for (const [id, name] of this.commandNames) {
      const command = this.app.commands?.commands?.[id];
      if (command) command.name = name;
    }
    for (const record of this.textRecords) {
      if (record.node?.isConnected && record.node.nodeValue === record.translated) {
        record.node.nodeValue = record.original;
      }
    }
    for (const record of this.attributeRecords) {
      if (record.element?.isConnected && record.element.getAttribute(record.name) === record.translated) {
        record.element.setAttribute(record.name, record.original);
      }
    }
    for (const element of this.markedElements) {
      if (element?.isConnected) element.removeAttribute(MARKER);
    }
    this.textRecords.clear();
    this.attributeRecords.clear();
    this.markedElements.clear();
  }
}

module.exports = StoryLineChinesePlugin;

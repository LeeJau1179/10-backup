# Obsidian-S 目录指引

本 vault 是《逆世书》小说创作库。本文件只做**目录导航**，各层具体规则见对应子 AGENTS.md（见文末索引），不在此复述。

## 全库铁律

- **初稿修改铁律**：修改初稿时，严格以第一版（原文基底）为准，未提及的内容一律原样保留；只修改用户明确指出的局部位置，并仅输出对应的局部替换片段，严禁反复修改已定内容，严禁大面积擅自重写覆盖。讨论阶段可自由分析、提出备选写法，但不擅自落盘或改动已定内容。
- **讨论不等于设定，解释不等于约束，否定旧方案不等于新增永久禁令。**
- 改任何文件都直接改成最新内容，不留痕迹：不写来源、修订记录、日期标注、「作者定／作者对话」、「改为／删除／原来」之类的改动说明。改动历史由 git 记录。
- **修改前拉取、修改后提交推送**：每次修改文件前先拉取远端最新提交（`git pull --rebase`）；修改完毕后默认直接提交本次改动并推送至远端（若拉取出现冲突，或工作区存在非本次改动的文件，先停下向用户确认）。
- 普通内容编辑和普通笔记新建可直接操作文件，不强制使用 Obsidian CLI。已有笔记的改名、移动须通过 Obsidian 应用内操作（界面、插件或 CLI，且须显式调用 `Obsidian.com vault=Obsidian-S`，禁用裸 `obsidian`），并开启自动更新内部链接；不得用文件系统改名、移动绕过链接更新。场景新建、改序与改标题见 [[StoryLine/逆世书/场景管理SOP]]。删除须走回收站，禁止永久删除。
- 场景卡 `synopsis` 记事件及核心变化，`conflict` 记矛盾；SceneNotes 记节拍、边界和正文待改。写法见 `StoryLine/逆世书/AGENTS.md`「场景卡与 SceneNotes」。

## 顶层目录

| 路径 | 用途 |
| --- | --- |
| `StoryLine/` | 小说主库（StoryLine 插件 + 《逆世书》） |
| `小剧场.md` | 番外／小剧场对话集 |
| `.obsidian/` | Obsidian 配置与插件（勿手改） |
| `.opencode/` `.claude/` `.agents/` `.claudian/` `copilot/` | AI 工具配置、skills、会话（非小说内容） |
| `.git/` `.gitignore` | 版本控制 |

## 《逆世书》结构（`StoryLine/逆世书/`）

| 路径                          | 用途                                                                                |
| --------------------------- | --------------------------------------------------------------------------------- |
| `Codex/`                    | 跨本共用设定层：Characters / Culture / Items / Locations / Lore / Organizations / Systems |
| `System/`                   | StoryLine 插件数据（`codex-categories.json` 等），**禁止放 `.md`**                           |
| `今生/`                       | 本一（正文主体）                                                                          |
| `今生/Codex/`                 | 本一层设定：Characters / Locations / Items / Culture / Lore / Organizations；Systems 空置  |
| `今生/Scenes/Act 0–5、Act 99/` | 场景卡（成果驱动）                                                                         |
| `今生/SceneNotes/`            | 场景笔记：节拍、边界、正文待改                                                                   |
| `今生/Notes/`                 | 作者工作区与写作规范（文风、AI 语录、大纲、课表、排期等）                                                     |
| `今生/Research/`              | 研究资料                                                                              |
| `今生/Archive/`               | 归档场景卡                                                                             |
| `今生/System/`                | StoryLine 插件数据（board / plotgrid / plotlines / timeline / characters / stats 等）    |
| `初世/`、`前尘/`                 | 其他故事线（当前仅 storyline 主文件 + `System/` 数据）                                           |
| `StoryLine/Codex/`          | 空置目录（仅登记，不删）                                                                      |

## 规范入口索引

- [[StoryLine/逆世书/AGENTS]]（写作主规范、写正文 SOP、场景卡与 SceneNotes）
- [[StoryLine/逆世书/场景管理SOP]]（新建场景、改序、改标题、链接、`tags` 故事线与插件同步）
- [[StoryLine/逆世书/Codex/AGENTS]]（设定层目录、命名、单一事实源、人物卡分工）
- [[StoryLine/逆世书/今生/Notes/AGENTS]]（Notes 定位与单向依赖）

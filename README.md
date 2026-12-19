# Markdown 在线阅读器

一个可直接在浏览器中使用的 Markdown 阅读器，支持本地文件和网络原文。[打开在线阅读器](https://yotooapp.com/mdreader/)

## 打开文档

- **本地文件**。拖入单个 `.md` 或 `.markdown` 文件，或清空链接输入框后点击「打开」，再选择文件。本地文件在浏览器中读取，无需上传。
- **网络文档**。在输入框填写 Markdown 原文地址，点击「打开」或按回车。输入框默认填入项目的 [需求文档地址](https://yotooapp.com/mdreader/prd.md)。
- **分享链接**。打开网络文档后，点击工具栏的链条图标复制阅读链接。收件人打开该链接时，阅读器会自动加载指定文档。

网络地址应直接返回 Markdown 文本。跨域来源须允许浏览器读取，HTTPS 页面请使用 HTTPS 原文地址。

## 阅读与预览

- 支持标题、列表、任务列表、表格、图片、链接和代码块等常见 Markdown 内容。宽表格和代码块可在各自区域内横向滚动。
- 点击铅笔图标打开「编辑原文」，左侧编辑，右侧实时预览，两栏按滚动进度同步。修改仅用于当前页面预览，刷新或重新打开文档后丢弃。
- 点击剪贴板图标复制当前 Markdown 文本，包含临时编辑。网络文档的分享链接仍指向原始地址。
- 支持浅色和深色主题。全屏阅读会隐藏页面的标题栏和页脚，并请求浏览器全屏。可通过同一图标或 Esc 退出。
- 文档正文在阅读区内滚动，加载、错误和复制反馈通过顶部提示显示。

## 链接参数

| 参数 | 说明 |
| --- | --- |
| `url` | 自动打开的 Markdown 原文地址。对地址使用 `encodeURIComponent` 编码，避免其中的查询参数和片段影响外层链接。 |
| `theme` | `light` 为浅色，`dark` 为深色。省略时使用浅色。 |

```text
https://yotooapp.com/mdreader/?url=https%3A%2F%2Fyotooapp.com%2Fmdreader%2Fprd.md&theme=dark
```

## 本地开发

项目使用 Vite、原生 JavaScript 和 Markdown-it。使用 Node.js 20.19 及以上的 20.x 版本，或 Node.js 22.12 及以上版本。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址，访问 `/mdreader/`。页面显示的版本号来自 `package.json`。

## 构建与部署

```sh
npm test
npm run build
npm run preview
```

预览时访问 `/mdreader/`。发布时将 `dist/` 内的 `index.html`、`assets/` 和 `prd.md` 放到站点的 `/mdreader/` 目录。Vite 的 `base` 已设为 `/mdreader/`，生成的静态文件由 `/mdreader/assets/` 提供。

| 路径 | 用途 |
| --- | --- |
| `index.html` | 页面入口 |
| `src/main.js` | 文档加载、编辑与阅读交互 |
| `src/markdown.js` | Markdown 渲染、文档地址与分享链接处理 |
| `src/style.css` | 页面布局与主题 |
| `public/prd.md` | 默认文档，构建时复制到产物根目录 |
| `tests/markdown.test.js` | 链接、渲染和地址校验测试 |

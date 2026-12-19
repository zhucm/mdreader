# Markdown 在线阅读器项目约定

- 需求以 `prd.md` 为准。根目录保留页面入口与构建配置，`src/` 存放前端源码和样式，`tests/` 存放自动化测试。
- 使用 Node.js、Vite 和 Markdown-it。执行 `npm install` 安装依赖，执行 `npm run dev` 启动开发服务。
- 交付前执行 `npm test` 和 `npm run build`，再用 `npm run preview` 检查 `/mdreader/` 页面和构建资源。
- 生产入口为 `https://yotooapp.com/mdreader/`。Vite 的 `base` 固定为 `/mdreader/`，部署时将 `dist/` 内的文件放入该路径。分享链接保留当前入口路径。
- `dist/` 和 `node_modules/` 属于可重新生成的目录，不提交版本库。样式通过 HTML 的 `<head>` 加载。

import assert from 'node:assert/strict'
import test from 'node:test'
import { getDocumentUrl, getReaderUrl, isHtmlDocument, renderMarkdown } from '../src/markdown.js'

test('分享链接保留生产子路径与完整文档地址', () => {
  const page = 'https://yotooapp.com/mdreader/'
  const documentUrl = 'https://example.org/guide?x=a%26b&y=%E4%B8%AD#part'
  const shared = getReaderUrl(page, documentUrl)
  assert.equal(shared.pathname, '/mdreader/')
  assert.equal(shared.searchParams.get('url'), documentUrl)
  assert.equal(getReaderUrl(shared).href, page)
  const themedPage = `${page}?theme=dark`
  const themedShare = getReaderUrl(themedPage, documentUrl)
  assert.equal(themedShare.searchParams.get('theme'), 'dark')
  assert.equal(getReaderUrl(themedShare).href, themedPage)
})

test('验证文档地址和 HTML 响应', () => {
  assert.equal(getDocumentUrl(' https://example.org/guide ').pathname, '/guide')
  assert.throws(() => getDocumentUrl('file:///guide.md'), /HTTP/)
  assert.throws(() => getDocumentUrl('https://name:pass@example.org/'), /凭据/)
  assert.equal(isHtmlDocument('text/html; charset=utf-8', '# title'), true)
  assert.equal(isHtmlDocument('text/plain', '\n<!DOCTYPE HTML>'), true)
  assert.equal(isHtmlDocument('text/markdown', '# title'), false)
})

test('渲染表格、任务列表和代码，解析网络文档中的相对路径', () => {
  const input = '# 标题\n\n- [x] 已完成\n- [ ] 待处理\n\n| A | B |\n| - | - |\n| C | D |\n\n```js\nconst a = 1\n```\n\n![图](../pic.png) [下一页](next.md)'
  const html = renderMarkdown(input, 'https://example.org/docs/intro/guide.md')
  assert.match(html, /<h1>标题<\/h1>/)
  assert.match(html, /disabled checked> 已完成/)
  assert.match(html, /disabled> 待处理/)
  assert.match(html, /<table>/)
  assert.match(html, /class="language-js"/)
  assert.match(html, /src="https:\/\/example.org\/docs\/pic.png"/)
  assert.match(html, /href="https:\/\/example.org\/docs\/intro\/next.md"/)
})

test('禁用原始 HTML 和危险 URI，且本地文件不加载站点相对资源', () => {
  const html = renderMarkdown('<script>example()</script>\n\n[link](javascript:alert%281%29) ![图](pic.png)')
  assert.match(html, /&lt;script&gt;/)
  assert.doesNotMatch(html, /<script>|href="javascript:|src="pic.png"/)
})

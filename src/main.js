import { getDocumentUrl, getReaderUrl, isHtmlDocument, renderMarkdown } from './markdown.js'
import { version } from '../package.json'

document.querySelector('#reader-version').textContent = `v${version}`

const form = document.querySelector('#remote-form')
const input = document.querySelector('#remote-url')
const file = document.querySelector('#local-file')
const dropZone = document.querySelector('#drop-zone')
const welcome = document.querySelector('#welcome')
const view = document.querySelector('#document-view')
const article = document.querySelector('#article')
const sourceView = document.querySelector('#source-view')
const sourceNote = document.querySelector('#source-note')
const sourceEditor = document.querySelector('#source-editor')
const sourceToggle = document.querySelector('#source-toggle')
const copySource = document.querySelector('#copy-source')
const toast = document.querySelector('#toast')
const documentName = document.querySelector('#document-name')
const share = document.querySelector('#share')
const readingMode = document.querySelector('#reading-mode')
const themeToggle = document.querySelector('#theme-toggle')

let currentOperation
let documentSourceUrl
let toastTimeout
let fullscreenPending = false
const syncedScrollPositions = new WeakMap()

function beginOperation(message) {
  currentOperation?.abort()
  currentOperation = new AbortController()
  showToast(message, { duration: 0 })
  return currentOperation
}

function updatePreview(text) {
  article.innerHTML = text.trim() ? renderMarkdown(text, documentSourceUrl) : '<p>文档为空</p>'
  for (const table of article.querySelectorAll('table')) {
    const wrapper = document.createElement('div')
    wrapper.className = 'table-scroll'
    wrapper.tabIndex = 0
    wrapper.setAttribute('role', 'region')
    wrapper.setAttribute('aria-label', '表格')
    table.before(wrapper)
    wrapper.append(table)
  }
}

function setSourceView(active) {
  sourceView.hidden = !active
  sourceNote.hidden = !active
  sourceToggle.setAttribute('aria-expanded', String(active))
  sourceToggle.title = active ? '收起原文' : '编辑原文'
  sourceToggle.setAttribute('aria-label', sourceToggle.title)
}

function showDocument(text, name, sourceUrl, requestedUrl) {
  documentSourceUrl = sourceUrl
  sourceEditor.value = text
  sourceEditor.scrollTop = 0
  setSourceView(false)
  updatePreview(text)
  documentName.textContent = name
  hideToast()
  welcome.hidden = true
  view.hidden = false
  article.scrollTop = 0
  share.hidden = !requestedUrl
  history.replaceState(null, '', getReaderUrl(location.href, requestedUrl))
  if (!requestedUrl) input.value = ''
}

function reportError(operation, message) {
  if (operation !== currentOperation) return
  showToast(message, { error: true })
}

async function openRemote(value) {
  const operation = beginOperation('正在加载文档…')
  let url
  try {
    url = getDocumentUrl(value)
  } catch (failure) {
    reportError(operation, failure.message)
    return
  }

  const timeout = setTimeout(() => operation.abort('timeout'), 15000)
  try {
    const response = await fetch(url, { signal: operation.signal, credentials: 'omit' })
    if (!response.ok) throw new Error(`链接返回 HTTP ${response.status}，请检查文档地址后重试。`)

    const text = await response.text()
    if (operation !== currentOperation) return
    if (isHtmlDocument(response.headers.get('content-type') ?? '', text)) {
      throw new Error('此链接返回的是网页，请换用 Markdown 原文地址。')
    }
    const sourceUrl = new URL(response.url || url.href)
    const name = sourceUrl.pathname.split('/').filter(Boolean).at(-1) || sourceUrl.hostname
    let displayName = name
    try {
      displayName = decodeURIComponent(name)
    } catch {
      // 无法解码的路径片段按原样显示。
    }
    showDocument(text, displayName, sourceUrl, url.href)
  } catch (failure) {
    const message = operation.signal.reason === 'timeout'
      ? '文档加载超时，请重试。'
      : failure instanceof TypeError
        ? '浏览器无法读取此地址。请检查网络、来源的跨域权限，或改用 HTTPS 原文链接。'
        : failure.message
    reportError(operation, message)
  } finally {
    clearTimeout(timeout)
  }
}

async function openLocal(files) {
  const operation = beginOperation('正在读取文件…')
  if (files.length !== 1 || !/\.(md|markdown)$/i.test(files[0].name)) {
    reportError(operation, '请选择一个 .md 或 .markdown 文件。')
    return
  }
  const selected = files[0]
  try {
    const text = await selected.text()
    if (operation === currentOperation) showDocument(text, selected.name)
  } catch {
    reportError(operation, '无法读取此文件，请重新选择。')
  }
}

document.querySelector('#clear-url').addEventListener('click', () => {
  input.value = ''
  input.focus()
})

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const value = input.value.trim()
  if (value) {
    openRemote(value)
  } else {
    file.click()
  }
})

file.addEventListener('change', () => {
  if (file.files.length) openLocal(file.files)
  file.value = ''
})

document.addEventListener('dragover', (event) => {
  if (!event.dataTransfer.types.includes('Files')) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
  dropZone.classList.add('dragging')
})
document.addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) dropZone.classList.remove('dragging')
})
document.addEventListener('drop', (event) => {
  dropZone.classList.remove('dragging')
  if (!event.dataTransfer.types.includes('Files')) return
  event.preventDefault()
  openLocal(event.dataTransfer.files)
})

function setReadingMode(active) {
  document.body.classList.toggle('reading-mode', active)
  readingMode.setAttribute('aria-pressed', String(active))
  readingMode.title = active ? '退出全屏阅读（Esc）' : '全屏阅读'
}

function scrollProgress(pane) {
  const range = pane.scrollHeight - pane.clientHeight
  return range > 0 ? pane.scrollTop / range : null
}

function setScrollProgress(pane, progress) {
  pane.scrollTop = progress * (pane.scrollHeight - pane.clientHeight)
  // Acknowledge the scroll event from this assignment without reflecting it back.
  syncedScrollPositions.set(pane, pane.scrollTop)
}

function syncScroll(from, to) {
  const expected = syncedScrollPositions.get(from)
  syncedScrollPositions.delete(from)
  if (sourceView.hidden || from.scrollTop === expected) return

  const progress = scrollProgress(from)
  if (progress !== null) setScrollProgress(to, progress)
}

sourceEditor.addEventListener('scroll', () => syncScroll(sourceEditor, article))
article.addEventListener('scroll', () => syncScroll(article, sourceEditor))

sourceToggle.addEventListener('click', () => {
  const editing = sourceView.hidden
  const progress = scrollProgress(article) ?? 0
  setSourceView(editing)
  if (editing) {
    sourceEditor.focus({ preventScroll: true })
    setScrollProgress(sourceEditor, progress)
  }
  setScrollProgress(article, progress)
})

sourceEditor.addEventListener('input', () => {
  const progress = scrollProgress(sourceEditor) ?? scrollProgress(article) ?? 0
  updatePreview(sourceEditor.value)
  setScrollProgress(article, progress)
})

readingMode.addEventListener('click', async () => {
  if (fullscreenPending) return

  const root = document.documentElement
  const active = readingMode.getAttribute('aria-pressed') === 'true'
  const browserFullscreen = document.fullscreenElement === root
  if (!active) setReadingMode(true)
  if (active && !browserFullscreen) {
    setReadingMode(false)
    return
  }
  if (!browserFullscreen && !document.fullscreenEnabled) return

  fullscreenPending = true
  try {
    if (browserFullscreen) {
      await document.exitFullscreen()
    } else {
      await root.requestFullscreen()
    }
  } catch {
    // Keep the in-page reading mode if the browser rejects the fullscreen request.
  } finally {
    fullscreenPending = false
  }
})

document.addEventListener('fullscreenchange', () => {
  setReadingMode(document.fullscreenElement === document.documentElement)
})

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !document.fullscreenElement && readingMode.getAttribute('aria-pressed') === 'true') {
    setReadingMode(false)
  }
})

function hideToast() {
  clearTimeout(toastTimeout)
  toast.classList.remove('visible')
}

function showToast(message, { error = false, duration = error ? 4500 : 2400 } = {}) {
  clearTimeout(toastTimeout)
  toast.classList.toggle('error', error)
  toast.classList.add('visible')
  toast.textContent = message
  if (duration) toastTimeout = setTimeout(hideToast, duration)
}

async function copyText(text, successMessage, failureMessage) {
  const operation = currentOperation
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    if (operation === currentOperation) showToast(failureMessage, { error: true })
    return
  }
  if (operation === currentOperation) showToast(successMessage)
}

copySource.addEventListener('click', () => {
  copyText(sourceEditor.value, '已复制 Markdown 原文。', '复制失败，请在编辑原文中手动复制。')
})

share.addEventListener('click', () => {
  copyText(location.href, '已复制文档链接。', '请从浏览器地址栏复制文档链接。')
})

function setTheme(theme) {
  const dark = theme === 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  themeToggle.setAttribute('aria-pressed', String(dark))
  themeToggle.title = dark ? '切换到浅色模式' : '切换到深色模式'
}

themeToggle.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  const url = new URL(location.href)
  url.searchParams.set('theme', theme)
  history.replaceState(null, '', url)
  setTheme(theme)
})

const initialParams = new URL(location.href).searchParams
setTheme(initialParams.get('theme'))
const initialUrl = initialParams.get('url')
if (initialUrl !== null) {
  input.value = initialUrl
  openRemote(initialUrl)
}

import MarkdownIt from 'markdown-it'

const markdown = new MarkdownIt({ html: false })

markdown.renderer.rules.task_checkbox = (tokens, index) => {
  const checked = tokens[index].meta.checked ? ' checked' : ''
  return `<input type="checkbox" aria-label="任务状态" disabled${checked}> `
}

export function getDocumentUrl(value) {
  let url
  try {
    url = new URL(value.trim())
  } catch {
    throw new Error('请输入完整的 HTTP 或 HTTPS 文档地址。')
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('请输入完整的 HTTP 或 HTTPS 文档地址，地址中请勿包含登录凭据。')
  }
  return url
}

export function getReaderUrl(pageUrl, documentUrl) {
  const url = new URL(pageUrl)
  if (documentUrl) {
    url.searchParams.set('url', documentUrl)
  } else {
    url.searchParams.delete('url')
  }
  return url
}

export function isHtmlDocument(contentType, text) {
  return /^(?:text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(contentType)
    || /^\s*(?:<!doctype\s+html\b|<html(?:\s|>)|<head(?:\s|>)|<body(?:\s|>))/i.test(text)
}

export function renderMarkdown(text, sourceUrl) {
  const tokens = markdown.parse(text, {})

  for (const [index, block] of tokens.entries()) {
    const first = block.children?.[0]
    if (tokens[index - 2]?.type === 'list_item_open' && first?.type === 'text') {
      const marker = /^\[([ xX])\](?:[ \t]+|$)/.exec(first.content)
      if (marker) {
        first.content = first.content.slice(marker[0].length)
        const checkbox = new first.constructor('task_checkbox', '', 0)
        checkbox.meta = { checked: marker[1] !== ' ' }
        block.children.unshift(checkbox)
      }
    }

    for (const token of block.children ?? []) {
      const attribute = { image: 'src', link_open: 'href' }[token.type]
      if (!attribute) continue

      const value = token.attrGet(attribute)
      if (!sourceUrl && value.startsWith('#') && token.type === 'link_open') continue
      try {
        const url = new URL(value, sourceUrl)
        const protocols = token.type === 'image' ? ['http:', 'https:'] : ['http:', 'https:', 'mailto:', 'tel:']
        if (!protocols.includes(url.protocol)) throw new Error('Unsupported protocol')
        token.attrSet(attribute, url.href)
      } catch {
        token.attrs = token.attrs.filter(([name]) => name !== attribute)
      }
    }
  }

  return markdown.renderer.render(tokens, markdown.options, {})
}

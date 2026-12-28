// Runs inside the page before printing. Makes Chromium 92 lay out like Chromium 80 by undoing
// CSS that Chromium 80 ignored: unsupported properties and selectors, and gap on flex containers.
module.exports = function chromium80Compat() {
  const dropProps = ['aspect-ratio','text-underline-offset','text-decoration-thickness','counter-set',
    'inset-block','inset-block-start','inset-block-end','inset-inline','inset-inline-start','inset-inline-end',
    'content-visibility','contain-intrinsic-size']
  const dropFontDescriptors = ['ascent-override','descent-override','line-gap-override','size-adjust']
  const badSelector = /::marker|:is\(|:where\(|:focus-visible/
  const clean = style => {
    for (const p of dropProps) style.removeProperty(p)
    for (const p of ['overflow-x','overflow-y'])
      if (style.getPropertyValue(p) === 'clip') style.removeProperty(p)
  }
  // The inset shorthand expands into top/right/bottom/left, so it is removed from the source text,
  // where it can be told apart from those properties.
  const noInset = css => css.replace(/(^|[;{\s])inset\s*:[^;}]*;?/g, '$1')
  for (const el of document.querySelectorAll('style')) if (/inset\s*:/.test(el.textContent)) el.textContent = noInset(el.textContent)
  for (const el of document.querySelectorAll('[style]')) if (/inset\s*:/.test(el.getAttribute('style'))) el.setAttribute('style', noInset(el.getAttribute('style')))
  const walk = rules => {
    for (let i = rules.length - 1; i >= 0; i--) {
      const rule = rules[i]
      if (rule.selectorText !== undefined && badSelector.test(rule.selectorText)) { rule.parentStyleSheet && (rule.parentRule || rule.parentStyleSheet).deleteRule(i); continue }
      if (rule.type === CSSRule.FONT_FACE_RULE) { for (const d of dropFontDescriptors) rule.style.removeProperty(d); continue }
      if (rule.style) clean(rule.style)
      if (rule.cssRules) walk(rule.cssRules)
    }
  }
  for (const sheet of document.styleSheets) {
    let rules
    try { rules = sheet.cssRules } catch { continue } // cross-origin sheet
    walk(rules)
  }
  for (const el of document.querySelectorAll('[style]')) clean(el.style)
  const s = document.createElement('style')
  s.textContent = 'img, video { image-orientation: none !important }'
  document.head.appendChild(s)
  for (const el of document.querySelectorAll('*')) {
    const d = getComputedStyle(el).display
    if (d === 'flex' || d === 'inline-flex') {
      el.style.setProperty('row-gap', 'normal', 'important')
      el.style.setProperty('column-gap', 'normal', 'important')
    }
  }
}

const $ = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))
const root = document.documentElement
// The React homepage needs Vite. Keep the standalone file preview self-contained.
if (location.protocol === 'file:') $('.wordmark').removeAttribute('href')
const params = new URLSearchParams(location.search)
const initialMode = params.get('mode')
const initialBrand = params.get('brand')
if (['light', 'dark', 'auto'].includes(initialMode)) root.dataset.wmMode = initialMode
if (['orange-blue', 'orange', 'blue'].includes(initialBrand)) root.dataset.wmBrand = initialBrand
const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently: true})
const swatches = [
  ['action', '主操作'], ['action-hover', '悬停'], ['selected', '选中底色'], ['selected-ink', '选中文字'],
  ['focus', '焦点环'], ['success', '成功'], ['warning', '警告'], ['danger', '危险']
]
const probe = document.createElement('span')
probe.hidden = true
document.body.append(probe)

// Resolve light-dark(), relative OKLCH and mixed colors in the host browser.
function readColor(role) {
  probe.style.color = 'var(--wm-' + role + ')'
  ctx.fillStyle = getComputedStyle(probe).color
  ctx.fillRect(0,0,1,1)
  const rgb = Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3)
  const [r,g,b] = rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  return {
    hex: '#' + rgb.map(v => v.toString(16).padStart(2,'0')).join('').toUpperCase(),
    luminance: .2126*r + .7152*g + .0722*b
  }
}
function ratio(fg,bg) {
  const a = readColor(fg).luminance, b = readColor(bg).luminance
  return (Math.max(a,b)+.05) / (Math.min(a,b)+.05)
}
function refresh() {
  for (const key of ['brand','accent']) {
    const input = $('#' + key), color = readColor(key).hex
    input.value = color
    input.nextElementSibling.textContent = color
    input.parentNode.style.setProperty('--sample',color)
  }
  for (const key of ['brand','mode']) {
    for (const btn of all('button[data-'+key+']')) {
      btn.setAttribute('aria-pressed', String(root.getAttribute('data-wm-'+key) === btn.dataset[key]))
    }
  }
  for (const chip of all('#palette button')) {
    chip.querySelector('code').textContent = readColor(chip.dataset.role).hex
  }
  const action = ratio('on-action','action'), selected = ratio('selected-ink','selected')
  $('#actionRatio').textContent = action.toFixed(2) + '∶1'
  $('#selectedRatio').textContent = selected.toFixed(2) + '∶1'
  const ok = Math.min(action,selected) >= 4.5
  $('#grade').textContent = ok ? '✓ 两项达标' : '需要调整'
  $('#grade').classList.toggle('fail', !ok)
}
for (const [role,name] of swatches) {
  const button = document.createElement('button')
  button.dataset.role = role
  button.innerHTML = '<i></i>' + name + '<code></code>'
  button.querySelector('i').style.backgroundColor = 'var(--wm-'+role+')'
  button.onclick = () => copy(readColor(role).hex, '已复制' + name + '色值')
  $('#palette').append(button)
}
for (const btn of all('[data-mode]')) btn.onclick = () => {
  root.dataset.wmMode = btn.dataset.mode
  refresh()
}
for (const btn of all('[data-brand]')) btn.onclick = () => {
  root.style.removeProperty('--wm-brand')
  root.style.removeProperty('--wm-accent')
  root.dataset.wmBrand = btn.dataset.brand
  refresh()
}
for (const field of all('.picker input')) field.oninput = () => {
  root.dataset.wmBrand = 'custom'
  for (const input of all('.picker input')) root.style.setProperty('--wm-'+input.id,input.value)
  refresh()
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refresh)
refresh()

let timer
function notify(text) {
  clearTimeout(timer)
  $('#toast').textContent = text
  timer = setTimeout(() => { $('#toast').textContent = '' }, 2200)
}
async function copy(value, message) {
  try {
    await navigator.clipboard.writeText(value)
    notify(message)
  } catch {
    $('#manual textarea').value = value
    $('#manual').showModal()
    $('#manual textarea').select()
  }
}
$('#manual button').onclick = () => $('#manual').close()
$('#copyTheme').onclick = () => {
  const mode = root.dataset.wmMode
  copy(['/* 给容器添加 data-wm-brand="custom" data-wm-mode="'+mode+'" */','[data-wm-brand="custom"] {',
    '  --wm-brand: '+readColor('brand').hex+';', '  --wm-accent: '+readColor('accent').hex+';',
    '}'].join('\n'), '主题 CSS 已复制')
}

// Disposable example data. Each tag keeps its own edits until the page reloads.
const entries = {
  '写作': [48, '关于写作', '把零散的记录留在这里，等它们慢慢连成一篇文章。'],
  '写作/日记': [32, '沿着海岸线散步', '傍晚沿着海岸线走了一段。太阳落到远处的山后，海面还留着一小片橙色。'],
  '写作/灵感': [16, '今天的配色', '把日落时的橙色和深蓝的海水留在同一张画里。'],
  '阅读': [26, '书页之间', '周末去旧书店，遇见一本把四季写成了十二封信的书。'],
  '旅行': [12, '出发前的清单', '相机、胶卷、一本空白的笔记本，还有一张沿海铁路的地图。']
}
const notes = new Map(Object.entries(entries).map(([key,[count,title,body]]) =>
  [key,{count,items:[{title,body,date:'10 月 18 日'}]}]))
let tag = '写作/日记'
const expanded = () => $('#fold').getAttribute('aria-expanded') === 'true'
function expand(open) {
  $('#children').hidden = !open
  $('#fold').setAttribute('aria-expanded', String(open))
  $('#fold').setAttribute('aria-label', (open ? '收起' : '展开') + '写作')
}
function select(key) {
  if (key === '写作') expand(tag === key ? !expanded() : true)
  tag = key
  render()
}
$('#fold').onclick = () => {
  if (tag.startsWith('写作/')) return notify('当前标签所在分支保持展开')
  expand(!expanded())
}
$('#back').onclick = () => select('写作')
for (const btn of all('[data-tag]')) btn.onclick = () => select(btn.dataset.tag)
for (const [i,box] of all('.legend i').entries()) box.dataset.level = i
function render() {
  for (const btn of all('[data-tag]')) {
    const key = btn.dataset.tag
    if (key === tag) btn.setAttribute('aria-current','true')
    else btn.removeAttribute('aria-current')
    btn.querySelector('small').textContent = notes.get(key).count
  }
  $('#fold').setAttribute('aria-disabled',String(tag.startsWith('写作/')))
  $('#back').hidden = $('.crumb svg').hidden = !tag.includes('/')
  $('#current').textContent = tag.split('/').at(-1)
  const {items,count} = notes.get(tag)
  $('#noteTitle').textContent = items[0]?.title ?? '暂无预览笔记'
  $('#content').textContent = items[0]?.body ?? '可以新建一篇笔记。'
  $('#date').textContent = items[0]?.date ?? ''
  $('#edit').disabled = $('#remove').disabled = !items.length
  let seed = 11 + count
  $('#heatmap').replaceChildren(...Array.from({length:126}, () => {
    seed = seed * 16807 % 2147483647
    const box = document.createElement('i')
    box.dataset.level = Math.floor(5*(seed/2147483647)**1.5)
    return box
  }))
}
render()
let intent
const editor = $('#editor')
function openEditor(next) {
  intent = next
  const item = notes.get(tag).items[0]
  const deleting = intent === 'remove'
  $('#heading').textContent = {add:'新建笔记',edit:'编辑笔记',remove:'删除笔记？'}[intent]
  $('#confirm').hidden = !deleting
  $('fieldset').hidden = $('fieldset').disabled = deleting
  $('#subject').value = intent === 'edit' ? item.title : ''
  $('#body').value = intent === 'edit' ? item.body : ''
  $('#save').textContent = deleting ? '删除' : '保存'
  $('#save').classList.toggle('danger',deleting)
  editor.showModal()
  $(deleting ? '#cancel' : '#subject').focus()
}
for (const key of ['add','edit','remove']) $('#'+key).onclick = () => openEditor(key)
$('#cancel').onclick = () => editor.close()
$('#form').onsubmit = e => {
  e.preventDefault()
  const item = {title:$('#subject').value.trim(),body:$('#body').value,date:'刚刚'}
  if (intent !== 'remove' && !item.title) return $('#subject').focus()
  const list = notes.get(tag)
  if (intent === 'add') list.items.unshift(item)
  if (intent === 'edit') list.items[0] = item
  if (intent === 'remove') list.items.shift()
  const change = {edit:0,add:1,remove:-1}[intent]
  list.count += change
  if (tag.includes('/')) notes.get('写作').count += change
  editor.close()
  render()
  notify(intent === 'remove' ? '示例笔记已删除' : '示例笔记已保存')
}

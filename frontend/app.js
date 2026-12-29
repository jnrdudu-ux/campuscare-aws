const el = id => document.getElementById(id)
const form = el('report')
let editing = '', rows = []
el('mode').textContent = API ? 'AWS · Study spaces' : 'Local preview · Browser storage'

// Local preview is deliberately separate from cloud data.
async function request(method, id = '', data) {
  if (!API) {
    const saved = JSON.parse(localStorage.getItem('preview') || '[]')
    if (method === 'GET') return saved
    if (method === 'POST') saved.unshift({...data, id: crypto.randomUUID(), created: new Date().toISOString()})
    if (method === 'PUT') Object.assign(saved.find(r => r.id === id), data)
    localStorage.setItem('preview', JSON.stringify(saved.filter(r => method !== 'DELETE' || r.id !== id)))
    return
  }
  if (!localStorage.campusKey) localStorage.campusKey = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2,'0')).join('')
  const result = await fetch(API + '/reports' + (id ? '/' + id : ''), {
    method, headers: {Authorization: 'Bearer ' + localStorage.campusKey, 'Content-Type':'application/json'},
    body: JSON.stringify(data)
  })
  if (!result.ok) throw Error('Request failed (' + result.status + '). Refresh and try again.')
  return result.json()
}

// Insert user content as plain text.
function node(tag, text) {
  const item = document.createElement(tag)
  item.textContent = text
  return item
}
function render() {
  const filter = el('filter').value
  const visible = rows.filter(r => filter === 'All' || filter === r.status)
  el('count').textContent = 'My reports · ' + visible.length
  el('list').replaceChildren()
  if (!visible.length) el('list').append(node('article', rows.length ? 'No matching reports.' : 'Your first report will appear here.'))
  for (const r of visible) {
    const card = node('article',''), top = node('div','')
    top.append(node('strong',r.location), node('mark',r.status))
    const edit = node('button','Edit'), remove = node('button','Delete')
    edit.onclick = () => {
      editing = r.id
      el('heading').textContent = 'Edit report'
      for (const key of ['location','issue','status']) form.elements.namedItem(key).value = r[key]
      form.elements.namedItem('location').focus()
    }
    remove.onclick = () => {
      if (confirm('Delete this report permanently?')) refresh('DELETE',r.id)
    }
    card.append(top,node('small',new Date(r.created).toLocaleDateString()),node('p',r.issue),edit,remove)
    el('list').append(card)
  }
}
async function refresh(method, id, data) {
  el('message').textContent = ''
  form.querySelector('button').disabled = true
  try {
    if (method) {
      await request(method,id,data)
      form.reset()
      el('filter').value = 'All'
    }
    rows = await request('GET')
    render()
  } catch (error) { el('message').textContent = error.message }
  finally { form.querySelector('button').disabled = false }
}
form.onreset = () => { editing = ''; el('heading').textContent = 'New report' }
form.onsubmit = event => {
  event.preventDefault()
  const data = Object.fromEntries(new FormData(form))
  if (!data.location.trim() || !data.issue.trim()) {
    el('message').textContent = 'Enter a location and description.'
    return
  }
  refresh(editing ? 'PUT' : 'POST', editing, data)
}
el('filter').onchange = render
refresh()

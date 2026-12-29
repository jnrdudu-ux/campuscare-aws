const el = id => document.getElementById(id)
const form = el('report'), modal = el('modal')
const demo = !API && (location.protocol === 'file:' || location.hostname === 'localhost') && location.hash !== '#blank'
const storage = demo ? 'campuscare-demo-v1' : 'preview'
let rows=[], editing='', page='Dashboard', offset=0
const paths={
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 file:'M5 3h10l4 4v14H5zM14 3v6h5M9 13h6M9 17h4',
 plus:'M12 4v16M4 12h16',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
 flag:'M5 21V4q4-2 7 0t8 0v10q-4 2-8 0t-7 0',
 Lighting:'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4',
 'Wi-Fi':'M2 8q10-9 20 0M5 12q7-6 14 0M8 16q4-4 8 0M12 20h.1',
 Temperature:'M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0M12 9v9M18 5h3M18 9h2',
 Equipment:'M2 4h20v13H2zM12 17v4M8 21h8',
 Maintenance:'M14 3a6 6 0 0 0-5 8L3 17a3 3 0 0 0 4 4l6-6a6 6 0 0 0 8-6l-4 3-5-5z',
 Cleaning:'M10 4l2 7 6 2-6 2-2 7-2-7-6-2 6-2zM19 2v6M16 5h6',
 arrow:'M5 12h14m-6-6 6 6-6 6', more:'M4 12h1m6 0h1m6 0h1'
}
function node(tag,text='',cls=''){
 const n=document.createElement(tag)
 n.textContent=text
 n.className=cls
 return n
}
function icon(key,cls=''){
 const n=node('i','',cls)
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 const path=document.createElementNS(svg.namespaceURI,'path')
 svg.setAttribute('viewBox','0 0 24 24')
 svg.setAttribute('aria-hidden','true')
 path.setAttribute('d',paths[key]||paths.file)
 path.setAttribute('style','fill:none;stroke:currentColor;stroke-width:'+(key==='more'?3:1.8)+';stroke-linecap:round;stroke-linejoin:round')
 svg.append(path);n.append(svg)
 return n
}
document.querySelectorAll('[data-icon]').forEach(n=>n.replaceWith(icon(n.dataset.icon)))
// Example data has a separate storage key and is never sent to AWS.
function samples(){
 return [
 ['Flickering lights','Main Library','Lighting','High'],
 ['Weak Wi-Fi signal','Study Room B12','Wi-Fi','Medium'],
 ['Broken monitor','Computer Lab 2','Equipment','High',true],
 ['Room too cold','Lecture Hall A','Temperature','Medium'],
 ['Desk needs cleaning','Learning Commons','Cleaning','Low',true],
 ['Loose chair leg','Library, desk 23','Maintenance','Medium',true],
 ['Faulty desk lamp','Study Room 3','Lighting','Low',true],
 ['Projector offline','Lecture Hall C','Equipment','High',true]
 ].map(([issue,location,category,priority,resolved],i)=>({id:'sample'+i,issue,location,category,priority,status:resolved?'Resolved':'Open',created:new Date(Date.now()-86400000*i).toISOString()}))
}
if(demo){
 el('welcome').textContent='Welcome back, Sam!'
 el('user').textContent='Sam A.'
 el('avatar').textContent='SA'
}
el('mode').textContent=API?'Connected to AWS':demo?'Local preview · Demo data':'Local preview'
el('hint').textContent=API?'Reports are linked to this browser. Clearing site data removes access.':'Saved only in this browser. No reports are sent to AWS.'
// Local preview is deliberately separate from cloud data.
async function request(method, id = '', data) {
  if (!API) {
    if (demo && !localStorage.getItem(storage)) localStorage.setItem(storage, JSON.stringify(samples()))
    const saved = JSON.parse(localStorage.getItem(storage) || '[]')
    if (method === 'GET') return saved
    if (method === 'POST') saved.unshift({...data, id: crypto.randomUUID(), created: new Date().toISOString()})
    if (method === 'PUT') Object.assign(saved.find(r => r.id === id), data)
    localStorage.setItem(storage, JSON.stringify(saved.filter(r => method !== 'DELETE' || r.id !== id)))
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
function button(text,action,cls=''){
 const b=node('button',text,cls)
 b.onclick=action
 return b
}
function navigate(view,status='All'){
 page=view
 el('filter').value=status
 el('search').value=''
 offset=0
 el('notice').textContent=''
 render()
}
const date=r=>new Date(r.created).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
function render(){
 const home=page==='Dashboard'
 el('page').textContent=page
 el('hero').hidden=!home
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',page===b.dataset.view))
 el('stats').replaceChildren()
 for(const [title,status,symbol,color] of [['Total reports','All','file',''],['Open reports','Open','clock','orange'],['Resolved','Resolved','check','green']]){
   const b=button('',()=>navigate('My reports',status))
   const label=node('span',title)
   label.append(node('strong',rows.filter(r=>status==='All'||r.status===status).length))
   b.append(icon(symbol,'tile '+color),label)
   el('stats').append(b)
 }
 const q=el('search').value.trim().toLowerCase(), status=el('filter').value
 const filtered=rows.filter(r=>(status==='All'||r.status===status)&&[r.issue,r.location,r.priority,r.category].join(' ').toLowerCase().includes(q))
 el('title').textContent=home?'Recent reports':'All reports ('+filtered.length+')'
 el('list').replaceChildren()
 const limit=home?5:10
 if(offset>=filtered.length)offset=0
 if(!filtered.length)el('list').append(node('p',rows.length?'No matching reports.':'Your first report will appear here.','empty'))
 for (const r of filtered.slice(offset,offset+limit)){
   const b=button('',()=>show(r),'line')
   const subject=node('span','','subject')
   subject.append(icon(r.category,'tile '+r.category),node('strong',r.issue))
   const priority=node('span',r.priority,'priority '+r.priority)
   priority.prepend(icon('flag'))
   b.append(subject,node('span',r.location,'location'),priority,node('span',r.status,'status '+r.status),node('span',date(r),'date'),icon('more'))
   el('list').append(b)
 }
 const bottom=el('bottom')
 bottom.replaceChildren()
 if(home && filtered.length>limit){
   const all=button('View all reports',()=>{page='My reports';render()})
   all.append(icon('arrow'));bottom.append(all)
 }else if(!home && filtered.length>limit){
   if(offset)bottom.append(button('Previous',()=>{offset-=limit;render()}))
   bottom.append(node('span',(offset+1)+'–'+Math.min(offset+limit,filtered.length)))
   if(offset+limit<filtered.length)bottom.append(button('Next',()=>{offset+=limit;render()}))
 }
}
function openModal(title,edit=false){
 el('heading').textContent=title
 el('error').textContent=''
 el('detail').replaceChildren()
 form.hidden=!edit
 if(!modal.open)modal.showModal()
}
function edit(r){
 editing=r?.id||''
 form.reset()
 if(r)for(const field of ['location','issue','category','priority','status'])form.elements.namedItem(field).value=r[field]
 openModal(r?'Edit report':'New report',true)
 form.elements.issue.focus()
}
function show(r){
 openModal('Report details')
 const actions=node('div','','buttons')
 actions.append(button('Delete',()=>{
   if(confirm('Permanently delete this report?'))save('DELETE',r.id)
 },'danger'),button('Edit',()=>edit(r)),button('Close',()=>modal.close(),'primary'))
 el('detail').append(node('strong',r.issue),node('p',r.location+' · '+date(r)),node('p',r.category+' · '+r.priority+' priority'),node('span',r.status,'status '+r.status),actions)
}
async function load(){
 try{
   rows=(await request('GET')).map(r=>({category:'Other',priority:'Medium',...r}))
   render()
 }catch(e){el('notice').textContent='Unable to load reports. '+e.message}
}
async function save(method,id,data){
 const controls=modal.querySelectorAll('button')
 controls.forEach(b=>b.disabled=true)
 try{
   await request(method,id,data)
   modal.close()
   navigate(page)
   el('notice').textContent=method==='DELETE'?'Report deleted.':'Report saved.'
   await load()
 }catch(e){el('error').textContent=e.message}
 finally{controls.forEach(b=>b.disabled=false)}
}
form.onsubmit=e=>{
 e.preventDefault()
 const data=Object.fromEntries(new FormData(form))
 data.location=data.location.trim()
 data.issue=data.issue.trim()
 if(!data.location||!data.issue){el('error').textContent='Enter a description and location.';return}
 save(editing?'PUT':'POST',editing,data)
}
el('new').onclick=el('newSide').onclick=()=>edit()
el('cancel').onclick=()=>modal.close()
el('filter').onchange=el('search').oninput=()=>{offset=0;render()}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>navigate(b.dataset.view))
el('help').onclick=()=>{
 openModal('Help & privacy')
 el('detail').append(node('p','Select any report to edit its status or delete it. Use fictional examples only. This student demo does not notify maintenance staff.'),node('p',el('hint').textContent))
 if(!API)el('detail').append(button(demo?'Switch to personal preview':'Show example reports',()=>{location.hash=demo?'blank':'demo';location.reload()},'primary'))
}
load()

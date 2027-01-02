const app = document.getElementById('app')
const methods = {fixed:'Fixed λ',integral:'Integral λ',pid:'PID λ'}
const phases = {idle:'Sẵn sàng',init:'Đang học policy',fixed:'Đang đo Fixed λ',integral:'Đang đo Integral λ',
  pid:'Đang đo PID λ',restore:'Đang đưa về một pod',done:'Đã đo xong',stopped:'Đã dừng',error:'Lượt đo gặp lỗi'}
const format = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2})
const fmt = value => format.format(value)
let pageVersion = 0

function table(result) {
  const {rows,params} = result
  const complete = result.phase === 'done'
  return '<div class="scroll"><table><thead><tr><th>Policy</th><th>Đạt SLO?</th><th>Pod-phút</th></tr></thead><tbody>'+
    Object.entries(methods).map(([key,label])=>{
      const samples = rows[key] || []
      const late = samples.filter(sample=>sample.p>params.slo).length
      const verdict = complete ? (late*100 <= params.budget*samples.length?'Đạt':'Chưa đạt') : 'Chờ hoàn tất'
      const podMinutes = samples.reduce((sum,sample)=>sum+sample.n,0)*4/60
      return '<tr><th scope="row">'+label+'</th><td>'+verdict+'</td><td>'+(complete?fmt(podMinutes):'—')+'</td></tr>'
    }).join('')+'</tbody></table></div>'
}

function download(result) {
  const blob = new Blob([JSON.stringify(result,null,2)+'\n'],{type:'application/json'})
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'kuberl-k6.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

function lab() {
  app.innerHTML = `<div class="reading"><h1>Agent tự chỉnh mức phạt thế nào?</h1>
    <p>Giả sử bạn cho phép 5% khoảng đo vượt ngưỡng. Bấm từng bước để xem một chuỗi tỷ lệ vi phạm minh họa. Đây là đầu vào mẫu để kiểm tra quy tắc cập nhật λ.</p>
    <section><div class="actions"><button class="primary" id="advance">Xem bước tiếp theo</button><button id="reset">Bắt đầu lại</button></div>
      <div id="trace" aria-live="polite"></div></section>
    <section><h2>Khi dùng quy tắc để học số pod</h2><p>Cùng một mô hình giỏ hàng, ba policy học với cùng seed và cùng ngân sách. Bảng này dùng độ trễ ước lượng. Khi cả hai policy cùng đạt, có thể so tài nguyên.</p>
    ${table(model.trial)}
    <details><summary>Đầu vào và nguồn phương pháp</summary><p>p95 ≤ 300 ms, cho phép 5% cửa sổ vi phạm, tối đa 4 pod. Seed 42. Kết quả minh họa với một cấu hình. <a href="${paper}">Algorithm 2 của paper ICML</a> · <a href="${protocol}">Lệnh tạo lại dữ liệu</a></p></details></section>
    <div class="actions"><a class="cta" href="#live">Xem phép đo trên k3d →</a></div></div>`
  let step = 0
  const commentary = [
    'Tỷ lệ nằm đúng mục tiêu. Integral giữ mức phạt bằng 0. PID phản ứng nhẹ vì paper khởi tạo tỷ lệ trước đó bằng 0.',
    'Vi phạm tăng mạnh. PID tăng mức phạt nhanh hơn nhờ sai lệch hiện tại và mức tăng vi phạm.',
    'Vi phạm đã giảm nhưng vẫn cao hơn mục tiêu. Integral tiếp tục tích lũy sai lệch. PID bớt phản ứng vì tỷ lệ đã đi xuống.',
    'Tỷ lệ đã về mục tiêu. Phần vi phạm tích lũy vẫn giữ lại một phần mức phạt.',
    'Tỷ lệ thấp hơn mức cho phép. Phần tích lũy giảm, mức phạt cũng giảm.'
  ]
  function show() {
    const point = model.trace[step]
    document.getElementById('trace').innerHTML =
      '<h2>Bước '+(step+1)+' · '+fmt(point.cost*100)+'% vượt ngưỡng</h2><p>'+commentary[step]+'</p>'+
      '<p>Fixed λ = 1 · Integral λ = '+fmt(point.integral)+' · PID λ = '+fmt(point.pid)+'</p>'
    document.getElementById('advance').disabled = step===model.trace.length-1
  }
  document.getElementById('advance').onclick = ()=>{step++;show()}
  document.getElementById('reset').onclick = ()=>{step=0;show()}
  show()
}

async function live() {
  const version = pageVersion
  app.innerHTML = `<div class="reading"><h1>Thử cùng một mục tiêu trên k3d</h1>
    <p>Runner học ba policy rồi phát lại cùng một kịch bản mở bán bằng k6. Mỗi policy có quyền thêm và bớt pod. Đọc cột đạt SLO trước, sau đó so pod-phút.</p>
    <p id="availability" aria-live="polite"></p>
    <section id="controls" hidden><h2>Chạy một lượt thử</h2>
      <form id="experiment"><div class="duo">
        <label>p95 tối đa (ms)<input type="number" name="slo" max="3000" required></label>
        <label>Cửa sổ được phép vượt (%)<input type="number" name="budget" min="0" max="100" required></label></div>
        <details><summary>Chỉnh mức phạt cố định để đối chứng</summary>
          <label>Fixed λ<input type="number" name="weight" min="0" max="20" step="0.05" required></label>
        </details>
        <div class="actions"><button class="primary" id="start">Chạy đối chứng</button><button type="button" id="stop" hidden>Dừng lượt đo</button></div>
      </form></section>
    <section><h2>Kết quả</h2><p id="status" aria-live="polite">Đang kiểm tra kết nối…</p>
      <div id="result"></div>
      <details><summary>Cách đọc lượt đo</summary><p>Mỗi policy có bảy cửa sổ. Chỉ một lần vượt ngưỡng đã nhiều hơn 5%. Pod-phút tính trong lúc phát tải. Số đo có thể biến động giữa các lượt.</p></details></section>
    <p><a href="#guide">Cài Helm và mở web cục bộ →</a></p></div>`
  const el = id=>document.getElementById(id)
  const form = el('experiment')
  const local = ['localhost','127.0.0.1'].includes(location.hostname)
  let first = true
  let pending = false
  let resultKey = ''
  function show(data, archived, summary) {
    el('status').textContent = summary || phases[data.phase]
    const key = JSON.stringify([data.phase,data.rows])
    if(key===resultKey)return
    resultKey = key
    el('result').innerHTML = data.params && data.phase==='done' ? table(data)+
      '<details><summary>Chi tiết từng lượt đo</summary><ul>'+
      Object.entries(methods).map(([id,label])=>{
        const rows = data.rows[id]
        const late = rows.filter(x=>x.p>data.params.slo).length
        return '<li>'+label+' · '+late+'/'+rows.length+' cửa sổ vượt · '+
          rows.reduce((sum,x)=>sum+x.errors,0)+' lỗi HTTP · '+rows.reduce((sum,x)=>sum+x.dropped,0)+' yêu cầu k6 bỏ lỡ</li>'
      }).join('')+'</ul></details><button id="export">Tải bản ghi JSON</button>' : '<p>Chờ đủ ba lượt để đọc bảng kết quả.</p>'
    if(el('export'))el('export').onclick = ()=>download(data)
    if(archived)el('availability').textContent = 'Bản ghi k6 từ một lần chạy trên k3d. Dùng bản Helm để phát tải mới.'
  }
  async function post(url, body) {
    pending = true
    el('start').disabled = el('stop').disabled = true
    try {
      const response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-KubeRL':'run'},body})
      if(!response.ok)throw new Error('HTTP '+response.status)
      if (pageVersion===version) await poll()
    } catch(error) {
      if(pageVersion===version)el('availability').textContent = 'Không gửi được lệnh. '+error.message
    } finally {
      pending = false
    }
  }
  async function poll() {
    try {
      const response = await fetch('/api/status',{cache:'no-store'})
      if(!response.ok)throw new Error()
      const data = await response.json()
      if(pageVersion!==version)return
      el('controls').hidden = data.mode==='observe'
      if(first){
        form.elements.slo.min = data.delay+1
        for(const [key,value] of Object.entries(data.params||{slo:data.slo,budget:data.budget,weight:data.fixed})){
          if(form.elements[key])form.elements[key].value = value
        }
        first = false
      }
      for(const input of form.querySelectorAll('input'))input.disabled = data.busy
      el('start').disabled = data.busy
      el('stop').disabled = false
      el('stop').hidden = !data.busy
      el('availability').textContent = data.mode==='observe'?'Chế độ quan sát. Cài với mode=adaptive để chạy thử.':'Đã kết nối k3d. Runner chỉ scale dịch vụ FastAPI mẫu.'
      const completed = Object.values(data.rows).reduce((sum,rows)=>sum+rows.length,0)
      show(data,false,data.busy ? phases[data.phase]+' · '+completed+'/'+(data.count*3)+' cửa sổ đo' : undefined)
    } catch {
      if(pageVersion===version)el('status').textContent = 'Đang chờ runner. Kiểm tra cửa sổ port-forward.'
    }
  }
  if(!local){
    try {
      const response = await fetch('cluster-run.json?v=040')
      if(!response.ok)throw new Error()
      const data = await response.json()
      if(pageVersion===version)show(data,true,'Kết quả đã ghi · '+data.params.slo+' ms · cho phép '+data.params.budget+'% vượt ngưỡng')
    } catch {
      if(pageVersion===version)el('status').textContent = 'Cài bản Helm để chạy phép đo k6.'
    }
    return
  }
  form.onsubmit = event=>{
    event.preventDefault()
    if(!pending)post('/api/start',JSON.stringify(Object.fromEntries([...new FormData(form)].map(([key,val])=>[key,Number(val)]))))
  }
  el('stop').onclick = ()=>{if(!pending)post('/api/stop','{}')}
  await poll()
  async function tick() {
    if(pageVersion!==version)return
    if(!pending)await poll()
    setTimeout(tick,1200)
  }
  setTimeout(tick,1200)
}

function openPage() {
  pageVersion++
  const requested = location.hash.slice(1)
  const route = ['lab','live'].includes(requested)||Object.hasOwn(pages,requested)?requested:'home'
  document.querySelectorAll('nav a:not(.brand)').forEach(a=>a.classList.toggle('active',a.hash==='#'+route))
  window.scrollTo(0,0)
  if(route==='lab')lab()
  else if(route==='live')live()
  else app.innerHTML = pages[route]
  const title = app.querySelector('h1').textContent
  document.title = title+' · KubeRL'
  for(const button of app.querySelectorAll('.cmd button')){
    button.onclick = async ()=>{
      try{await navigator.clipboard.writeText(button.previousElementSibling.textContent);button.textContent='Đã chép'}
      catch{button.textContent='Chọn lệnh để chép'}
    }
  }
}

window.addEventListener('hashchange',openPage)
openPage()

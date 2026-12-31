const $=id=>document.getElementById(id),num=id=>Number($(id).value)
const lambdaText=n=>n.toLocaleString('vi-VN',{maximumFractionDigits:3})
const fmt=n=>n.toLocaleString('vi-VN',{maximumFractionDigits:1})
const select=(id,title,opts,init)=>'<label>'+title+'<select id="'+id+'">'+opts.map(([v,t])=>'<option value="'+v+'" '+(v===init?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
const step=(i,t)=>'<h2><i>'+i+'</i>'+t+'</h2>'
const tones=['#7eb6ff','#ffad58','#5edbb0','#bf97ff']
const local=['localhost','127.0.0.1'].includes(location.hostname)
let route,live,session=0,timer,model,off,first,wasBusy,dirty
const config=()=>({profile:$('profile')?.value??'log',slo:num('slo'),budget:num('budget'),weight:num('weight'),pods:live?num('pods'):4,policy:'adaptive'})
const flow=['home','architecture','guide','lab','live','faq','glossary']
const labels=['Trang chủ','Kiến trúc','Hướng dẫn','Mô phỏng','Cluster','FAQ','Thuật ngữ']
function journey(){
 const n=flow.indexOf(route)
 if(n>4)return ''
 if(n<0)return '<footer><a href="#live">← Quay lại Cluster</a></footer>'
 return '<footer class="journey">'+(n?'<a href="#'+flow[n-1]+'">← '+labels[n-1]+'</a>':'<span>01 / 05</span>')+'<a class="cta" href="#'+flow[(n+1)%5]+'">'+(n===4?'Về trang chủ':'Tiếp theo · '+labels[(n+1)%5])+' →</a></footer>'
}
function openPage(){
 clearTimeout(timer);session++;model=null;first=true;wasBusy=false;dirty=false
 route=location.hash.slice(1)||'home'
 if(!flow.includes(route)&&route!=='record')route='home'
 document.title=(labels[flow.indexOf(route)]||'Log k3d')+' · KubeRL'
 live=route==='live'
 document.querySelectorAll('nav a:not(.brand)').forEach(a=>a.classList.toggle('active',a.hash==='#'+route))
 window.scrollTo(0,0)
 if(['home','guide','architecture','faq','glossary'].includes(route)){
  $('app').innerHTML=({home,guide,architecture,faq,glossary})[route]+journey()
  document.querySelectorAll('.cmd button').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.previousSibling.textContent);b.textContent='Đã chép'}catch{b.textContent='Chọn lệnh để chép'}})
  return
 }
 const preview=live&&!local
 const archive=route==='record'
 off=new Set()
 const controls=preview?'<section><h2>Kịch bản đã chạy</h2><p>FastAPI · 50 ms mỗi yêu cầu<br>Tăng dần · 7 cửa sổ<br>Fixed λ = 1 và Adaptive λ · tối đa 4 pod</p><p>p95 ≤ 300 ms. Với 7 cửa sổ, chỉ cần vượt một lần là quá mức 5%.</p></section><section><h2>Tự chạy trên máy</h2><p>Cài bản Helm để mở khóa tùy chọn và nút sinh tải.</p><p><a href="#guide">Xem hướng dẫn cài đặt →</a></p></section>':archive?'<section><h2>Log k3d · 0.2.0</h2><p>Hai lượt chạy tuần tự trên HTTP mẫu, trước phiên bản FastAPI và k6. Thay ngưỡng để đọc lại số đo.</p><a href="https://github.com/funxyz2/kuberl/blob/main/results/0.2.0-sequential.txt">Log gốc ↗</a></section>':
 '<section>'+step(1,live?'Chọn kịch bản':'Chọn dịch vụ')+
 (live?select('profile','Tải k6',[['short','Nhanh · 4 cửa sổ'],['rise','Tăng dần · 7 cửa sổ'],['burst','Đột biến · 6 cửa sổ']])+'<p id="service">FastAPI mẫu · mỗi cửa sổ phát tải 4 giây.</p>':
 select('ms','Dịch vụ mô phỏng',[[60,'Giỏ hàng · 60 ms'],[40,'Tìm kiếm · 40 ms'],[70,'Thanh toán · 70 ms']])+
 select('profile','Lưu lượng',[['rise','Tăng dần'],['burst','Tăng đột biến'],['double','Hai lần cao điểm']])+
 '<details><summary>Nâng cao · cách học</summary>'+
 select('transfer','Khởi tạo cả hai Q-table',[[0,'Học từ đầu'],[1,'Học tiếp từ API mẫu']])+
 select('epochs','Lượt học',[60,200,500].map(n=>[n,n]),500)+'</details>'+
 '<p>Đây là mô phỏng với MDP đặt trước. Mục tiêu sau này là để KubeRL tự chọn tham số MDP từ workload thật.</p>')+'</section>'
 $('app').innerHTML=`<div class="row hero"><div><h1>${live?(preview?'Kết quả thử tải trên k3d':'Thử tải trên Kubernetes'):archive?'Xem lại số đo k3d':'Tự chỉnh λ có giúp giữ p95?'}</h1><p>${live?'k6 phát cùng một chuỗi tải hai lần. Fixed giữ nguyên mức phạt. Adaptive tự chỉnh mức phạt khi học. Cả hai đều được thay đổi số pod.':archive?'Dữ liệu đã lưu, không phát tải mới.':'Cùng dịch vụ, cùng lưu lượng, hai cách phạt khi p95 vượt ngưỡng. Xem kết quả trước, rồi đổi Fixed λ từ 1 sang 5.'}</p></div>
 <div><a href="#guide">Hướng dẫn</a> &nbsp; <button id="reset">↻ Đặt lại</button></div></div>
 ${archive?'':live?
 '<section class="brief"><b>05 / 05 · Kiểm chứng bằng số đo thật</b><p>'+(preview?'Cả hai chọn cùng số pod, nên hai đường pod trùng nhau. Fixed vượt 1/7 lần, Adaptive 2/7. Cả hai chưa đạt. Một lần đo không tách được ảnh hưởng của dao động mạng và xử lý. Muốn phát tải mới, cài Helm theo hướng dẫn.':'Chọn Tăng dần rồi bấm Sinh tải &amp; so sánh. Runner học lại hai policy trên mô hình FastAPI. k6 chỉ đo kết quả, không cập nhật λ khi chạy.')+'</p></section>':
 '<section class="brief"><b>04 / 05 · Thử trước khi mở bán</b><p>Giữ Giỏ hàng, Tăng dần và 300 ms. Có thể vượt ngưỡng tối đa 3 trong 60 cửa sổ. Đọc bảng trước, rồi chạm biểu đồ để xem lúc nào policy thêm pod.</p></section>'}
 <div class="layout"><aside>${controls}<div ${preview?'hidden':''}><section>${archive?'<h2>Ngưỡng đánh giá</h2>':step(2,'Đặt mục tiêu')}
 <label>p95 tối đa <output id="v"></output><input id="slo" type="range" min="100" max="800" step="1" value="300"></label>
 ${select('budget','Tỷ lệ cho phép vượt ngưỡng',[0,5,10,20].map(x=>[x,x+'%']),5)}
 ${live?select('pods','Giới hạn pod',[[4,4]]):''}
 <div id="fixedBox" ${archive?'hidden':''}>${select('weight','Đối chứng · Fixed λ',[[.5,'0,5'],[1,'1'],[5,'5']],1)}</div>
 <p id="hint"></p></section>
 ${live?'<section><button class="primary" id="start" disabled>Sinh tải &amp; so sánh</button><p id="message"></p></section>':''}
 </div></aside>
 <article><section><div class="row">${step(3,'Đánh giá kết quả')}<span class="tag" id="badge">${live?'Đang kết nối…':archive?'Log k3d':'Mô phỏng'}</span></div>
 <progress id="progress" hidden></progress><div id="status" aria-live="polite"></div>
 <div id="cards"></div><p id="learning"></p><div class="row"><h3>Hai policy trên cùng kịch bản</h3><button id="export" disabled>Tải CSV ↓</button></div>
 <div class="scroll"><table id="table"></table></div><p id="explain"></p><details><summary>Cách tính</summary><p id="limits"></p></details><div class="row"><h3>Hiệu năng theo thời gian</h3><select aria-label="Lọc RPS" id="filter"><option value="0">Tất cả mức tải</option></select></div>
 <div class="legend" id="legend"></div><div id="plots"></div><p id="tip"></p></section>
 </article></div>
 ${journey()}`
 if(preview){
  $('reset').hidden=true
  $('badge').textContent='k3d · λ từ 1 → '+lambdaText(example.weight)
  model={rows:example.rows,names:['Fixed λ = 1','Adaptive λ'],chosen:1,c:{...example.params,ms:example.delay,finalLambda:example.weight},phase:'done'}
  $('filter').onchange=draw
  $('export').onclick=download
  update()
  return
 }
 $('reset').onclick=openPage
 $('filter').onchange=draw
 $('export').onclick=download
 function changed(){
  $('v').textContent=num('slo')+' ms'
  if(live){
   dirty=true
   if(model)$('hint').textContent='Bảng vẫn hiển thị lần trước. Bấm Sinh tải để áp dụng thay đổi.'
  }else simulate(archive)
 }
 document.querySelectorAll('aside select,aside input').forEach(e=>e.oninput=changed)
 changed()
 if(live){
  $('start').onclick=trigger
  $('plots').innerHTML='<div class="empty">Chưa có số đo trực tiếp</div>'
  if(local)poll(session)
  else disconnected()
 }
}
function simulate(archive){
 const c=config()
 if(archive){
  model={rows:recorded,names:['Baseline','KubeRL'],c,chosen:1}
 }else{
  Object.assign(c,{ms:num('ms'),epochs:num('epochs'),transfer:!!num('transfer')})
  const rates=({rise:[6,16,26,38,26,6],burst:[6,6,48,6,6,6],double:[6,38,16,6,38,6]})[c.profile].flatMap(x=>Array(10).fill(x))
  const result=Lab.run({...c,budget:c.budget/100},rates)
  c.finalLambda=result.history.at(-1)
  model={rows:result.rows.slice(1,3),c,chosen:1,names:['Fixed λ = '+fmt(c.weight),'Adaptive λ']}
  $('hint').textContent='Adaptive λ trong lúc học · đầu 1 → giữa '+fmt(result.history[c.epochs/2-1])+' → cuối '+lambdaText(c.finalLambda)+'. Khi đo, cả hai policy đã học xong.'
 }
 update()
}
function update(){
 const {rows,names}=model
 $('learning').textContent=model.c.finalLambda==null?'':'Trong lúc học · Fixed giữ λ = '+lambdaText(model.c.weight)+' · Adaptive bắt đầu ở 1 và kết thúc ở '+lambdaText(model.c.finalLambda)+'.'
 const old=num('filter')
 $('filter').innerHTML='<option value="0">Tất cả mức tải</option>'+[...new Set(rows[0].map(x=>x.rate))].sort((a,b)=>a-b).map(r=>'<option value="'+r+'">'+r+' RPS</option>').join('')
 if(rows[0].some(x=>x.rate===old))$('filter').value=old
 $('legend').innerHTML=names.map((n,i)=>'<label><input style="accent-color:'+color(i)+'" type="checkbox" '+(off.has(i)?'':'checked')+'>'+n+'</label>').join('')
 $('legend').querySelectorAll('input').forEach((el,i)=>el.onchange=()=>{
   if(!el.checked&&off.size===rows.length-1){el.checked=true;return}
   el.checked?off.delete(i):off.add(i);draw()
 })
 draw()
}
function color(i){return model.chosen===1&&i===1?tones[2]:tones[i]}
function draw(){
 if(!model)return
 const {rows,names,c,chosen}=model
 const ix=rows[0].map((_,i)=>i).filter(i=>!num('filter')||rows[0][i].rate===num('filter'))
 const series=rows.map(r=>ix.map(i=>r[i]).filter(Boolean))
 const stats=rows.map(r=>r.length?{...Lab.stats(r,c.slo),errors:r.reduce((s,x)=>s+(x.errors||0),0),drop:r.reduce((s,x)=>s+(x.dropped||0),0)}:null)
 const active=stats[chosen]?chosen:0,a=stats[active],n=rows[active].length
 if(!a)return
 const ok=a.ratio<=c.budget/100,partial=live&&model.phase!=='done'
 const measured=live||route==='record'
 $('status').className=ok?'':'warn'
 $('status').textContent=names[active]+' · '+(partial?'Tạm tính':ok?'Đạt mục tiêu p95':'Chưa đạt mục tiêu p95')+' · '+a.late+'/'+n+' cửa sổ vượt '+c.slo+' ms, cho phép '+Math.floor(n*c.budget/100)+'.'+(num('filter')?' Bộ lọc chỉ áp dụng cho biểu đồ và CSV.':'')
 const card=[['Vượt ngưỡng p95',fmt(a.ratio*100)+'%',ok?tones[2]:tones[1]],['p95 cao nhất',fmt(a.peak)+' ms',tones[0]],measured?['Yêu cầu lỗi',a.errors,a.errors?tones[1]:tones[2]]:['Pod-phút',fmt(a.cost),tones[3]]]
 $('cards').innerHTML=card.map(([k,v,t])=>'<div style="--tone:'+t+'">'+k+'<b>'+v+'</b></div>').join('')
 $('table').innerHTML='<thead><tr><th>Policy</th><th>Vượt ngưỡng p95</th><th>'+'Pod-phút</th>'+(measured?'<th>Lỗi</th>':'')+(live?'<th>k6 bỏ lỡ</th>':'')+'<th>Mục tiêu p95</th></tr></thead><tbody>'+stats.map((s,i)=>'<tr><td style="color:'+color(i)+'">'+names[i]+'</td>'+(s?'<td>'+s.late+'/'+rows[i].length+'</td><td>'+fmt(s.cost)+'</td>'+(measured?'<td>'+s.errors+'</td>':'')+(live?'<td>'+s.drop+'</td>':'')+'<td>'+(partial?'Đang đo hoặc dừng sớm':s.ratio<=c.budget/100?'Đạt':'Vượt ngưỡng')+'</td>':'<td colspan="5">Chờ dữ liệu</td>')+'</tr>').join('')+'</tbody>'
 $('explain').textContent=live?'Chỉ so khi cả hai lượt hoàn tất. Pod-phút chỉ tính thời gian phát tải. Kiểm tra lỗi và yêu cầu k6 bỏ lỡ riêng.':measured?'Sai số tuyệt đối trung bình của mô hình so với p95 KubeRL đã đo là '+fmt(rows[1].reduce((s,x)=>s+Math.abs(x.p-Lab.latency(x.rate,50,x.n)),0)/n)+' ms.':'Cả hai học '+c.epochs+' lượt. '+(stats.every(s=>s.ratio<=c.budget/100)?'Cả hai đạt mục tiêu. So tiếp số pod-phút.':stats.every(s=>s.ratio>c.budget/100)?'Cả hai đều vượt mức cho phép.':'Chỉ '+names[stats[0].ratio<=c.budget/100?0:1]+' đạt mục tiêu.')+' Thử đổi Fixed λ và quan sát hàng Adaptive.'
 $('limits').textContent=live?'k6 đo p95 thời gian HTTP trên mỗi cửa sổ phát tải 4 giây, kể cả yêu cầu lỗi. Runner chờ pod Ready giữa các lần đo. Thời gian chờ không nằm trong biểu đồ.':measured?'Log cũ chỉ tính p95 trên yêu cầu thành công. Sai số dùng đúng số pod yêu cầu đã ghi, không dự báo hành động chưa thử.':'Mỗi cửa sổ dài 4 giây. Mô hình hàng đợi giới hạn p95 ở 3.000 ms, chưa tính lỗi và thời gian khởi động. Q-table nguồn học 500 lượt với API 50 ms. Hai Policy dùng cùng khởi tạo. Một seed chưa chứng minh khả năng thích nghi.'
 $('export').disabled=false
 plot(series,ix,c.slo)
}
function plot(series,ix,slo){
 const W=Math.max(300,$('plots').clientWidth),w=W-57,dx=w/ix.length,X=i=>49+dx*(i+.5)
 const shown=series.map((_,i)=>i).filter(i=>!off.has(i)).sort((a,b)=>(a===model.chosen)-(b===model.chosen))
 const line=(x,y,x2,y2,stroke,attr='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" '+attr+'/>'
 const label=(x,y,t)=>'<text x="'+x+'" y="'+y+'">'+t+'</text>'
 let svg='<svg viewBox="0 0 '+W+' 338" role="img" aria-label="RPS, p95 và pod theo cửa sổ đo">'
 for(const [k,title,t,h,min] of [['rate','Lưu lượng mục tiêu · RPS',24,44,1],['p','Độ trễ p95 · ms',104,103,slo],['n','Pod',245,61,2]]){
  const max=Math.ceil(Math.max(min, ...(k==='rate'?series:shown.map(i=>series[i])).flatMap(r=>r.map(v=>v[k]))))
  const Y=v=>t+h-h*v/max
  svg+=label(0,t-10,title)
  for(const tick of [0,max/2,max])svg+=line(48,Y(tick),W-6,Y(tick),'#343b48')+label(0,Y(tick)+4,fmt(tick))
  if(k==='rate'){
    series[0].forEach((v,i)=>svg+='<rect x="'+(X(i)-dx*.41)+'" width="'+dx*.82+'" y="'+Y(v.rate)+'" height="'+(Y(0)-Y(v.rate))+'" rx="2" fill="#4578ae"/>')
    continue
  }
  for(const i of shown){
    if(!series[i].length)continue
    const path=series[i].map((v,j)=>(j?'H':'M')+(X(j)-dx/2)+(j?'V':' ')+Y(v[k])+'H'+(X(j)+dx/2)).join('')
    svg+='<path d="'+path+'" stroke="'+color(i)+'" stroke-width="2.5" stroke-linejoin="round" fill="none"/>'
  }
  if(k==='p')svg+=line(48,Y(slo),W-6,Y(slo),'#ff727b','stroke-dasharray="5 4"')
 }
 ix.forEach((n,i)=>{if(i%Math.ceil(ix.length/(W/48))===0)svg+=label(X(i)-4,329,n+1)})
 $('plots').innerHTML=svg+line(0,18,0,307,'#ddd','id="cursor" visibility="hidden"')+'</svg>'
 $('tip').textContent='Trục ngang: cửa sổ đo · Nét đỏ: ngưỡng p95 · Chạm biểu đồ để xem chi tiết.'
 $('plots').onpointermove=$('plots').onpointerdown=e=>{
    const j=Math.max(0,Math.min(ix.length-1,Math.floor((e.clientX-$('plots').getBoundingClientRect().left-49)/dx)))
    $('cursor').setAttribute('transform','translate('+X(j)+' 0)');$('cursor').setAttribute('visibility','visible')
    $('tip').textContent='#'+(ix[j]+1)+' · '+series[0][j].rate+' RPS · '+shown.filter(i=>series[i][j]).map(i=>model.names[i]+' '+fmt(series[i][j].p)+' ms / '+series[i][j].n+' pod').join(' · ')
 }
}
function download(){
 const {rows,c,names}=model
 const lines=['policy,window,rps,pods,p95_ms,errors,dropped,requests,slo_ms,budget_percent,source,settings']
 rows.forEach((r,i)=>r.forEach((x,j)=>{
  if(!num('filter')||x.rate===num('filter'))lines.push(['"'+names[i]+'"',j+1,x.rate,x.n,x.p,x.errors??'',x.dropped??'',x.requests??'',c.slo,c.budget,live&&!local?"recorded-k3d":route,'"'+JSON.stringify(c).replaceAll('"','""')+'"'].join(','))
 }))
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\n')],{type:'text/csv'}));a.download='kuberl-'+route+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)
}
function disconnected(){
 $('badge').textContent='Chưa kết nối'
 $('status').innerHTML='Mở giao diện trong bản Helm để chạy k6. <a href="#guide">Hướng dẫn cài đặt →</a>'
 $('start').disabled=true
 $('message').innerHTML='<a href="#lab">Thử bằng mô phỏng →</a>'
}
async function trigger(){
 const id=session
 $('start').disabled=true
 clearTimeout(timer)
 try{
 const res=await fetch(wasBusy?'/api/stop':'/api/start',{method:'POST',headers:{'Content-Type':'application/json','X-KubeRL':'run'},body:JSON.stringify(config())})
 if(!res.ok)throw Error('HTTP '+res.status)
 if(session!==id)return
 if(!wasBusy){model=null;dirty=false;$('learning').textContent='';$('cards').innerHTML=$('table').innerHTML=$('legend').innerHTML=$('tip').innerHTML=$('explain').innerHTML=$('limits').innerHTML='';$('plots').textContent='Chờ kết quả k6…';$('export').disabled=true;$('filter').value='0'}
 $('message').textContent=wasBusy?'Đang dừng sau cửa sổ hiện tại…':'Đang khởi tạo…'
 }catch(e){if(id===session){$('message').textContent='Không gửi được lệnh. '+e.message;$('start').disabled=false}}
 if(id===session)poll(id)
}
async function poll(id){
 try{
 const res=await fetch('/api/status',{cache:'no-store'})
 if(!res.ok)throw Error()
 const s=await res.json()
 if(session!==id)return
 if(first||(!wasBusy&&s.busy)){
  $('pods').innerHTML=Array.from({length:s.max},(_,i)=>'<option>'+(i+1)+'</option>').join('')
  const defaults=s.params||{slo:Math.min(800,Math.max(100,s.slo)),budget:s.budget,pods:s.max,weight:s.fixed,profile:'rise'}
  for(const [k,v] of Object.entries(defaults)){
    if(!$(k))continue
    if($(k).tagName==='SELECT'&&![...$(k).options].some(o=>o.value===String(v)))$(k).add(new Option(v+(k==='budget'?'%':''),v))
    $(k).value=v
  }
  $('v').textContent=num('slo')+' ms'
  $('service').textContent='FastAPI · '+s.delay+' ms / yêu cầu · k6 phát tải 4 giây mỗi cửa sổ.'
  first=false;dirty=false
 }
 const phase={idle:'Sẵn sàng',init:'Học Policy',baseline:'Đo Fixed λ',policy:'Đo Adaptive λ',restore:'Đưa về 1 pod',done:'Hoàn tất',stopped:'Đã dừng',error:'Lỗi · kiểm tra runner'}[s.phase]
 $('badge').textContent=phase
 $('start').textContent=s.busy?'Dừng thử nghiệm':'Sinh tải & so sánh'
 $('start').disabled=s.mode==='observe'
 $('reset').disabled=s.busy
 document.querySelectorAll('aside input,aside select').forEach(e=>e.disabled=s.busy)
 if(s.mode==='observe')$('message').innerHTML='Chỉ quan sát. <a href="#guide">Cài mode=adaptive để thử tải.</a>'
 else $('message').textContent=s.busy?phase+(s.rate?' · '+s.rate+' RPS · '+s.ready+' pod Ready':''):s.phase==='error'?'Kiểm tra pod, quyền scale và số replica ban đầu.':s.phase==='done'?'Đã hoàn tất hai lượt.':s.phase==='stopped'?'Đã dừng.':'Chỉ thay đổi pod FastAPI mẫu.'
 const completed=s.rows[0].length+s.rows[1].length
 $('progress').hidden=!s.busy
 $('progress').max=2*(s.count||1);$('progress').value=completed
 if(!completed&&model){
   model=null
   for(const k of ['cards','learning','table','legend','tip','explain','limits','plots'])$(k).replaceChildren()
   $('export').disabled=true
 }
 if(!completed)$('status').textContent=s.busy?'Đang đo trên cluster…':'Chọn kịch bản để bắt đầu.'
 if(!dirty&&s.weight!=null)$('hint').textContent='Adaptive λ khi học · 1 → '+lambdaText(s.weight)
 if(completed&&(!model||model.phase!==s.phase||model.completed!==completed)){
   model={rows:s.rows,names:['Fixed λ = '+lambdaText(s.params.weight),'Adaptive λ'],c:{...s.params,ms:s.delay,finalLambda:s.weight},chosen:1,phase:s.phase,completed}
   update()
 }
 wasBusy=s.busy
 }catch{if(session===id)disconnected()}
 if(id===session)timer=setTimeout(()=>poll(id),1200)
}
window.onhashchange=openPage
window.onresize=()=>{if(model)draw()}
openPage()


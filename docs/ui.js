const $=id=>document.getElementById(id), num=id=>+$(id).value
const fmt=x=>x.toLocaleString('vi-VN',{maximumFractionDigits:1})
const colors=['#788ba4','#cb6817','#008775','#7653c9']
const profiles=[[6,16,26,38,26,6],[6,6,48,6,6,6],[6,38,16,6,38,6]]
let real=false,rows,names,c,selected,hidden=new Set(),csv
function refresh(){
 c={ms:num('ms'),epochs:num('epochs'),budget:parseFloat($('budget').value)/100,slo:num('slo'),transfer:!!num('transfer'),weight:num('fixed')}
 $('v').textContent=c.slo+' ms'
 $('a').hidden=$('advanced').hidden=$('d').hidden=real
 $('note').hidden=!real
 $('sim').classList.toggle('active',!real)
 $('real').classList.toggle('active',real)
 $('title').textContent=real?'Khi chạy trên cụm thật':'Có nên bật tự động co giãn?'
 $('head').textContent=real?'Đối chiếu hai lượt đo':'Đánh giá trước khi bật'
 $('intro').textContent=real?'Xem lại hai lượt thử trên k3d. Đây là dữ liệu đã lưu của phiên bản 0.2.0.':'Chọn dịch vụ và mục tiêu để so sánh các chính sách trên cùng một chuỗi tải.'
 $('badge').textContent=real?'LOG K3D':'MÔ PHỎNG'
 $('ctitle').innerHTML=real?'Ngưỡng đánh giá':'<i>C</i> Đặt mục tiêu'
 if(real){
   rows=recorded;names=['Giữ 1 pod','KubeRL'];selected=1
 }else{
   const rates=num('traffic')===3?recorded[0].map(x=>x.rate):profiles[num('traffic')].flatMap(x=>Array(10).fill(x))
   const result=Lab.run(c,rates)
   rows=result.rows;selected=2
   names=['Giữ 1 pod','Cố định λ = '+fmt(c.weight),'Tự chỉnh · '+(c.transfer?'học tiếp':'từ đầu'),'Tự chỉnh · '+(c.transfer?'từ đầu':'học tiếp')]
   $('source').textContent=(c.transfer?'Khởi tạo từ bảng Q đã học 500 lượt trên API 50 ms.':'Bắt đầu với bảng Q trống.')+' Mỗi lượt gồm 60 quyết định mô phỏng.'
   $('lambda').textContent='λ tự chỉnh từ 1 đến '+result.history.at(-1).toFixed(2)+' sau '+c.epochs+' lượt. Khi tỷ lệ đợt chậm vượt mục tiêu, mức phạt tăng.'
 }
 const old=num('filter')
 $('filter').innerHTML='<option value="0">Tất cả mức tải</option>'+[...new Set(rows[0].map(x=>x.rate))].sort((a,b)=>a-b).map(r=>'<option value="'+r+'">'+r+' yêu cầu/s</option>').join('')
 if(rows[0].some(x=>x.rate===old))$('filter').value=old
 $('legend').innerHTML=names.map((n,i)=>'<label><input style="accent-color:'+color(i)+'" type="checkbox" '+(hidden.has(i)?'':'checked')+'>'+n+'</label>').join('')
 $('legend').querySelectorAll('input').forEach((el,i)=>el.onchange=()=>{
   if(!el.checked&&hidden.size===rows.length-1){el.checked=true;return}
   el.checked?hidden.delete(i):hidden.add(i);draw()
 })
 draw()
}
function color(i){return real&&i===1?colors[2]:colors[i]}
function draw(){
 const indexes=rows[0].map((_,i)=>i).filter(i=>!num('filter')||rows[0][i].rate===num('filter'))
 const series=rows.map(r=>indexes.map(i=>r[i]))
 const sum=series.map(r=>({...Lab.stats(r,c.slo),errors:r.reduce((s,x)=>s+(x.errors||0),0)}))
 const a=sum[selected],count=indexes.length, ok=a.ratio<=c.budget
 const goal=ok?'Đạt mục tiêu theo tỷ lệ đợt':'Vượt ngân sách độ trễ'
 $('verdict').className=ok?'':'warn'
 $('verdict').textContent=names[selected]+' · '+goal+'. '+a.late+'/'+count+' đợt chậm, cho phép '+Math.floor(count*c.budget+1e-9)+'.'+(num('filter')?' Chỉ tính mức tải đang lọc.':'')
 $('cost').textContent=real?'Yêu cầu lỗi':'Pod-phút'
 $('cards').innerHTML=[['Tỷ lệ đợt chậm',fmt(a.ratio*100)+'%'],['p95 cao nhất',fmt(a.peak)+' ms'],[real?'Yêu cầu lỗi':'Pod-phút',real?a.errors:fmt(a.cost)]].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')
 $('rows').innerHTML=sum.map((x,i)=>'<tr style="'+(i===selected?'background:#edf9f5;font-weight:600':'')+'"><td><span style="color:'+color(i)+'">●</span> '+names[i]+'</td><td>'+x.late+'/'+count+'</td><td>'+(real?x.errors:fmt(x.cost))+'</td><td>'+(x.ratio<=c.budget?'Đạt':'Chưa đạt')+'</td></tr>').join('')
 const other=sum[3]
 const mae=real?series[1].reduce((s,x)=>s+Math.abs(x.p-Lab.latency(x.rate,50,x.n)),0)/count:0
 $('explain').textContent=real?'Với cùng tải và số pod yêu cầu trong log KubeRL, sai số tuyệt đối trung bình của mô hình web là '+fmt(mae)+' ms. Đây là kiểm tra mô hình trên hành động đã xảy ra.':'Cùng '+c.epochs+' lượt học đích, học tiếp có '+(c.transfer?a:other).late+' đợt chậm, học từ đầu có '+(c.transfer?other:a).late+'. So sánh pod-phút khi cả hai đạt mục tiêu. Một seed chưa đủ để kết luận cách nào học nhanh hơn.'
 $('limits').textContent=real?'p95 chỉ tính phản hồi thành công. Số lỗi được báo riêng. Mô hình web dùng số pod yêu cầu, chưa tính thời gian chờ pod sẵn sàng. Chính sách đã chạy trên k3d khác chính sách web.':'Mỗi đợt dài 4 giây. p95 ước lượng = thời gian xử lý / max(0,01; 1 − mức sử dụng), giới hạn 3.000 ms. Mô hình chưa tính lỗi, thời gian khởi động hay độ bất định. Agent chọn tăng, giữ hoặc giảm một pod cho đợt sau. Hai nhánh λ dùng cùng khởi tạo. Bảng nguồn học với SLO đang chọn, trạng thái chuẩn hóa theo tải × thời gian xử lý. Seed 42. Phát lại tải k3d chỉ dùng chuỗi RPS. Kết quả chưa đủ để tự động bật trên dịch vụ thật.'
 csv=['policy,window,rps,pods,p95_ms,errors,slo_ms,budget,mode,service_ms,epochs,fixed_lambda',...series.flatMap((r,i)=>r.map((x,j)=>['"'+names[i]+'"',indexes[j]+1,x.rate,x.n,x.p.toFixed(2),x.errors??'',c.slo,c.budget,real?'recorded':'simulation',real?50:c.ms,real?'':c.epochs,real?'':c.weight].join(',')))].join('\n')
 plot(series,indexes)
}
function plot(series,indexes){
 const W=Math.max(350,$('plots').clientWidth),left=48,w=W-left-12
 const X=i=>left+w*(i+.5)/indexes.length
 let out='<svg viewBox="0 0 '+W+' 330" role="img" aria-label="Tải, độ trễ và số pod theo đợt">'
 const line=(x,y,x2,y2,stroke,attr='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" '+attr+'/>'
 const label=(x,y,t)=>'<text x="'+x+'" y="'+y+'">'+t+'</text>'
 const shown=series.map((_,i)=>i).filter(i=>!hidden.has(i)).sort((a,b)=>(a===selected)-(b===selected))
 for(const [field,name,top,height,max] of [['rate','Yêu cầu / giây',21,47,Math.max(...series[0].map(x=>x.rate))],['p','Độ trễ p95 · ms',99,110,Math.ceil(Math.max(c.slo,...shown.flatMap(i=>series[i].map(x=>x.p)))/100)*100],['n','Số pod',244,59,4]]){
   const Y=v=>top+height-height*v/max
   out+=label(0,top-8,name)
   for(const t of [0,max])out+=line(left,Y(t),W-6,Y(t),'#dce6ef')+label(0,Y(t)+4,t)
   if(field==='rate'){
     series[0].forEach((x,i)=>{const bw=w/indexes.length*.82;out+='<rect x="'+(X(i)-bw/2)+'" width="'+bw+'" y="'+Y(x.rate)+'" height="'+(Y(0)-Y(x.rate))+'" fill="#8eb6e3" rx="2"/>'})
     continue
   }
   if(field==='p')out+=line(left,Y(c.slo),W-6,Y(c.slo),'#d14b4b','stroke-dasharray="5 4"')
   for(const i of shown){
     const path=series[i].map((x,j)=>(j?'H':'M')+(X(j)-w/indexes.length/2)+(j?'V':' ')+Y(x[field])+'H'+(X(j)+w/indexes.length/2)).join('')
     out+='<path d="'+path+'" stroke="'+color(i)+'" stroke-width="'+(i===selected?2.8:2)+'" fill="none"/>'
   }
 }
 indexes.forEach((n,i)=>{if(i%Math.ceil(indexes.length/(W/52))===0)out+=label(X(i)-4,324,n+1)})
 $('plots').innerHTML=out+line(0,20,0,304,'#334c65','id="cursor" visibility="hidden"')+'</svg>'
 $('hover').textContent='Trục ngang là số thứ tự đợt. Nét đỏ là ngưỡng p95. Chạm biểu đồ để xem chi tiết.'
 $('plots').onpointermove=$('plots').onpointerdown=e=>{
    const j=Math.max(0,Math.min(indexes.length-1,Math.floor((e.clientX-$('plots').getBoundingClientRect().left-left)/w*indexes.length)))
    $('cursor').setAttribute('transform','translate('+X(j)+' 0)');$('cursor').setAttribute('visibility','visible')
    $('hover').textContent='Đợt '+(indexes[j]+1)+' · '+series[0][j].rate+' yêu cầu/s · '+shown.map(i=>names[i]+': '+fmt(series[i][j].p)+' ms, '+series[i][j].n+' pod').join(' · ')
 }
}
for(const id of ['ms','traffic','transfer','epochs','budget','fixed','slo'])$(id).oninput=refresh
$('filter').onchange=draw
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv'}));a.download=real?'kuberl-k3d.csv':'kuberl-simulation.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
function switchView(value){real=value;hidden=new Set(real?[]:[3]);$('filter').value='0';refresh()}
$('real').onclick=()=>switchView(true)
$('sim').onclick=()=>switchView(false)
$('reset').onclick=()=>{for(const el of document.querySelectorAll('aside select'))el.selectedIndex=[...el.options].findIndex(o=>o.defaultSelected)>=0?[...el.options].findIndex(o=>o.defaultSelected):0;$('slo').value=300;switchView(real)}
window.onresize=draw
switchView(false)

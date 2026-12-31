const install='helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.3.1 -n kuberl --create-namespace --set mode=adaptive --wait'
const forward='kubectl -n kuberl port-forward deploy/demo-runner 8080:8080'
const cmd=code=>'<div class="cmd"><code>'+code+'</code><button>Sao chép</button></div>'
const home=`<div class="landing">
<div class="pitch"><div><small>KUBERL &nbsp; / &nbsp; DEMO TRÊN KUBERNETES</small>
<h1>Giờ mở bán, làm sao để<br>khách không phải chờ lâu?</h1>
<p>KubeRL giúp đội phát triển và vận hành thử nghiệm cách tự động tăng giảm số <b>pod</b> trên Kubernetes. Hãy xem khi nào cần thêm một bản chạy của ứng dụng để xử lý đơn hàng, và khi nào có thể giảm bớt để tiết kiệm tài nguyên.</p>
<div class="actions"><a class="cta" href="#architecture">Xem cách hoạt động →</a><a href="#lab">Thử mô phỏng</a></div></div>
<section class="proof"><small>ĐO TRÊN K3D &nbsp; / &nbsp; 26 YÊU CẦU MỖI GIÂY</small>
<h2>Khách phải chờ bao lâu?</h2>
<div class="row"><span>Giữ nguyên 1 pod</span><b>1.323 ms</b></div><div class="bar"><div></div></div>
<div class="row"><span>KubeRL · 2 pod</span><b>119 ms</b></div><div class="bar gain"><div></div></div>
<p>Độ trễ p95 ở lần đo thứ hai cùng mức tải. KubeRL vẫn vượt 300 ms ở lần đầu, khi chỉ có một pod. <a href="https://github.com/funxyz2/kuberl/blob/main/results/0.3.0-k6.json">Xem số đo ↗</a></p></section></div>
<h2 class="subhead">Ba việc đội vận hành cần làm trước ngày mở bán</h2>
<div class="pillars">
<section><i>1</i><h2>Bắt đầu với dịch vụ mới</h2><p>Đã có kinh nghiệm từ API cũ, liệu giỏ hàng có cần học lại từ đầu?</p><b>Transfer Learning</b><p>Demo cho phép dùng lại Q-table trong mô phỏng. Việc tự nhận diện đặc tính của workload thật còn đang nghiên cứu.</p></section>
<section><i>2</i><h2>Đặt mục tiêu phản hồi</h2><p>Đội vận hành đặt mục tiêu về độ trễ. Ai sẽ chọn mức phạt khi vượt mục tiêu?</p><b>Adaptive Reward</b><p>Agent tự chỉnh mức phạt khi học. Bản hiện tại theo dõi lỗi riêng, chưa tự tối ưu tỷ lệ lỗi.</p></section>
<section><i>3</i><h2>Kiểm chứng trước khi bật</h2><p>Nếu cho phép thêm pod, khách có thực sự nhận phản hồi nhanh hơn?</p><b>Policy Evaluation</b><p>Thử trên mô hình, rồi đối chiếu hai lượt đo trên dịch vụ mẫu. Kết quả có thể khác trên hệ thống của bạn.</p></section>
</div><p class="boundary">KubeRL là bản thử nghiệm tính khả thi dành cho đội DevOps, kỹ sư phần mềm và người học Kubernetes. Bạn có thể trải nghiệm ngay trên trình duyệt. Chỉ cần cài k3d khi muốn đo thật.</p></div>`
const guide=`<div class="reading"><small>03 / 05 &nbsp; HƯỚNG DẪN</small><h1>Thử chuẩn bị cho một buổi mở bán</h1>
<p>Bình thường, giỏ hàng nhận 6 yêu cầu mỗi giây. Khi bắt đầu giảm giá, con số này tăng lên 26. Bạn cần quyết định có nên cho hệ thống tự thêm pod hay tiếp tục giữ một pod.</p>
<div class="actions"><a href="#lab">Mở mô phỏng →</a><button onclick="document.getElementById('setup').scrollIntoView()">Đến phần cài đặt ↓</button></div>
<section><h2><i>1</i> Chọn tình huống gần với thực tế</h2>
<p><b>Chọn Giỏ hàng · 60 ms và Tăng dần.</b> Trong mô phỏng, một pod mất 60 ms để xử lý một yêu cầu, tức khoảng 16–17 yêu cầu mỗi giây nếu xử lý lần lượt. Khi có 26 yêu cầu mỗi giây, hàng chờ sẽ dài ra. Đây là lý do để thử thêm pod.</p>
<p><b>Chọn Học tiếp từ API mẫu và 60 lượt.</b> Q-table lưu kinh nghiệm của agent. Giữ số lượt học như nhau để xem kinh nghiệm cũ có ích không. Bật đường “Adaptive · từ đầu” trên biểu đồ. Nếu học tiếp vẫn tệ hơn, kinh nghiệm cũ có thể không phù hợp.</p>
<details><summary>Khi nào nên đổi dịch vụ, kiểu tải và số lượt học?</summary><p>Tìm kiếm (40 ms) xử lý nhanh hơn, Thanh toán (70 ms) xử lý chậm hơn. Giữ nguyên tải và chỉ đổi dịch vụ để xem khác biệt. Chọn Tăng đột biến khi khách đến cùng lúc, Hai lần cao điểm để xem hệ thống có giảm pod giữa hai đỉnh, hoặc Phát lại RPS để dùng chuỗi tải đã ghi. Lựa chọn cuối chỉ dùng mức tải, không dùng lại độ trễ.</p><p>20 lượt mô phỏng trường hợp ít thời gian học. Thử 200 hoặc 500 lượt để xem kết quả có ổn định hơn không. Một lượt học gồm 60 quyết định mô phỏng, không phải 60 yêu cầu thật.</p></details></section>
<section><h2><i>2</i> Đặt mục tiêu cho khách hàng</h2>
<p><b>Chọn p95 = 300 ms và mức cho phép 5%.</b> Chia thời gian thành các khoảng 4 giây, gọi là cửa sổ đo. Trong mỗi khoảng, nếu p95 là 300 ms thì khoảng 95% yêu cầu hoàn tất trong 300 ms hoặc nhanh hơn.</p>
<p>Hai tỷ lệ có ý nghĩa khác nhau. <b>95%</b> nói về yêu cầu trong một cửa sổ. <b>5%</b> nói về số cửa sổ được phép vượt 300 ms. Với 60 cửa sổ, tối đa 3 cửa sổ được vượt. Với bài thử nhanh chỉ có 4 cửa sổ, một lần vượt đã là 25%.</p>
<p><b>Giữ Fixed λ = 1.</b> Đây là mốc so sánh. Adaptive tự điều chỉnh λ khi học. Tăng Fixed λ lên 5 để thử xem phạt nặng hơn có giảm thời gian chờ hay chỉ làm tăng số pod.</p>
<details><summary>Policy, Reward, λ, Q-table và MDP liên quan thế nào?</summary><p><b>Policy</b> là cách chọn tăng, giữ hay giảm một pod. <b>Reward</b> là điểm phản hồi cho mỗi quyết định. Dùng nhiều pod hoặc vượt ngưỡng đều bị trừ điểm. <b>λ</b> là trọng số của phần phạt độ trễ.</p><p><b>Q-table</b> lưu giá trị kỳ vọng của từng hành động trong một trạng thái. Học tiếp là dùng bảng cũ làm điểm khởi đầu. <b>MDP</b> mô tả trạng thái, hành động, cách hệ thống thay đổi và Reward. Hiện nhóm đặt trước mô hình này. Hướng phát triển là để KubeRL tự tìm tham số MDP phù hợp từ workload thật.</p></details></section>
<section><h2><i>3</i> So sánh rồi mới quyết định</h2>
<p><b>Đọc bảng dưới biểu đồ trước.</b> Baseline giữ nguyên một pod. Với các Policy đạt mục tiêu, ưu tiên phương án dùng ít pod-phút hơn. Hai pod chạy một phút bằng hai pod-phút. Đây là lượng tài nguyên sử dụng, chưa phải tiền trên hóa đơn.</p>
<p><b>Lọc 26 RPS</b> để chỉ xem lúc có 26 yêu cầu mỗi giây. Đối chiếu đường độ trễ với đường đỏ 300 ms và số pod bên dưới. Nếu p95 giảm khi số pod tăng, hãy bỏ lọc để kiểm tra khi khách rời đi, số pod có giảm trở lại không.</p>
<details><summary>Vì sao p95 cao nhất vượt 300 ms mà bảng vẫn báo đạt?</summary><p>Kết luận dựa vào tỷ lệ cửa sổ vượt ngưỡng. Một lần vượt trong 60 cửa sổ vẫn dưới 5%. Nếu không chấp nhận lần vượt nào, đặt mức cho phép về 0%. Khi lọc, tỷ lệ chỉ tính trên các cửa sổ còn hiển thị.</p></details></section>
<section><h2>Kiểm tra trên Cluster</h2><p>Chọn <b>Nhanh · 4 cửa sổ</b>, <b>4 pod</b> và <b>Adaptive λ</b>, rồi bấm <b>Sinh tải &amp; so sánh</b>. Bốn pod là giới hạn tối đa. Cả hai lượt bắt đầu với một pod. Tải lần lượt là 6, 26, 26 và 6 yêu cầu mỗi giây. So hai lần đo ở 26 để thấy tác động của việc thêm pod.</p>
<p>Cluster dùng FastAPI mẫu 50 ms và học lại Policy. Các thiết lập mô phỏng không tự chuyển sang Cluster. Để thử Fixed, lưu CSV, chỉ đổi Policy rồi chạy lại.</p>
<details><summary>Đọc số lỗi, k6 bỏ lỡ và pod Ready như thế nào?</summary><p>Lỗi là yêu cầu đã gửi nhưng thất bại. “k6 bỏ lỡ” đếm lượt k6 không kịp phát. Nếu con số này lớn, tải thực có thể thấp hơn mục tiêu. Ready là số pod sẵn sàng phục vụ trước khi đo. Thời gian đợi pod khởi động nằm ngoài cửa sổ đo. Nút Dừng có hiệu lực sau lần đo đang chạy.</p></details></section>

<section id="setup"><h2>Cài trên máy cá nhân</h2>
<p>Cần Docker đang chạy, k3d, kubectl và Helm. Mở terminal một lần để cài. Nếu đã có cụm riêng, bỏ qua bước tạo. Kiểm tra đúng context trước khi cài.</p>
${cmd('k3d cluster create kuberl-mvp --no-lb --api-port 127.0.0.1:16552')}
${cmd('kubectl config current-context')}
<p>Chỉ tiếp tục khi thấy <code>k3d-kuberl-mvp</code>. Lệnh sau cho phép runner thay đổi số pod của FastAPI mẫu.</p>
${cmd(install)}
<p>Giữ terminal này mở để duy trì kết nối cục bộ.</p>${cmd(forward)}
<p>Vào <a href="http://127.0.0.1:8080/#live">127.0.0.1:8080</a>, chọn kịch bản và bấm <b>Sinh tải &amp; so sánh</b>. Trang GitHub Pages không điều khiển cluster của bạn. Không mở cổng ra Internet.</p>
<details><summary>Xử lý lỗi và gỡ demo</summary><p>Nếu cổng đã bận, đổi 8080:8080 thành 8181:8080 rồi mở cổng 8181. Nếu cluster mất kết nối, kiểm tra lại port-forward và tải lại trang.</p>
${cmd('kubectl -n kuberl get pods')}
<p>Nếu lượt thử bị gián đoạn, kiểm tra số pod và đưa dịch vụ mẫu về một pod khi runner đã dừng.</p>
${cmd('kubectl -n kuberl scale deploy/demo-api --replicas=1')}
<p>Bấm Ctrl+C để kết thúc port-forward. Chỉ gỡ khi không cần bản demo nữa.</p>${cmd('helm uninstall demo -n kuberl')}</details></section></div>`
const architecture=`<div class="reading"><small>02 / 05 &nbsp; KIẾN TRÚC</small><h1>Điều gì xảy ra khi khách thêm hàng vào giỏ?</h1>
<p>KubeRL dùng học tăng cường (RL) để học cách chọn số pod. Trong bài thử, k6 đóng vai khách hàng, còn FastAPI đóng vai dịch vụ giỏ hàng. Một pod xử lý lần lượt các yêu cầu. Quá ít pod khiến khách chờ lâu. Duy trì công suất cao suốt ngày lại tốn tài nguyên. KubeRL giúp đội vận hành thử một Policy trên dịch vụ mẫu trước khi cân nhắc triển khai.</p>
<img class="arch" src="architecture.png" alt="Web UI kết nối runner qua port-forward. Runner phát tải k6 tới Service và thay đổi replica FastAPI qua Kubernetes API.">
<section><h2>Demo trên k3d hoạt động thế nào?</h2>
<p><b>1 · Đo baseline (mốc so sánh).</b> Runner chạy k6 trong nền và gửi HTTP qua Kubernetes Service tới một pod FastAPI. FastAPI mô phỏng công việc bằng thời gian xử lý cố định.</p>
<p><b>2 · Chạy lại với KubeRL.</b> Q-learning học Policy trên mô hình hàng đợi. Khi đo, agent dùng RPS đặt trước và số pod yêu cầu để chọn tăng, giữ hoặc giảm một pod cho cửa sổ sau. Kubernetes API thực hiện thay đổi, runner chờ đủ pod Ready.</p>
<p><b>3 · So sánh.</b> Web cập nhật sau từng cửa sổ k6. Độ trễ và lỗi là số đo thực, không dùng để học trực tuyến. Hai lượt chạy tuần tự để tránh tranh tài nguyên.</p></section>
<div class="duo"><section><h2>Vì sao dùng RL?</h2><p>Quyết định thêm pod lúc này ảnh hưởng cả chi phí và độ trễ sau đó. RL cho phép thử nhiều chuỗi quyết định trong mô phỏng và thay đổi mức phạt khi không đạt mục tiêu.</p></section>
<section><h2>Vì sao dùng Kubernetes?</h2><p>Kubernetes cung cấp cách tăng giảm replica và kiểm tra pod sẵn sàng. k3d giúp tái lập cùng thử nghiệm trên laptop, không cần thuê cụm cloud.</p></section></div>
<section><h2>Phạm vi chứng minh</h2><p>Đây là demo tính khả thi của luồng đo và điều khiển. So với một pod chưa đủ để chứng minh RL tốt hơn HPA. Web mô phỏng có thử chuyển Q-table. Runner thật học lại mỗi lần, chưa tự nhận diện MDP hay tiếp quản workload của bạn.</p></section></div>`

const example={"phase": "done", "busy": false, "rows": [[{"p": 52.7238672, "errors": 0, "dropped": 0, "requests": 25, "rate": 6, "n": 1, "next": 1}, {"p": 1390.313099, "errors": 0, "dropped": 0, "requests": 105, "rate": 26, "n": 1, "next": 1}, {"p": 1322.7230901, "errors": 0, "dropped": 0, "requests": 104, "rate": 26, "n": 1, "next": 1}, {"p": 53.23190875, "errors": 0, "dropped": 0, "requests": 24, "rate": 6, "n": 1, "next": 1}], [{"p": 53.2077818, "errors": 0, "dropped": 0, "requests": 25, "rate": 6, "n": 1, "next": 1}, {"p": 1333.5179552, "errors": 0, "dropped": 0, "requests": 105, "rate": 26, "n": 1, "next": 2}, {"p": 118.8036492, "errors": 0, "dropped": 0, "requests": 105, "rate": 26, "n": 2, "next": 1}, {"p": 52.7911274, "errors": 0, "dropped": 0, "requests": 25, "rate": 6, "n": 1, "next": 1}]], "params": {"profile": "short", "slo": 300, "budget": 5, "pods": 4, "policy": "adaptive", "weight": 1.0}, "count": 4, "weight": 0.10833333333333334, "index": 3, "rate": 6, "ready": 1, "mode": "adaptive", "max": 4, "delay": 50, "slo": 300, "budget": 5.0, "fixed": 1}

const install='helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.3.2 -n kuberl --create-namespace --set mode=adaptive --wait'
const forward='kubectl -n kuberl port-forward deploy/demo-runner 8080:8080'
const cmd=code=>'<div class="cmd"><code>'+code+'</code><button>Sao chép</button></div>'
const home=`<div class="landing">
<div class="pitch"><div><small>KUBERL · PHÒNG THỬ NGHIỆM RL AUTOSCALING</small>
<h1>Muốn dùng RL để scale pod.<br>Bắt đầu từ đâu?</h1>
<p>Đội Kubernetes thường biết mục tiêu: độ trễ thấp, ít lỗi, vừa đủ tài nguyên. Nhưng để dùng Reinforcement Learning (RL), họ còn phải tạo dữ liệu cho từng dịch vụ, biến mục tiêu thành Reward, rồi kiểm tra Policy trước khi trao quyền điều khiển.</p>
<p class="niche">KubeRL tập trung vào ba bước khó trước khi RL autoscaling sẵn sàng cho workload mới: <b>thích nghi, cấu hình mục tiêu và kiểm chứng.</b> Đây là hướng sản phẩm đang được nghiên cứu. Bản demo hiện kiểm tra luồng điều khiển trên một dịch vụ FastAPI mẫu.</p>
<div class="actions"><a class="cta" href="#architecture">Xem kiến trúc hệ thống →</a><a href="#guide">Đọc tình huống mẫu</a></div></div>
<section class="proof"><small>MỘT LƯỢT DEMO · K3D · FASTAPI · K6</small><h2>Khi tải tăng từ 6 lên 26 RPS</h2>
<div class="row"><span>Baseline · 1 pod</span><b>1.323 ms</b></div><div class="bar"><div></div></div>
<div class="row"><span>KubeRL · pod thứ hai sẵn sàng</span><b>119 ms</b></div><div class="bar gain"><div></div></div>
<p>Ở lần đo thứ hai tại 26 RPS. Lần đầu vẫn vượt 300 ms khi dịch vụ còn 1 pod. Bài thử có 4 cửa sổ, nên chưa đủ kết luận về hiệu quả dài hạn. <a href="https://github.com/funxyz2/kuberl/blob/main/results/0.3.0-k6.json">Xem log đầy đủ ↗</a></p></section></div>
<h2 class="subhead">Autoscaling thường trả lời “bao nhiêu pod?”. KubeRL nghiên cứu ba câu hỏi trước đó.</h2>
<div class="pillars">
<section><i>1</i><h2>Workload mới · học thế nào?</h2><p>Một Policy có thể dùng lại khi API mới có tốc độ xử lý khác không? Mục tiêu là giảm số lượt tương tác và huấn luyện lại.</p><b>Transfer Learning · MDP adaptation</b><p><strong>Demo:</strong> thử chuyển Q-table giữa các workload mô phỏng. Tự tìm MDP từ telemetry thật chưa có.</p></section>
<section><i>2</i><h2>Mục tiêu mới · chỉnh gì?</h2><p>Người vận hành khai báo p95 và mức vi phạm chấp nhận được. Họ không cần tự đoán mức phạt trong Reward.</p><b>Constrained RL · Adaptive λ</b><p><strong>Demo:</strong> tự chỉnh λ theo vi phạm p95. Chưa tối ưu đồng thời latency, lỗi và chi phí.</p></section>
<section><i>3</i><h2>Policy mới · có đáng tin?</h2><p>Trước khi bật quyền scale, đội vận hành cần biết Policy có đáp ứng mục tiêu trên workload đã thấy không.</p><b>Replay · Policy Evaluation</b><p><strong>Demo:</strong> so Policy với baseline bằng mô phỏng và replay log. Chưa có Digital Twin hay bảo đảm dự báo cho tải chưa quan sát.</p></section>
</div>
<p class="boundary">Dành cho đội DevOps và kỹ sư nền tảng muốn thử RL autoscaling có kiểm soát. Khác với autoscaler chỉ đặt ngưỡng metric, KubeRL nghiên cứu cách giảm công chuẩn bị workload, Reward và bằng chứng trước khi triển khai Policy.</p>
<div class="actions"><a class="cta" href="#guide">Xem ví dụ giỏ hàng →</a><a href="#faq">Câu hỏi thường gặp</a><a href="#glossary">Tra thuật ngữ RL</a></div></div>`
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

<section id="setup"><h2>04 / 07 · Cài trên máy cá nhân</h2>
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
const faq=`<div class="reading"><small>06 / 07 · CÂU HỎI THƯỜNG GẶP</small><h1>KubeRL giải quyết điều gì?</h1>
<p>Trang này trả lời nhanh những câu hỏi thường gặp. Muốn xem ví dụ cụ thể, bắt đầu từ <a href="#guide">tình huống giỏ hàng</a>.</p>
<section><h2>KubeRL có phải một HPA khác không?</h2><p>HPA điều chỉnh replica theo metric và target cấu hình. KubeRL nghiên cứu Policy học cách chọn số pod qua nhiều bước, đồng thời giải quyết việc đưa RL vào workload mới, cấu hình mục tiêu và đánh giá trước triển khai. Demo chưa chứng minh RL tốt hơn HPA.</p></section>
<section><h2>Sản phẩm hiện chạy trên workload của tôi chưa?</h2><p>Chưa. Helm 0.3.1 chạy FastAPI mẫu và phát tải bằng k6. Mục tiêu là cho thấy luồng web → workload → quyết định scale hoạt động end-to-end. Mô phỏng trên web cũng dùng tham số đặt trước.</p></section>
<section><h2>Tại sao bắt đầu bằng k3d?</h2><p>k3d chạy Kubernetes cục bộ để người xem cài thử mà không cần thuê cloud. K6 tạo tải lặp lại, FastAPI tạo dịch vụ có thời gian xử lý dễ kiểm soát. Đây là môi trường kiểm chứng khả thi, chưa đại diện mọi workload production.</p></section>
<section><h2>Adaptive λ có tự tìm mọi giá trị MDP không?</h2><p>Không. Demo chỉ cập nhật trọng số phạt λ dựa trên tỷ lệ vi phạm p95 trong mô phỏng huấn luyện. State, action và cấu trúc MDP vẫn đặt trước. Tự thích nghi các thành phần này thuộc hướng nghiên cứu tiếp theo.</p></section>
<section><h2>Đoạn web công khai có điều khiển Kubernetes của tôi không?</h2><p>Không. GitHub Pages chạy mô phỏng và xem log có sẵn. Muốn sinh tải trên cluster, cài Helm rồi mở trang Cluster qua port-forward cục bộ.</p></section>
<section><h2>Có thể đưa lên production không?</h2><p>Chưa. Demo giới hạn ở FastAPI mẫu, kịch bản ngắn và một Q-learning dạng bảng. Cần đánh giá dài hơn, so với HPA và Fixed λ, thử nhiều tải và thiết kế quyền vận hành phù hợp trước khi xét production.</p></section>
<section><h2>Con số 1.323 ms xuống 119 ms chứng minh gì?</h2><p>Trong một lượt thử, p95 ở lần đo thứ hai tại 26 RPS thấp hơn sau khi pod thứ hai sẵn sàng. Đây là bằng chứng khả thi của luồng scaling, không phải kết luận tổng quát về ưu thế của RL.</p></section></div>`
const glossary=`<div class="reading"><small>07 / 07 · THUẬT NGỮ</small><h1>Những khái niệm cần để hiểu demo</h1>
<p>Ví dụ xuyên suốt: giỏ hàng nhận yêu cầu mua hàng. Đội vận hành muốn giữ thời gian chờ thấp mà không chạy dư pod.</p>
<section><h2>Reinforcement Learning · RL</h2><p>Cách học bằng thử hành động, nhận điểm thưởng hoặc phạt, rồi cải thiện quyết định. Trong demo, agent thử số pod trên mô hình mô phỏng trước khi chạy kịch bản k3d.</p></section>
<section><h2>Markov Decision Process · MDP</h2><p>Mô tả bài toán qua bốn phần: <b>State</b> (đang có bao nhiêu pod, tải bao nhiêu), <b>Action</b> (tăng, giữ, giảm), quy luật chuyển trạng thái và <b>Reward</b> (điểm cho quyết định). MDP của demo được đặt trước; KubeRL chưa tự tìm MDP từ workload thật.</p></section>
<section><h2>Q-learning và Q-table</h2><p>Q-learning ước lượng giá trị của mỗi Action tại mỗi State. Q-table lưu các ước lượng này. Khi workload mô phỏng mới bắt đầu, demo có thể dùng bảng cũ làm điểm khởi đầu hoặc học từ bảng trống.</p></section>
<section><h2>Policy và Value</h2><p><b>Policy</b> chọn hành động. <b>Value</b> ước lượng tổng Reward tương lai. Trong Q-learning, Q-value cho biết hành động nào được kỳ vọng có lợi hơn tại một State. Value không phải p95 latency.</p></section>
<section><h2>Reward và λ</h2><p>Reward cân bằng chi phí pod, số lần thay đổi replica và vi phạm độ trễ. λ là hệ số cho phần phạt vi phạm. Adaptive λ tăng khi vi phạm vượt ngân sách cho phép và giảm khi thấp hơn. Nó không tự cấu hình toàn bộ Reward.</p></section>
<section><h2>p95, RPS và pod-phút</h2><p><b>p95</b>: 95% request hoàn tất trong khoảng thời gian đó hoặc nhanh hơn. <b>RPS</b>: request mỗi giây. <b>Pod-phút</b>: tổng số pod nhân thời gian chạy, dùng so mức sử dụng tài nguyên, chưa phải hóa đơn.</p></section>
<section><h2>Baseline, cửa sổ, Ready</h2><p><b>Baseline</b> trong demo giữ một pod để so sánh. <b>Cửa sổ</b> là một khoảng phát tải và đo p95. <b>Ready pod</b> đã sẵn sàng nhận request. Mỗi lần scale, runner đợi pod Ready trước cửa sổ đo kế tiếp.</p></section>
<p><a href="#lab">Thử các khái niệm trong mô phỏng →</a> · <a href="#live">Xem số đo trên cluster →</a></p></div>`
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

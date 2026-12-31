const install='helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.3.3 -n kuberl --create-namespace --set mode=adaptive --wait'
const forward='kubectl -n kuberl port-forward deploy/demo-runner 8080:8080'
const cmd=code=>'<div class="cmd"><code>'+code+'</code><button>Sao chép</button></div>'
const home=`<div class="landing"><div class="pitch"><div>
<small>KUBERL · RL AUTOSCALING TRÊN KUBERNETES</small>
<h1>Bạn đặt mục tiêu 300 ms. Ai chỉnh mức phạt cho RL?</h1>
<p>Khi mở bán, giỏ hàng cần phản hồi nhanh mà vẫn tiết kiệm pod. Nhưng khi dùng học tăng cường để chọn số pod, họ còn phải quyết định một lần trễ đáng giá bao nhiêu so với chi phí chạy thêm pod.</p>
<p class="niche">KubeRL thử một cách giảm công chỉnh tay. Bạn đặt giới hạn độ trễ và số lần được phép vượt. Agent điều chỉnh mức phạt λ trong lúc học.</p>
<div class="actions"><a class="cta" href="#lab">Thử với giỏ hàng →</a></div></div>
<section class="proof"><small>VÍ DỤ · GIỜ MỞ BÁN</small><h2>Hai cách dạy cùng một agent</h2>
<p><b>Fixed λ</b> · Kỹ sư chọn mức phạt trước khi học. Nếu kết quả chưa đạt, họ có thể thử lại với mức khác.</p>
<p><b>Adaptive λ</b> · Bắt đầu từ 1. Sau mỗi lượt học, nếu tỷ lệ vi phạm cao hơn mức cho phép, λ tăng. Nếu thấp hơn, λ giảm.</p>
<p>Cả hai đều có thể thêm hoặc bớt pod. Ta muốn biết khi nào tự chỉnh λ giúp đạt mục tiêu với ít lần thử tay hơn.</p></section></div>
<h2 class="subhead">Từ mục tiêu của đội vận hành đến một phép thử</h2><div class="pillars">
<section><i>1</i><h2>Chọn dịch vụ mẫu</h2><p>Giả lập giỏ hàng vào giờ cao điểm. Mô hình đã có sẵn, bạn chưa cần kết nối hệ thống thật.</p></section>
<section><i>2</i><h2>Đặt mục tiêu cho agent</h2><p>Đây là trọng tâm nghiên cứu. Khai báo p95 và tỷ lệ vi phạm cho phép để tự điều chỉnh một trọng số trong reward.</p></section>
<section><i>3</i><h2>Đọc kết quả đối chứng</h2><p>Đếm số lần vượt ngưỡng trước. Nếu cả hai đạt, so tài nguyên. Có thể kiểm tra thêm trên FastAPI mẫu bằng k3d và k6.</p></section></div>
<p class="boundary">Bản thử nghiệm cho đội DevOps. Việc tự nhận diện workload và dự báo trước triển khai vẫn là hướng phát triển.</p></div>`
const guide=`<div class="reading"><small>03 / 05 · HƯỚNG DẪN</small><h1>Diễn tập giờ mở bán</h1>
<p>Giỏ hàng tăng từ 6 lên 38 yêu cầu mỗi giây. Bạn muốn khách ít phải chờ, đồng thời tránh giữ quá nhiều pod lúc vắng khách.</p>
<div class="actions"><a class="cta" href="#lab">Mở mô phỏng →</a><button onclick="document.getElementById('setup').scrollIntoView()">Cài k3d và Helm ↓</button></div>
<section><h2><i>1</i> Đọc đúng mục tiêu</h2><p>Giữ <b>Giỏ hàng · 60 ms</b> và <b>Tăng dần</b>. 60 ms là thời gian xử lý giả định. Khi nhiều yêu cầu cùng đến, khách còn phải đợi trong hàng.</p>
<p>Chọn <b>p95 ≤ 300 ms</b>. Trong mỗi khoảng 4 giây, khoảng 95% yêu cầu cần hoàn tất trong 300 ms. Đánh dấu một lần vi phạm nếu p95 cao hơn.</p>
<p><b>Cho phép 5%</b> nghĩa là tối đa 3 trong 60 khoảng đo được vi phạm. Mẫu số ở đây là số khoảng đo, không phải số khách.</p></section>
<section><h2><i>2</i> Thử thay đúng một thông số</h2>
<p>Bắt đầu với <b>Fixed λ = 1</b>. Ghi số lần vượt ngưỡng của cả hai hàng. Đổi Fixed λ lên <b>5</b>. Hàng Adaptive phải giữ nguyên vì bạn vừa đổi riêng mức phạt của nhóm đối chứng.</p>
<p>Giữ nguyên phần Nâng cao. Cả hai học từ đầu 500 lượt với cùng seed. Học tiếp chỉ dùng để thử khởi tạo từ bảng Q của API mẫu.</p></section>
<section><h2><i>3</i> Giải thích điều vừa thấy</h2><p>Với cấu hình mặc định, Fixed vượt 11/60 lần, Adaptive vượt 1/60. Khi chọn Fixed λ = 5, Fixed cũng chỉ vượt 1 lần. Lúc này so pod-phút để biết mỗi bên phải dùng bao nhiêu tài nguyên.</p>
<p>Lọc 38 RPS để xem lúc đông khách. Chạm biểu đồ để xem số pod và p95. Bỏ lọc để xem toàn bộ chuỗi. Thử đổi dịch vụ để kiểm tra xem kết quả có lặp lại không.</p></section>
<section><h2>Kiểm tra trên Kubernetes</h2><p>Trên web công khai, Cluster hiển thị số đo đã lưu. Sau khi cài, chọn <b>Tăng dần</b>, tối đa 4 pod rồi bấm <b>Sinh tải &amp; so sánh</b>. Kịch bản Nhanh dành cho kiểm tra kết nối. Đột biến dùng để xem phản ứng khi tải tăng đột ngột.</p>
<p>Runner học lại trên mô hình FastAPI 50 ms, không chuyển policy từ trình duyệt. Với 7 khoảng đo, một lần vượt đã chiếm 14,3%. Xem thêm lỗi HTTP và số yêu cầu k6 không kịp phát.</p></section>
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
const faq=`<div class="reading"><small>FAQ</small><h1>Nếu hai policy cùng thêm pod, KubeRL đóng góp gì?</h1>
<section><h2>Phần nào được tự động hóa?</h2><p>Một kỹ sư vẫn chọn mục tiêu p95 và mức vi phạm cho phép. KubeRL dùng độ lệch giữa tỷ lệ vi phạm khi học và mức cho phép để cập nhật λ. Cấu trúc reward, hệ số phạt đổi pod, tốc độ cập nhật và giới hạn λ vẫn đặt trước.</p></section>
<section><h2>λ khác số pod thế nào?</h2><p>λ thay đổi điểm thưởng khi học. Q-learning dùng điểm đó để cập nhật Q-table. Khi chạy, policy tra bảng theo mức tải và số pod để quyết định tăng, giữ hoặc giảm một pod cho lần đo kế tiếp.</p></section>
<section><h2>Nếu Fixed λ = 5 cũng đạt thì sao?</h2><p>Đó là đối chứng quan trọng. Muốn kết luận giảm công tinh chỉnh, cần đếm số cấu hình phải thử để đạt mục tiêu với chi phí tương đương trên nhiều workload và seed, kể cả những lần thất bại.</p></section>
<section><h2>Vì sao chưa thể nói tốt hơn HPA?</h2><p>Hai bên hiện cùng dùng Q-learning để kiểm tra tác động của λ. So sánh với HPA cần thêm một lượt đối chứng riêng và tính cả thời gian chờ pod sẵn sàng.</p></section>
<section><h2>Hai kết quả giống nhau có phải lỗi?</h2><p>Hai λ khác nhau vẫn có thể dẫn tới cùng quyết định. Thứ tự chạy, mạng và thời gian xử lý cũng làm số đo dao động. Một lượt k3d chỉ kiểm tra luồng vận hành.</p></section>
<section><h2>Đã dùng được trên dịch vụ của tôi chưa?</h2><p>Chưa. GitHub Pages chỉ mô phỏng và hiển thị bản ghi. Bản Helm giới hạn ở FastAPI mẫu. k6 đo khi chạy, không cập nhật reward trực tuyến. Chưa có dự báo cho policy chưa chạy.</p></section></div>`
const glossary=`<div class="reading"><small>THUẬT NGỮ</small><h1>Những khái niệm cần để hiểu demo</h1>
<p>Ví dụ xuyên suốt: giỏ hàng nhận yêu cầu mua hàng. Đội vận hành muốn giữ thời gian chờ thấp mà không chạy dư pod.</p>
<section><h2>Reinforcement Learning · RL</h2><p>Cách học bằng thử hành động, nhận điểm thưởng hoặc phạt, rồi cải thiện quyết định. Trong demo, agent thử số pod trên mô hình mô phỏng trước khi chạy kịch bản k3d.</p></section>
<section><h2>Markov Decision Process · MDP</h2><p>Trong demo, hãy nhớ <b>State</b> (đang có bao nhiêu pod, tải bao nhiêu), <b>Action</b> (tăng, giữ, giảm), quy luật chuyển trạng thái và <b>Reward</b> (điểm cho quyết định). MDP của demo được đặt trước. KubeRL chưa tự tìm MDP từ workload thật.</p></section>
<section><h2>Q-learning và Q-table</h2><p>Q-learning ước lượng giá trị của mỗi Action tại mỗi State. Q-table lưu các ước lượng này. Khi workload mô phỏng mới bắt đầu, demo có thể dùng bảng cũ làm điểm khởi đầu hoặc học từ bảng trống.</p></section>
<section><h2>Policy và Value</h2><p><b>Policy</b> chọn hành động. <b>Value</b> ước lượng tổng Reward tương lai. Trong Q-learning, Q-value cho biết hành động nào được kỳ vọng có lợi hơn tại một State. Value không phải p95 latency.</p></section>
<section><h2>Reward và λ</h2><p>Reward cân bằng chi phí pod, số lần thay đổi replica và vi phạm độ trễ. λ là hệ số cho phần phạt vi phạm. Adaptive λ tăng khi vi phạm vượt ngân sách cho phép và giảm khi thấp hơn. Nó không tự cấu hình toàn bộ Reward.</p></section>
<section><h2>p95, RPS và pod-phút</h2><p><b>p95</b>: 95% request hoàn tất trong khoảng thời gian đó hoặc nhanh hơn. <b>RPS</b>: request mỗi giây. <b>Pod-phút</b>: tổng số pod nhân thời gian chạy, dùng so mức sử dụng tài nguyên, chưa phải hóa đơn.</p></section>
<section><h2>Baseline, cửa sổ, Ready</h2><p><b>Baseline</b> là Fixed λ, vẫn được thay đổi số pod. <b>Cửa sổ</b> là một khoảng phát tải và đo p95. <b>Ready pod</b> đã sẵn sàng nhận request. Mỗi lần scale, runner đợi pod Ready trước cửa sổ đo kế tiếp.</p></section>
<p><a href="#lab">Thử các khái niệm trong mô phỏng →</a> · <a href="#live">Xem số đo trên cluster →</a></p></div>`
const architecture=`<div class="reading"><small>02 / 05 &nbsp; KIẾN TRÚC</small><h1>Điều gì xảy ra khi khách thêm hàng vào giỏ?</h1>
<p>KubeRL dùng học tăng cường (RL) để học cách chọn số pod. Trong bài thử, k6 đóng vai khách hàng, còn FastAPI đóng vai dịch vụ giỏ hàng. Một pod xử lý lần lượt các yêu cầu. Quá ít pod khiến khách chờ lâu. Duy trì công suất cao suốt ngày lại tốn tài nguyên. KubeRL giúp đội vận hành thử một Policy trên dịch vụ mẫu trước khi cân nhắc triển khai.</p>
<img class="arch" src="architecture.png" alt="Web UI kết nối runner qua port-forward. Runner phát tải k6 tới Service và thay đổi replica FastAPI qua Kubernetes API.">
<section><h2>Demo trên k3d hoạt động thế nào?</h2>
<p><b>1 · Học trong mô hình.</b> Cùng mục tiêu p95, cùng giới hạn pod, hai Q-table ban đầu bằng 0. Fixed giữ nguyên λ. Adaptive cập nhật λ sau từng lượt học dựa vào tỷ lệ vi phạm ước tính.</p>
<p><b>2 · Thử trên cụm.</b> Runner đo Fixed trước, đưa dịch vụ về một pod rồi đo Adaptive với cùng chuỗi tải k6. Mỗi policy tra RPS mục tiêu và số pod để chọn tăng, giữ hoặc giảm một pod. Runner chờ đủ pod Ready mới đo tiếp.</p>
<p><b>3 · So sánh.</b> Web cập nhật sau từng cửa sổ k6. Độ trễ và lỗi là số đo thực, không dùng để học trực tuyến. Hai lượt chạy tuần tự để tránh tranh tài nguyên.</p></section>
<div class="duo"><section><h2>Vì sao dùng RL?</h2><p>Quyết định thêm pod lúc này ảnh hưởng cả chi phí và độ trễ sau đó. RL cho phép thử nhiều chuỗi quyết định trong mô phỏng và thay đổi mức phạt khi không đạt mục tiêu.</p></section>
<section><h2>Vì sao dùng Kubernetes?</h2><p>Kubernetes cung cấp cách tăng giảm replica và kiểm tra pod sẵn sàng. k3d giúp tái lập cùng thử nghiệm trên laptop, không cần thuê cụm cloud.</p></section></div>
<section><h2>Phạm vi chứng minh</h2><p>Đây là demo tính khả thi của luồng đo và điều khiển. Trình duyệt và runner dùng mô hình huấn luyện riêng. Runner thật học lại mỗi lần, chưa tự nhận diện MDP hay tiếp quản workload của bạn.</p></section></div>`

const example={"phase": "done", "busy": false, "rows": [[{"p": 53.33610725, "errors": 0, "dropped": 0, "requests": 24, "rate": 6, "n": 1, "next": 1}, {"p": 1331.35470715, "errors": 0, "dropped": 0, "requests": 104, "rate": 26, "n": 1, "next": 2}, {"p": 92.4473862, "errors": 0, "dropped": 0, "requests": 105, "rate": 26, "n": 2, "next": 2}, {"p": 180.901115, "errors": 0, "dropped": 0, "requests": 153, "rate": 38, "n": 2, "next": 3}, {"p": 128.07093285, "errors": 0, "dropped": 0, "requests": 152, "rate": 38, "n": 3, "next": 3}, {"p": 53.0280758, "errors": 0, "dropped": 0, "requests": 25, "rate": 6, "n": 3, "next": 2}, {"p": 53.6391584, "errors": 0, "dropped": 0, "requests": 24, "rate": 6, "n": 2, "next": 2}], [{"p": 53.32744345, "errors": 0, "dropped": 0, "requests": 24, "rate": 6, "n": 1, "next": 1}, {"p": 1364.6617666, "errors": 0, "dropped": 0, "requests": 105, "rate": 26, "n": 1, "next": 2}, {"p": 130.06640779999998, "errors": 0, "dropped": 0, "requests": 104, "rate": 26, "n": 2, "next": 2}, {"p": 504.99467400000003, "errors": 0, "dropped": 0, "requests": 153, "rate": 38, "n": 2, "next": 3}, {"p": 102.70658019999999, "errors": 0, "dropped": 0, "requests": 153, "rate": 38, "n": 3, "next": 3}, {"p": 52.8585536, "errors": 0, "dropped": 0, "requests": 25, "rate": 6, "n": 3, "next": 2}, {"p": 53.0332392, "errors": 0, "dropped": 0, "requests": 25, "rate": 6, "n": 2, "next": 2}]], "params": {"profile": "rise", "slo": 300, "budget": 5, "pods": 4, "policy": "adaptive", "weight": 1.0}, "count": 7, "weight": 0.2333333333333333, "comparison": "fixed-adaptive", "index": 6, "rate": 6, "ready": 2, "mode": "adaptive", "max": 4, "delay": 50, "slo": 300, "budget": 5.0, "fixed": 1}

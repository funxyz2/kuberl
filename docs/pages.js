const install='helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.3.0 -n kuberl --create-namespace --set mode=adaptive --wait'
const forward='kubectl -n kuberl port-forward deploy/demo-runner 8080:8080'
const cmd=code=>'<div class="cmd"><code>'+code+'</code><button>Sao chép</button></div>'
const guide=`<div class="reading"><small>HƯỚNG DẪN</small><h1>Từ mô phỏng đến thử tải thật</h1>
<p>Bắt đầu ngay trên trình duyệt. Chỉ cần cài đặt nếu bạn muốn đo trên Kubernetes.</p>
<section><h2><i>1</i> Chọn workload</h2>
<p>Trong <a href="#lab">Mô phỏng</a>, chọn Giỏ hàng và Tăng dần. Mỗi dịch vụ giả lập có thời gian xử lý riêng. Chọn Tăng đột biến để xem hệ thống phản ứng khi không kịp bổ sung pod.</p>
<p>Học tiếp dùng Q-table đã học 500 lượt trên API mẫu. Học từ đầu bắt đầu với bảng trống. Giữ cùng số lượt học trên dịch vụ đích để so sánh. Chọn 20 lượt để thử khi có ít dữ liệu, sau đó tăng lên 200.</p>
<p>Trong sản phẩm dự kiến, KubeRL sẽ quan sát workload thật để tự chọn cách biểu diễn trạng thái, hành động và tham số MDP phù hợp. Bản demo vẫn dùng các giá trị đặt trước.</p></section>
<section><h2><i>2</i> Đặt mục tiêu</h2>
<p>Chọn p95 = 300 ms nếu muốn 95% yêu cầu trong mỗi cửa sổ hoàn tất trong 300 ms. Mức cho phép 5% nghĩa là tối đa 3 trong 60 cửa sổ được vượt ngưỡng.</p>
<p>Policy là cách agent chọn số pod. Reward cân bằng chi phí pod, thay đổi pod và vi phạm độ trễ. Adaptive tự chỉnh trọng số phạt λ khi học. Fixed giữ nguyên λ để đối chứng. Thử 0,5 rồi 5 và xem số pod thay đổi ra sao.</p></section>
<section><h2><i>3</i> Đọc kết quả</h2>
<p>Chọn Policy đạt mục tiêu trước, rồi so pod-phút. Hai pod chạy một phút tiêu tốn hai pod-phút. Đây là chỉ số tài nguyên, chưa phải chi phí hóa đơn. Chạm biểu đồ để xem từng lần đo. Lọc theo RPS để tìm lúc quá tải, rồi bỏ lọc trước khi kết luận.</p>
<p>Trong Cluster, baseline luôn giữ một pod. Chọn Adaptive hoặc Fixed và giới hạn pod. Kịch bản nhanh có 4 cửa sổ mỗi lượt. Nút Dừng chờ k6 kết thúc cửa sổ đang chạy. Đổi tham số rồi bấm chạy lại để đo một cặp mới. Tải CSV trước khi chạy lại.</p></section>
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
const architecture=`<div class="reading"><small>KIẾN TRÚC HỆ THỐNG</small><h1>Đủ công suất khi khách đến, bớt pod khi tải giảm</h1>
<p>Quá ít pod khiến khách chờ lâu. Duy trì công suất cao suốt ngày lại tốn tài nguyên. KubeRL giúp đội vận hành thử một Policy trên dịch vụ mẫu trước khi cân nhắc triển khai.</p>
<img class="arch" src="architecture.png" alt="Web UI kết nối runner qua port-forward. Runner phát tải k6 tới Service và thay đổi replica FastAPI qua Kubernetes API.">
<section><h2>Demo trên k3d hoạt động thế nào?</h2>
<p><b>1 · Đo baseline.</b> Runner chạy k6 trong nền và gửi HTTP qua Kubernetes Service tới một pod FastAPI. FastAPI mô phỏng công việc bằng thời gian xử lý cố định.</p>
<p><b>2 · Chạy lại với KubeRL.</b> Q-learning học Policy trên mô hình hàng đợi. Khi đo, agent dùng RPS đặt trước và số pod yêu cầu để chọn tăng, giữ hoặc giảm một pod cho cửa sổ sau. Kubernetes API thực hiện thay đổi, runner chờ đủ pod Ready.</p>
<p><b>3 · So sánh.</b> Web cập nhật sau từng cửa sổ k6. Độ trễ và lỗi là số đo thực, không dùng để học trực tuyến. Hai lượt chạy tuần tự để tránh tranh tài nguyên.</p></section>
<div class="duo"><section><h2>Vì sao dùng RL?</h2><p>Quyết định thêm pod lúc này ảnh hưởng cả chi phí và độ trễ sau đó. RL cho phép thử nhiều chuỗi quyết định trong mô phỏng và thay đổi mức phạt khi không đạt mục tiêu.</p></section>
<section><h2>Vì sao dùng Kubernetes?</h2><p>Kubernetes cung cấp cách tăng giảm replica và kiểm tra pod sẵn sàng. k3d giúp tái lập cùng thử nghiệm trên laptop, không cần thuê cụm cloud.</p></section></div>
<section><h2>Phạm vi chứng minh</h2><p>Đây là demo tính khả thi của luồng đo và điều khiển. So với một pod chưa đủ để chứng minh RL tốt hơn HPA. Web mô phỏng có thử chuyển Q-table. Runner thật học lại mỗi lần, chưa tự nhận diện MDP hay tiếp quản workload của bạn.</p><a href="#guide">Xem cách cài đặt →</a></section></div>`

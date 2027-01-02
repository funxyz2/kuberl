const paper='https://proceedings.mlr.press/v119/stooke20a.html'
const networkPaper='https://doi.org/10.23919/CNSM62983.2024.10814355'
const protocol='https://github.com/funxyz2/kuberl/blob/main/REPRODUCE.md'
const install='helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.4.0 -n kuberl --create-namespace --set mode=adaptive --wait'
const forward='kubectl -n kuberl port-forward deploy/demo-runner 8080:8080'
const cmd=code=>'<div class="cmd"><code>'+code+'</code><button type="button">Sao chép</button></div>'
const pages={
home:`<div class="landing"><div class="pitch"><div>
<small>KUBERL · ĐỀ XUẤT KHÓA LUẬN</small>
<h1>Bạn đặt mục tiêu độ trễ. Agent tự chỉnh mức phạt khi học.</h1>
<p>Khi mở bán, giỏ hàng cần phản hồi nhanh. Chạy thêm pod có thể giúp, nhưng cũng tốn tài nguyên. Nếu dùng RL để quyết định số pod, kỹ sư thường phải thử mức phạt cho một lần vượt ngưỡng độ trễ.</p>
<div class="actions"><a class="cta" href="#lab">Xem agent chỉnh mức phạt →</a></div></div>
<section class="proof"><h2>Một câu hỏi để kiểm chứng</h2><p>Liệu tự chỉnh mức phạt theo mục tiêu độ trễ có giúp giảm số lần thử cấu hình mà vẫn đạt mục tiêu với lượng tài nguyên tương đương?</p>
<p>Demo chạy lại quy tắc cập nhật λ từ một paper ICML rồi thử quy tắc đó với dịch vụ mẫu trên k3d.</p></section></div>
<div class="pillars"><section><h2>Đặt mục tiêu</h2><p>Đội vận hành chọn độ trễ p95 và số lần được phép vượt ngưỡng.</p></section>
<section><h2>Học cách chọn pod</h2><p>Cùng một Q-learning, thử mức phạt cố định và hai cách tự chỉnh λ.</p></section>
<section><h2>Đo lại</h2><p>k6 phát cùng một chuỗi tải cho từng policy. Xem độ trễ có đạt và cần bao nhiêu tài nguyên.</p></section></div></div>`,
architecture:`<div class="reading"><h1>Từ mục tiêu độ trễ đến quyết định scale</h1>
<p>Web gửi mục tiêu đến runner. Khi học trên mô hình độ trễ, Q-learning thử giữ, thêm hoặc bớt một pod. Vượt mục tiêu nhiều hơn mức cho phép thì quy tắc trong paper cập nhật λ, hệ số dùng để phạt vi phạm.</p>
<img class="arch" src="architecture.png" alt="Web kết nối runner qua port-forward. Runner gọi Kubernetes API để scale FastAPI và dùng k6 để đo độ trễ.">
<section><h2>Học trước, đo sau</h2><p>Khi học xong, runner dùng policy để chọn số pod cho lần phát tải kế tiếp. Kubernetes thay đổi replica và runner đợi pod sẵn sàng. k6 đo FastAPI thật trên k3d, mỗi policy bắt đầu với một pod. Số đo k6 được dùng để đánh giá.</p></section>
<section><h2>Nguồn gốc phương pháp</h2><p>Demo cài lại Algorithm 2 của Stooke và cộng sự. Bài báo đánh giá trên Safety Gym. KubeRL dùng Q-learning dạng bảng với tỷ lệ cửa sổ vượt p95 làm tín hiệu chi phí. Long và Fraysse đã dùng PPO-Lagrangian và PID-Lagrangian cho một bài toán autoscaling mạng lõi. <a href="${paper}">Paper ICML 2020</a> · <a href="${networkPaper}">Paper CNSM 2024</a></p></section></div>`,
guide:`<div class="reading"><h1>Thử một ca mở bán</h1>
<p><b>1. Xem quy tắc.</b> Chọn từng lần đo ở trang Thử quy tắc. Khi vượt mục tiêu, hãy xem mức phạt thay đổi thế nào.</p>
<p><b>2. Đọc đối chứng.</b> Fixed dùng mức phạt do người vận hành chọn. Integral chỉnh dựa trên vi phạm tích lũy. PID còn phản ứng với sai lệch hiện tại và mức tăng vi phạm. Cả ba cùng học cách scale pod.</p>
<p><b>3. Thử trên k3d.</b> Giữ cấu hình mặc định cho lượt đầu. Xem policy nào đạt mục tiêu rồi so pod-phút. Mỗi lượt khoảng hai phút, tùy thời gian pod sẵn sàng.</p>
<section><h2>Cài trên máy cá nhân</h2><p>Cần Docker đang chạy, k3d, kubectl và Helm.</p>
${cmd('k3d cluster create kuberl-mvp --no-lb --api-port 127.0.0.1:16552')}
${cmd('kubectl config current-context')}
<p>Khi context là <code>k3d-kuberl-mvp</code>, cài bản demo rồi mở cổng cục bộ. Giữ terminal chạy port-forward trong khi dùng web.</p>${cmd(install)}${cmd(forward)}
<p><a class="cta" href="http://127.0.0.1:8080/#live">Mở demo trên máy →</a></p></section>
<section><h2>Tái thực thi phương pháp</h2><p>Hồ sơ thực nghiệm ghi phương trình, tham số, seed, lệnh tạo lại đầu ra và cách đọc bản ghi k6. <a href="${protocol}">Đọc hồ sơ tái lập →</a></p></section></div>`,
faq:`<div class="reading"><h1>Câu hỏi khi xem demo</h1>
<section><h2>Đã tái thực thi phần nào của paper?</h2><p>Nhóm cài lại Algorithm 2 của Stooke và cộng sự và kiểm tra đầu ra từng bước. Phép thử k3d là một ứng dụng của quy tắc cập nhật λ trên FastAPI mẫu. Tái lập các kết quả Safety Gym cần môi trường và thiết lập riêng của tác giả. <a href="${protocol}">Xem phạm vi và lệnh tái lập</a></p></section>
<section><h2>Nếu Fixed cũng đạt thì sao?</h2><p>Đó là kết quả hợp lệ. Để kiểm tra giả thuyết khóa luận, cần tính số lần tìm cấu hình phù hợp, đồng thời so tỷ lệ đạt và tài nguyên trên nhiều tải kiểm tra. Một lượt demo chỉ cho thấy cách làm thí nghiệm.</p></section>
<section><h2>λ có thay đổi trực tiếp trên cluster?</h2><p>Demo cập nhật λ trong quá trình học trên mô hình. Khi chạy k6, runner dùng policy đã học để scale FastAPI mẫu. Lỗi HTTP và số yêu cầu k6 bỏ lỡ được lưu riêng trong kết quả.</p></section>
<section><h2>Kubernetes hay agent chọn số pod?</h2><p>Policy chọn giữ, thêm hoặc bớt một pod. Kubernetes thực hiện thay đổi. Kết quả thí nghiệm so cách dạy policy qua reward.</p></section></div>`,
glossary:`<div class="reading"><h1>Thuật ngữ trong demo</h1>
<section><h2>p95 và SLO</h2><p>p95 là độ trễ mà khoảng 95% yêu cầu hoàn tất trong hoặc dưới mức đó. Một cửa sổ đo bị tính vi phạm nếu p95 cao hơn ngưỡng. SLO của demo kết hợp ngưỡng đó với tỷ lệ cửa sổ được phép vi phạm.</p></section>
<section><h2>MDP, Q-learning và policy</h2><p>MDP mô tả trạng thái, hành động, chuyển trạng thái và reward. Q-learning học Q-value của từng hành động ở mỗi trạng thái. Policy chọn hành động từ những giá trị đó.</p></section>
<section><h2>Reward và λ</h2><p>Reward ưu tiên dùng ít pod, tránh đổi replica liên tục và hạn chế vi phạm độ trễ. λ là trọng số của khoản phạt vi phạm.</p></section>
<section><h2>Integral và PID</h2><p>Integral tích lũy sai lệch so với mục tiêu. PID kết hợp sai lệch hiện tại, tích lũy và phần tăng của tỷ lệ vi phạm.</p></section>
<section><h2>Pod-phút</h2><p>Một pod chạy trong một phút tương đương một pod-phút. Demo chỉ tính thời gian phát tải.</p></section></div>`
}

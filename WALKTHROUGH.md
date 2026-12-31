# Trình bày KubeRL trong ba phút

## Mở đầu · 20 giây

> Khi mở bán, nhóm em muốn giỏ hàng phản hồi nhanh và dùng vừa đủ pod. Kỹ sư biết đặt mục tiêu 300 ms, nhưng khi dùng RL, họ còn phải chọn mức phạt cho một lần vượt ngưỡng. Nhóm em muốn kiểm tra liệu agent có thể tự điều chỉnh mức phạt đó để kỹ sư bớt phải thử tay hay không.

## Thao tác trước mặt thầy

1. **Mở [Mô phỏng](https://funxyz2.github.io/kuberl/#lab), bấm Đặt lại.** Chỉ vào Giỏ hàng 60 ms. Đây là thời gian xử lý giả định. Khi tải tăng, thời gian đợi làm p95 tăng. Mục tiêu là p95 tối đa 300 ms trong ít nhất 57 trên 60 khoảng đo. Mỗi khoảng dài 4 giây.
2. **Chỉ hai hàng trong bảng.** Cả hai học từ đầu 500 lượt, được dùng 1–4 pod. Fixed giữ λ = 1. Adaptive bắt đầu ở 1 và điều chỉnh sau mỗi lượt học. Mở Nâng cao chỉ khi muốn xem cách khởi tạo. Với seed 42, Fixed trượt 11 khoảng, Adaptive trượt 1.
3. **Đổi riêng Fixed λ thành 5.** Cả hai trượt 1 khoảng. Chỉ vào số pod-phút. Nếu kết quả độ trễ đều đạt, bên dùng ít pod-phút hơn tiết kiệm tài nguyên hơn trong mô hình. Một pod chạy 60 giây tương đương một pod-phút.
4. **Lọc 38 RPS.** Chạm biểu đồ để xem pod và độ trễ ở đỉnh tải. Bảng tổng hợp vẫn tính đủ 60 khoảng. Bỏ lọc trước khi tải CSV toàn bộ.
5. **Mở [Cluster](https://funxyz2.github.io/kuberl/#live).** Web công khai phát lại [log k6](results/0.3.3-k6.json). Muốn đo trực tiếp, [cài Helm](README.md#tự-thử-trên-máy), chọn Tăng dần, Fixed λ = 1, 4 pod, 300 ms, 5% và bấm Sinh tải & so sánh. Không mang Q-table mô phỏng sang k3d. Runner học lại cho FastAPI 50 ms rồi k6 đo lần lượt hai policy.
6. **Đọc cả kết quả bất lợi.** Trong bản ghi, hai policy chọn cùng số pod. Ở lần đầu lên 26 RPS, cả hai còn một pod. Quyết định tăng chỉ có hiệu lực ở cửa sổ tiếp theo. Ở lần đầu lên 38 RPS, cùng hai pod nhưng p95 khoảng 181 và 505 ms. Điều này khiến Fixed trượt 1/7, Adaptive trượt 2/7. Chưa xác định nguyên nhân dao động. Với 7 khoảng, chỉ cần một lần trượt là vượt 5%.

## Một vòng học diễn ra thế nào?

- **State** gồm mức tải và số pod. Trình duyệt gom mức tải theo thời gian xử lý. Runner dùng RPS đặt trước và số replica. Cả hai đều dùng mô hình giả định tải ổn định để ước lượng hậu quả của hành động.
- **Action** là giữ nguyên, thêm hoặc bớt một pod trong giới hạn. Mô hình ước lượng độ trễ khi dùng số pod mới.
- **Reward** là điểm dùng để học. Với số pod mới n, giới hạn N, hành động a, cờ vi phạm v bằng 0 hoặc 1 và mức cho phép b, điểm là `−n/N − λ(v−b) − 0,05|a|`. Q-learning cập nhật điểm dài hạn của hành động trong Q-table.
- **Adaptive** cập nhật `λ mới = clip(λ cũ + 0,5 × (tỷ lệ vi phạm − b), 0,05, 20)` sau mỗi lượt học. Ví dụ 15% vi phạm so với 5% cho phép làm λ tăng từ 1 lên 1,05. λ cuối là giá trị sau cập nhật cuối, không dùng để tính lại toàn bộ Q-table.
- **Khi đo**, policy chọn hành động có Q cao nhất. k6 không cập nhật Q-table. Runner đợi pod Ready giữa các khoảng đo. Pod-phút chỉ tính thời gian phát tải, chưa bao gồm thời gian chờ hay chi phí cloud.

## Câu thầy có thể hỏi

**Fixed bằng 5 cũng đạt, vậy cần Adaptive làm gì?** Trong ví dụ này Fixed được chọn phù hợp cũng đạt. Giả thuyết là giảm số lần tìm mức phù hợp khi đổi dịch vụ. Để kiểm chứng, phải tính cả công chọn λ ban đầu và tốc độ cập nhật, giữ cùng ngân sách học, đánh giá trên tải chưa dùng để chọn tham số.

**Điểm mới nằm ở đâu?** Nhóm em đề xuất kiểm tra cách chuyển SLO thành tín hiệu điều chỉnh một trọng số reward cho autoscaling. Chưa khẳng định cách cập nhật Lagrange là mới. Cần đối chiếu nghiên cứu trước và đo mức giảm công tinh chỉnh.

**Vì sao không dùng HPA?** Nếu chỉ cần scale theo metric, HPA là lựa chọn cần đưa vào đối chứng thực tế. So Fixed với Adaptive giúp cô lập câu hỏi về reward trong RL. Bản này chưa so hiệu quả với HPA.

**Đã tự cấu hình toàn bộ reward chưa?** Chưa. C chỉ tự chỉnh λ cho độ trễ. Chi phí pod, hệ số đổi pod và mô hình vẫn đặt trước. Tỷ lệ lỗi được báo cáo riêng.

**A và D ở đâu?** A hỗ trợ chọn workload giả lập, có tùy chọn khởi tạo Q-table từ API mẫu. D hỗ trợ đọc lại và đối chiếu số đo. Chưa tự tìm MDP và chưa ước lượng đáng tin cậy cho hành động chưa thử.

**Làm sao bảo vệ kết luận?** Chạy nhiều seed và workload, tách tập chọn tham số khỏi tập đánh giá, đảo thứ tự chạy trên cluster, đo cả lỗi, tải thực nhận và thời gian Ready. Báo cáo tỷ lệ đạt, số lần thử, pod-phút và độ bất định. Tính cả ca không đạt.

## Câu chốt

> Hôm nay em chứng minh được luồng từ mục tiêu đến học policy và đo trên Kubernetes. Điều em xin nghiên cứu trong khóa luận là liệu tự chỉnh λ có giúp giảm công thử tay mà vẫn đạt mục tiêu độ trễ với chi phí tương đương hay không.

# Ba câu hỏi nghiên cứu của KubeRL

[Quay lại bản demo](README.md)

Giả sử nhóm đã vận hành dịch vụ tìm kiếm và sắp đưa dịch vụ giỏ hàng lên Kubernetes. Hai dịch vụ có thể nhận cùng số yêu cầu mỗi giây nhưng cần số pod khác nhau. Đội vận hành muốn biết khi nào có thể giao việc co giãn giỏ hàng cho agent.

[Bản web](https://funxyz2.github.io/kuberl/) dùng một bộ mô phỏng riêng. A tái sử dụng bảng Q của dịch vụ nguồn 50 ms, học 500 lượt theo mục tiêu được chọn. C dùng cùng bảng khởi tạo cho hai cách chọn λ khi học tiếp. D đánh giá trên chuỗi tải đặt trước và tính sai số tuyệt đối trung bình trên hành động đã ghi của bản Helm. Đây là thử nghiệm với seed 42. Cần đo trên nhiều ứng dụng và nhiều seed trước khi kết luận về số tương tác tiết kiệm được.

## A · Workload Adaptation

**Cần tương tác với giỏ hàng bao nhiêu lần trước khi có một chính sách dùng được?**

So sánh học từ đầu với việc khởi tạo từ chính sách tìm kiếm rồi tinh chỉnh trên giỏ hàng. Đặt trước tiêu chí đạt về độ trễ và pod-phút. Đếm số cửa sổ tương tác thật, thời gian và số lần thất bại trước khi đạt tiêu chí trên tải kiểm tra độc lập. Báo cáo cả trường hợp chuyển kinh nghiệm làm kết quả xấu đi.

Hướng khảo sát tiếp theo gồm học từ log ngoại tuyến, ngẫu nhiên hóa điều kiện mô phỏng và meta-RL. Việc chỉ khớp đường cong độ trễ chưa chứng minh rút ngắn thời gian đưa dịch vụ mới vào vận hành.

## C · Automated Reward Configuration

**Người vận hành có thể mô tả mục tiêu mà không phải tự chọn trọng số toán học cho từng dịch vụ không?**

Ví dụ giao diện sản phẩm dự kiến dưới đây **chưa phải cấu hình Helm 0.2.0**.

```yaml
objectives:
  latency:
    p95: 300ms
  resources:
    minimize: true
  availability:
    errorRate: 0.01
```

Ý định là giảm pod-phút trong khi giữ độ trễ và tỷ lệ lỗi trong giới hạn. Cần quy định thêm cửa sổ đo và tỷ lệ cửa sổ được phép vi phạm. Giới hạn 1% yêu cầu lỗi khác với ngân sách 5% cửa sổ vượt ngưỡng p95.

Bản Helm hiện tại dùng [sloMs và budgetPercent](charts/kuberl/values.yaml). Nếu tỷ lệ vi phạm mô phỏng vượt ngân sách, agent tăng λ sau lượt học. Nếu thấp hơn, agent giảm λ. Đây là bước đầu áp dụng cách cập nhật theo nhân tử Lagrange trong RL có ràng buộc.

So sánh với λ cố định được chọn trên tập xác thực với cùng ngân sách huấn luyện. Tính cả lượt thử tốc độ điều chỉnh và λ ban đầu. Đo số cấu hình phải thử, thời gian huấn luyện, tỷ lệ đạt và pod-phút trên tải giữ lại. Nếu không cấu hình nào đạt, ghi nhận thất bại. Mở rộng sang tối ưu nhiều mục tiêu sau khi kiểm chứng phần độ trễ.

## D · Policy Evaluation Before Deployment

**Nếu lúc cao điểm hôm qua agent tăng từ một lên ba pod, độ trễ và chi phí sẽ thay đổi bao nhiêu?**

Log khi chạy một pod chỉ cho biết kết quả của một pod. Chế độ quan sát cho biết agent muốn làm gì. Cả hai đều thiếu số đo cho hành động chưa thực hiện.

Nhóm dự kiến phát lại tải lịch sử trên mô hình phản hồi của dịch vụ, rồi so dự báo với lượt chạy riêng trên cụm thử nghiệm. Chia dữ liệu theo thời gian, giữ riêng giai đoạn kiểm tra. Đo sai số dự báo p95, tỷ lệ vi phạm và pod-phút, đồng thời kiểm tra bao nhiêu kết quả thật nằm trong khoảng dự báo.

Nếu dữ liệu không bao phủ mức tải và số pod đề xuất, báo **chưa đủ bằng chứng**, chỉ ra cấu hình cần đo thêm và giữ chế độ quan sát. Chỉ cân nhắc đánh giá ngoại chính sách khi log có đủ thông tin về cách chọn hành động và độ bao phủ phù hợp. Mục tiêu là giúp người vận hành quyết định thử thêm, tiếp tục quan sát hay bật điều khiển.

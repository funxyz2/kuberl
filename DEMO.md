# Thử nghiệm C trên dịch vụ HTTP mẫu

[Xem hướng dẫn cài và chạy](README.md#tự-thử-trên-máy) · [Thiết kế nghiên cứu A, C, D](RESEARCH.md)

## Chọn đúng đối chứng

| Chế độ | Cách học | Khi chạy trên cụm |
|---|---|---|
| observe | Cập nhật λ trong mô phỏng | Giữ một pod, ghi đề xuất. Từ chart 0.2.1, Role chỉ cấp quyền đọc số replica. |
| fixed | Giữ nguyên fixedLambda | Được thêm hoặc bớt pod |
| adaptive | Cập nhật λ trong mô phỏng | Được thêm hoặc bớt pod |

So sánh observe với adaptive để minh họa tác dụng của co giãn. So sánh fixed với adaptive để nghiên cứu C. Giữ cùng giới hạn pod, thời gian xử lý và chuỗi tải. Chọn λ cố định trên dữ liệu xác thực riêng trước khi đánh giá. Bản demo dùng một seed và ba mức tải nên chưa đủ cho kết luận tổng quát.

## Đổi một tham số

Từ thư mục gốc repo, chờ lượt trước kết thúc rồi chạy ví dụ sau. Lệnh dùng chart trong repo và image đã phát hành.

```sh
helm upgrade --install demo ./charts/kuberl -n kuberl --create-namespace --reset-values --set mode=adaptive --set budgetPercent=10 --wait
kubectl -n kuberl exec deploy/demo-runner -- python -u demo.py
```

[Xem toàn bộ giá trị mặc định](charts/kuberl/values.yaml). Mỗi lần chỉ đổi một biến và ghi lại cả cấu hình lẫn kết quả.

- `sloMs` đặt ngưỡng p95 theo mili giây. `budgetPercent: 5` nghĩa là tối đa 5% cửa sổ được vượt ngưỡng. Một lỗi HTTP không tự động tương đương một cửa sổ vượt ngưỡng.
- `fixedLambda` chỉ có tác dụng trong chế độ fixed. Đổi λ có thể không làm thay đổi hành động.
- `maxPods` giới hạn số pod và cũng là mẫu số của chi phí tài nguyên trong hàm thưởng.
- `serviceMs` đổi thời gian xử lý của dịch vụ mẫu, làm Kubernetes thay pod khi nâng cấp. Việc thay pod do đổi cấu hình khác với quyết định scale của agent.

## Đọc log

Mỗi dòng là một đợt phát tải 4 giây rồi chờ phản hồi. RPS là tải đặt. p95 chỉ tính yêu cầu thành công. FAIL xuất hiện khi có lỗi hoặc p95 vượt ngưỡng. SUMMARY đếm riêng số đợt vượt ngưỡng và tổng yêu cầu lỗi. Cột proposal là đề xuất, còn READY trong kubectl cho biết số pod sẵn sàng.

[Log tuần tự 0.2.0](results/0.2.0-sequential.txt) là nguồn cho bảng ở README. [Log 0.1.0](results/0.1.0-overlapping.txt) là số liệu trong đề xuất ban đầu, hai lượt chồng thời gian. Không gộp các lượt này.

## Nếu gặp lỗi

- Kiểm tra đúng cụm bằng `kubectl config current-context`. Nếu pod chưa Ready, xem `kubectl -n kuberl get events --sort-by=.metadata.creationTimestamp`.
- Nếu lượt chạy bị ngắt, xác nhận không còn tiến trình phát tải trước khi đặt lại bằng `kubectl -n kuberl scale deploy/demo-api --replicas=1`.
- Nếu sửa [mã Python](charts/kuberl/src), cần build lại image. Lệnh helm upgrade đơn thuần vẫn dùng mã trong image đã phát hành.

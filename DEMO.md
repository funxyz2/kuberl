# Chạy phép thử reward trên k3d

[Cài Helm và mở web](README.md#cài-demo-trên-k3d) · [Thiết lập tái thực thi](REPRODUCE.md)

Chọn ngưỡng p95 và tỷ lệ cửa sổ được phép vượt. Bấm **Chạy đối chứng**, đợi cả ba lượt và tải JSON. Nút **Dừng lượt đo** có hiệu lực sau cửa sổ đang đo. Runner đưa dịch vụ mẫu về một pod khi kết thúc.

Runner chỉ lắng nghe qua port-forward cục bộ. Chart mặc định ở chế độ quan sát. Cài với `--set mode=adaptive` để cho runner quyền thay đổi replica của chính dịch vụ mẫu.

Nếu cổng bận, đổi thành `8181:8080` rồi mở [127.0.0.1:8181](http://127.0.0.1:8181/#live). Kiểm tra `kubectl -n kuberl get pods` và `kubectl -n kuberl logs deploy/demo-runner` nếu demo báo lỗi. Khi đã dừng lượt thử, dùng `helm uninstall demo -n kuberl` để gỡ.

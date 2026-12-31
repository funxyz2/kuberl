# Đo Policy trên cluster mẫu

[Cài đặt](README.md#tự-thử-trên-máy) · [Hướng dẫn web](https://funxyz2.github.io/kuberl/#guide)

Runner chỉ lắng nghe trên loopback của pod. Dùng port-forward cục bộ, không mở cổng ra Internet. Chart mặc định ở chế độ observe chỉ đọc. Hướng dẫn cài dùng mode=adaptive để cấp quyền thay đổi replica của FastAPI mẫu. Không dùng cho production.

## Cách so sánh

- Chọn Nhanh để thử kết nối, Tăng dần để quan sát scale up và scale down, hoặc Đột biến để xem phản ứng khi tải tăng mạnh.
- Mỗi lần bấm chạy tạo hai lượt tuần tự. Baseline giữ một pod. Lượt thứ hai dùng Adaptive hoặc Fixed. Muốn so sánh hai Policy, lưu CSV rồi đổi Policy, giữ các tham số còn lại.
- Runner học 500 lượt trên mô hình. RPS đặt trước và số replica yêu cầu là state. Action là tăng, giữ hoặc giảm một pod cho cửa sổ tiếp theo. Số liệu k6 không cập nhật Q-table trong lúc chạy.
- Mỗi cửa sổ phát tải 4 giây, sau đó chờ phản hồi. Runner chờ pod Ready trước khi phát tải tiếp. Biểu đồ không tính thời gian đợi rollout. p95 HTTP gồm cả yêu cầu lỗi. Lượt k6 bỏ lỡ do thiếu VU được ghi riêng.
- Chỉ giữ kết quả gần nhất trong bộ nhớ runner. Dừng có hiệu lực sau lần đo đang chạy. Khi kết thúc, runner cố gắng trả dịch vụ về một pod. Nếu bị ngắt, kiểm tra lại số pod trước khi chạy tiếp.

## Khắc phục sự cố

Kiểm tra `kubectl -n kuberl get pods` và `kubectl -n kuberl logs deploy/demo-runner`. Nếu cổng 8080 bận, đổi thành 8181:8080 rồi mở http://127.0.0.1:8181/#live. Khi nâng cấp, mở lại port-forward. Để gỡ, dừng lượt chạy, nhấn Ctrl+C rồi dùng `helm uninstall demo -n kuberl`.

[Log 0.3.0](results/0.3.0-k6.json) là lượt kiểm tra FastAPI/k6. [Log 0.2.0](results/0.2.0-sequential.txt) và [0.1.0](results/0.1.0-overlapping.txt) dùng HTTP mẫu và bộ sinh tải Python cũ. Không gộp các kết quả.

## Phát triển

Từ thư mục gốc, chạy `docker build -f charts/kuberl/src/Dockerfile -t kuberl-local:dev .`. Khi đổi web hoặc Python, build lại image và dùng tag mới. Chart không tự lấy mã từ GitHub. Thử bằng `node tests/web.cjs`, `python -m unittest discover -s tests` và `helm lint charts/kuberl`.

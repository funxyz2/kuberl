# 3.6 · Khi nào FastAPI cần pod thứ hai?

**Ở 80 RPS, p95 phía k6 giảm từ 242,98 ms với 1 pod xuống 7,32 ms với 2 pod.** Pod thứ ba cho p95 7,41 ms, gần như không đổi. Ở 10 và 40 RPS, cả 3 cấu hình đều có p95 dưới 8 ms. Đây là kiểm thử môi trường với số replica cố định trong từng lượt. Chưa có agent hay thuật toán RL tham gia.

## Kết quả đo

| RPS đặt | Pod | Request đã gửi | Lượt bị bỏ | RPS Prom | CPU/pod (%) | p95 k6 (ms) | p95 Prom (ms) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 1 | 401 | 0 | 10,00 | 14,56 | 7,60 | 9,68 |
| 10 | 2 | 401 | 0 | 9,04 | 6,87 | 7,66 | 9,66 |
| 10 | 3 | 400 | 0 | 9,96 | 5,15 | 7,82 | 9,64 |
| 40 | 1 | 1.601 | 0 | 40,00 | 55,36 | 7,45 | 9,67 |
| 40 | 2 | 1.601 | 0 | 40,04 | 28,16 | 7,44 | 9,67 |
| 40 | 3 | 1.601 | 0 | 39,60 | 18,61 | 7,42 | 9,69 |
| 80 | 1 | 3.185 | 16 | 79,56 | 99,92 | 242,98 | 187,74 |
| 80 | 2 | 3.201 | 0 | 79,80 | 53,64 | 7,32 | 9,62 |
| 80 | 3 | 3.201 | 0 | 80,40 | 36,45 | 7,41 | 9,64 |

k6 ghi nhận 15.592 request, không có HTTP request thất bại. 16 lượt bị bỏ ở mức 80 RPS với 1 pod là những lượt k6 không khởi chạy đúng lịch. Không tính chúng thành HTTP 5xx. Lượt này không đạt trọn tải đặt. RSS trung bình của process chiếm 17,64–18,16% giới hạn bộ nhớ trên toàn ma trận.

## Cách đo

- Một node k3d, FastAPI của lab (image kuberl-api:0.3), một Uvicorn worker, CPU limit 500m và RAM limit 256 MiB mỗi pod. k6 và Prometheus dùng chung node với ứng dụng.
- Giữ 1, rồi 2, rồi 3 replica. Với mỗi cấu hình, lần lượt phát 10, 40, 80 request/giây qua Service tới /work. Mỗi Job k6 chạy 40 giây, 20–60 VU, tắt tái sử dụng kết nối, timeout 3 giây. Một lần đo mỗi tổ hợp.
- k6 báo http_req_duration cho cả lượt. Python gọi observe() khoảng 35 giây sau khi pod k6 Ready. Prometheus scrape 5 giây, truy vấn cửa sổ 30 giây. RPS là tốc độ hoàn thành và CPU là trung bình process theo % giới hạn. p95 Prometheus nội suy từ histogram ở server. Hai p95 khác vị trí, cửa sổ và cách ước lượng.
- Thời gian từ trước lệnh scale đến khi Deployment báo số Ready và replicas bằng mục tiêu với generation mới là 3,28 giây (1 → 2), 3,30 giây (2 → 3) và 0,23 giây (3 → 1). Bao gồm thời gian gọi kubectl và polling. Số cuối chỉ phản ánh trạng thái Deployment, không đo lúc container cũ thoát hẳn. Image đã có trên node.

## Ý nghĩa cho thiết kế RL

1. CPU giảm khi tăng pod ngay cả khi độ trễ không cải thiện. Nếu chỉ thưởng cho CPU thấp, agent có thể dùng thừa tài nguyên. Với SLO minh họa 100 ms đo theo k6, cấu hình ít pod nhất đạt ngưỡng lần lượt là 1, 1, 2. Với ngưỡng 300 ms cả 9 lượt đều đạt về p95, kể cả lượt bỏ tải.
2. Ở 10 RPS với 2 pod, Prometheus chỉ báo 9,04 RPS. Cần lưu tải đặt, lượt bỏ và tốc độ hoàn thành riêng. RPS trend ở đây có thể chứa cả khoảng nghỉ và lượt thử trước. Không dùng 9 snapshot làm chuỗi huấn luyện.
3. Mỗi cấu hình chỉ đo một lần theo thứ tự cố định. Chưa xác định được công suất tối đa hay hiệu quả chính sách. Bước tiếp theo nên lặp lại ở 50–80 RPS, đảo thứ tự, và đo cả lúc thay đổi replica dưới tải liên tục.

## Tái lập

Dựng lab theo [README](README.md), chờ 1 pod Ready, RPS bằng 0, không chạy k6 khác hoặc HPA. Từ thư mục experiments/fastapi, chạy PowerShell bên dưới. Script dùng context k3d-kuberl01 trong ../../.local/config, thay đổi replica thật và cố gắng khôi phục về 1 khi kết thúc. Mỗi Job tự dọn sau một giờ.

```powershell
if (Test-Path matrix.json) { Move-Item matrix.json ("matrix-" + (Get-Date -Format yyyyMMddHHmmss) + ".json") }
python benchmark.py
kubectl --kubeconfig ../../.local/config get deployment kuberl-api
```

[Script](benchmark.py) · [Dữ liệu 9 lượt gồm 8 biến quan sát và số liệu k6](matrix.json)

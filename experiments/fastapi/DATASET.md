# 04 · Thu thập chuyển trạng thái khi tải thay đổi liên tục

[CSV để phân tích](episode01/transitions.csv) · [JSONL gốc](episode01/transitions.jsonl) · [Tổng hợp k6](episode01/k6.json)


## Kết quả episode 01

**20/20 transition hợp lệ, 34.800 request trong 10 phút ra quyết định.** Tính cả khởi động và phần đuôi, k6 ghi 35.849 request, không có HTTP failure hay dropped iteration. Đây là một lượt thu thập bằng lịch định trước, chưa phải kết quả huấn luyện.

- 5 lần tăng, 5 lần giảm, 10 lần giữ. Cả 20 lần quan sát cuối bước đều có Ready bằng Desired. Độ lệch đầu bước 0,340–0,746 giây. Không cần thử lại quan sát. Tổng thời gian thực thi step là 600,375 giây.
- Bước 3, một pod dùng khoảng 95% CPU. Bước 4 tăng lên hai pod khi tải tăng từ 80 lên 90 RPS. p95 phía k6 đạt 60,77 ms, trong khi Prometheus ước lượng 9,64 ms. Hai cửa sổ khác thời điểm và vị trí đo, có thể chịu ảnh hưởng của quá trình đổi pod. Chưa đủ bằng chứng để quy chênh lệch cho một nguyên nhân cụ thể.
- Ví dụ nếu chọn SLO 50 ms, k6 báo vượt 1/20 cửa sổ còn Prometheus báo 0/20. Với 100 ms cả hai đều báo 0/20. Cần xác định rõ nguồn đo trước khi thiết kế reward. Nên kiểm tra tiếp với nhiều episode và thu độ trễ phía client theo mốc đồng bộ.
- Bước 10 có tải trung bình cao nhất (107,50 RPS theo k6) và p95 7,36 ms khi giữ 3 pod. Không suy ra 3 pod là tối ưu vì chưa chạy đối chứng cùng tải ở các số replica khác.
- Bộ dữ liệu nhỏ này phù hợp kiểm tra luồng và thử tính reward. Các bước có chung trạng thái liền kề nên không chia ngẫu nhiên từng dòng làm train/test. Nên giữ riêng toàn bộ episode kiểm thử.

| Bước | RPS mục tiêu | Action | Ready trước → sau | RPS k6 | RPS Prom | CPU/pod % | p95 k6 ms | p95 Prom ms |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 15 → 35 | -1 | 2 → 1 | 25.00 | 26.88 | 38.00 | 7.55 | 9.69 |
| 2 | 35 → 60 | +0 | 1 → 1 | 47.50 | 49.84 | 67.28 | 7.39 | 9.63 |
| 3 | 60 → 80 | +0 | 1 → 1 | 70.00 | 71.84 | 94.96 | 38.52 | 26.83 |
| 4 | 80 → 90 | +1 | 1 → 2 | 85.00 | 72.10 | 48.38 | 60.77 | 9.64 |
| 5 | 90 → 65 | +0 | 2 → 2 | 77.50 | 76.32 | 51.60 | 7.41 | 9.66 |
| 6 | 65 → 35 | +1 | 2 → 3 | 50.00 | 41.47 | 19.43 | 7.41 | 9.67 |
| 7 | 35 → 15 | -1 | 3 → 2 | 25.00 | 23.84 | 17.28 | 7.55 | 9.69 |
| 8 | 15 → 55 | +0 | 2 → 2 | 35.00 | 37.48 | 26.40 | 7.56 | 9.68 |
| 9 | 55 → 95 | +1 | 2 → 3 | 75.00 | 69.29 | 31.76 | 7.37 | 9.66 |
| 10 | 95 → 120 | +0 | 3 → 3 | 107.50 | 108.64 | 48.91 | 7.36 | 9.65 |
| 11 | 120 → 85 | -1 | 3 → 2 | 102.50 | 100.04 | 66.92 | 7.83 | 9.71 |
| 12 | 85 → 45 | +0 | 2 → 2 | 65.00 | 62.88 | 43.52 | 7.47 | 9.67 |
| 13 | 45 → 20 | -1 | 2 → 1 | 32.50 | 30.16 | 42.88 | 7.66 | 9.69 |
| 14 | 20 → 45 | +0 | 1 → 1 | 32.50 | 34.84 | 48.88 | 7.55 | 9.68 |
| 15 | 45 → 75 | +0 | 1 → 1 | 60.00 | 62.80 | 84.88 | 7.43 | 9.69 |
| 16 | 75 → 85 | +1 | 1 → 2 | 80.00 | 66.87 | 45.24 | 7.98 | 9.67 |
| 17 | 85 → 60 | +0 | 2 → 2 | 72.50 | 70.56 | 48.44 | 7.47 | 9.67 |
| 18 | 60 → 30 | +1 | 2 → 3 | 45.00 | 35.65 | 17.06 | 7.63 | 9.70 |
| 19 | 30 → 50 | -1 | 3 → 2 | 40.00 | 41.48 | 29.40 | 7.57 | 9.68 |
| 20 | 50 → 15 | +0 | 2 → 2 | 32.50 | 30.00 | 21.36 | 7.51 | 9.68 |

## Thí nghiệm

- Một episode trên k3d kuberl01. FastAPI (image kuberl-api:0.3) chạy một worker, giới hạn 500m CPU và 256 MiB RAM mỗi pod. Bắt đầu với 2 replica. Không có HPA. k6, Prometheus và ứng dụng dùng chung node.
- k6 phát tải liên tục bằng ramping-arrival-rate. Khởi động 60 giây ở 15 RPS, tiếp theo 20 đoạn tuyến tính dài 30 giây trong khoảng 15–120 RPS, cuối cùng duy trì 15 RPS thêm 10 giây. Mỗi lượt gọi GET /work, timeout 3 giây, không tái sử dụng kết nối, 40–100 VU.
- Lịch action cố định trong [collect.py](collect.py) để thử tăng, giữ và giảm pod ở các mức tải khác nhau. Các bước không độc lập. Không dùng chênh lệch p95 giữa hai bước để kết luận quan hệ nhân quả khi tải cũng thay đổi.
- [traffic.js](traffic.js) gom request theo thời điểm bắt đầu trong đồng hồ k6. p95 k6 là http_req_duration trong từng cửa sổ 30 giây. Prometheus dùng histogram phía server với scrape 5 giây và cửa sổ trượt 30 giây khi đọc trạng thái. Thời gian đo không trùng tuyệt đối. RPS Prom là tốc độ hoàn thành ước lượng, có thể thiếu mẫu sau khi scale.

## Đọc một dòng dữ liệu

- state là quan sát trước khi ra quyết định. action thuộc {-1, 0, 1} thay đổi Desired. next_state là quan sát sau khoảng 30 giây. Xem [8 trường và 6 đầu vào dự kiến](ARCHITECTURE.md).
- utc là lúc Python bắt đầu bước. offset_s là độ lệch so với mốc k6 danh nghĩa, duration_s gồm cả thời gian đọc lại, retries đếm lần thử lại quan sát. Không gửi lại action khi đọc lỗi.
- start_rps và end_rps là mục tiêu k6 ở hai đầu cửa sổ. k6_requests, k6_failed và k6_p95_ms là số đo phía client trong cửa sổ. Không đưa mục tiêu tương lai, kết quả k6 hay next_state vào feature chọn action.
- reward để null (CSV để trống) để tính sau ở bước 05. terminated luôn false, truncated chỉ true tại bước 20 vì hết thời lượng. Không nối dòng cuối với episode sau.

## Tái lập

Từ thư mục experiments/fastapi, dùng Python 3.11+. Kiểm tra và xuất lại CSV của lượt đã lưu mà không cần cluster:

```powershell
python -B export_episode.py
```

Để chạy lại trên cluster, dựng lab theo [README](README.md). Đảm bảo 1 replica Ready, RPS bằng 0, không có Job tải đang chạy, HPA hoặc người khác thay đổi Deployment. Dùng bản sao repo riêng cho mỗi lần chạy để giữ nguyên dữ liệu gốc.

```powershell
Rename-Item episode01 episode01-reference
python -B -u collect.py
python -B export_episode.py
kubectl --kubeconfig ../../.local/config get deploy kuberl-api
```

Script từ chối ghi đè thư mục đã có dữ liệu. Khi kết thúc, kiểm tra Deployment đã về 1 replica. Nếu bị ngắt, kiểm tra Job và Deployment trước khi chạy lại.

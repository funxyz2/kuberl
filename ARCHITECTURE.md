# Giao diện môi trường

## Phạm vi

Một instance KubernetesEnv quản lý lịch quyết định cho một episode. Python chạy ngoài cluster, dùng kubectl với context k3d-kuberl01, namespace default. Chỉ Deployment kuberl-api được scale. FastAPI đóng vai trò workload khách hàng.

## Dữ liệu quan sát

| State | Cách đo | Đầu vào agent dự kiến |
|---|---|---|
| rps | Số request xử lý xong mỗi giây trong cửa sổ 30s | Có |
| rps_trend | RPS hiện tại trừ RPS cửa sổ 30s trước | Có |
| cpu_utilization | CPU process theo % limit, trung bình các pod | Có |
| memory_utilization | RSS process theo % limit | Không |
| ready_replicas | Snapshot status.readyReplicas | Có |
| desired_replicas | Snapshot spec.replicas | Có |
| p95_latency | Histogram /work phía server, ms | Có |
| error_rate | Tỷ lệ lỗi 5xx hoặc exception trên /work, 0–1 | Không |

Nguồn CPU và RAM giả định một worker, CPU limit theo m và RAM theo Mi. Snapshot Kubernetes và Prometheus không đồng thời tuyệt đối. Khi thiếu feature, training_features() trả None. Khi không có request, p95 và error_rate không xác định.

## Một bước

1. Đọc state bằng observe(). Agent chọn một số nguyên trong valid_actions(desired_replicas).
2. step(action) đọc lại Desired. Giới hạn 1–5 pod. Action −1 hoặc +1 gửi lệnh scale với điều kiện current-replicas. Action 0 không ghi. Không đợi Ready.
3. Dùng đồng hồ monotonic để chờ mốc 30 giây tiếp theo, rồi gọi observe(). Nếu đọc lỗi, kiểm tra lại Deployment trước khi quyết định. Không tự động gửi lại action.
4. Kết quả là State. Chưa có reward, reset hoặc điều kiện kết thúc tự động. Đây chưa phải Gymnasium Env.

## Mục tiêu nghiên cứu tiếp theo

Người vận hành khai báo ngưỡng p95 và tỷ lệ cửa sổ được phép vượt. So sánh trọng số phạt cố định với trọng số tự điều chỉnh trên cùng tải. Đánh giá tỷ lệ đạt mục tiêu rồi so pod-phút. Trước khi học, cần đo thời gian Ready, kiểm tra sai số khi đổi replica và lưu transition có timestamp.

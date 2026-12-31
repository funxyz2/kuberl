# Bước 01 — một pod FastAPI

Mở PowerShell tại thư mục gốc repo. Cluster đã được tạo, chỉ cần kiểm tra và mở cổng tạm thời.

```powershell
kubectl --kubeconfig .local/config get nodes
kubectl --kubeconfig .local/config get pods,svc
kubectl --kubeconfig .local/config port-forward service/kuberl-api 18080:80
```

Mở http://127.0.0.1:18080/docs để thử GET /health và GET /work. Ctrl+C đóng cổng nhưng pod vẫn chạy. Port-forward chỉ chọn một pod, không dùng để benchmark phân tải nhiều replica.

Tạm dừng và bật lại lab khi cần bằng hai lệnh riêng:

```powershell
.\.local\k3d.exe cluster stop kuberl01
.\.local\k3d.exe cluster start kuberl01
```

## Công thức dựng lại từ đầu

Chỉ chạy nếu chưa có cluster. Dùng Docker Desktop Linux, kubectl và k3d v5.9.0 Windows amd64 trong .local. Không chia sẻ .local/config vì chứa thông tin xác thực quản trị.

```powershell
.\.local\k3d.exe cluster create kuberl01 --servers 1 --agents 0 --api-port 127.0.0.1:16551 --no-lb --k3s-arg '--disable=traefik@server:0' --kubeconfig-update-default=false --kubeconfig-switch-context=false --timeout 180s
.\.local\k3d.exe kubeconfig get kuberl01 | Set-Content -Encoding ascii .local/config
docker build -t kuberl-api:0.3 ./app
.\.local\k3d.exe image import kuberl-api:0.3 -c kuberl01
kubectl --kubeconfig .local/config apply -f k8s.yaml
kubectl --kubeconfig .local/config rollout status deployment/kuberl-api
```

Sau khi sửa app, tăng tag ở lệnh build, import và k8s.yaml rồi chạy lại bốn lệnh cuối. Docker Desktop và containerd của K3s dùng kho image riêng.

## Bước 02 — đo tải thật

Trong PowerShell tại thư mục gốc repo, dùng kubeconfig riêng cho phiên này. Prometheus đã chạy. Nếu dựng lại lab, chạy kubectl --kubeconfig .local/config apply -f monitoring.yaml và đợi deployment/lab-prom sẵn sàng trước khi thử tải.

```powershell
$env:KUBECONFIG = "$PWD\.local\config"
kubectl port-forward deployment/lab-prom 19090:9090
```

Giữ terminal này mở. Vào http://127.0.0.1:19090/query, chọn Graph và xem 5 phút gần nhất. Chạy từng truy vấn riêng.

```promql
up{job="api"}
sum(rate(work_duration_seconds_count[30s]))
1000 * histogram_quantile(0.95, sum by (le) (rate(work_duration_seconds_bucket[30s])))
```

Để tạo một lượt mới, dùng terminal thứ hai trong thư mục gốc repo. Mỗi lần create tạo một Job mới, đợi lượt trước xong để tránh cộng dồn tải.

```powershell
$env:KUBECONFIG = "$PWD\.local\config"
$job = kubectl create -f load.yaml -o name
kubectl logs -f $job --pod-running-timeout=120s
```

k6 gửi 10 request/giây trong 60 giây. Xem khoảng giữa lượt chạy khi cửa sổ 30 giây đã đầy. RPS đo số lần server xử lý xong mỗi giây. P95 nội suy từ histogram phía server, không gồm đầy đủ độ trễ mạng. Khi hết tải, RPS về 0 và p95 không xác định. Job tự xóa sau một giờ. Prometheus lưu tạm tối đa khoảng 6 giờ, dữ liệu có thể mất khi thay pod. Không dùng làm nơi lưu dataset dài hạn.

## 3.4 — observe()

Chạy python observe.py trong thư mục gốc repo. Python gọi kubectl qua .local/config, không cần port-forward. Tạo tải theo bước 02 rồi đọc trong giây 35–55. Đợi ít nhất 60 giây sau rollout để lịch sử có hai cửa sổ. Khi chạy episode cần warm-up 60 giây có tải trước bước đầu tiên.

State gồm RPS hoàn thành, chênh RPS so với cửa sổ trước, CPU và RSS của process so với limit (% trung bình giữa các pod), Ready và Desired (pod), p95 (ms), tỷ lệ 5xx và exception (0–1). Không thấy lỗi trước khi request tới FastAPI. Nếu p95 không xác định, training_features() trả None để bỏ qua mẫu. Nếu Prometheus phát hiện target lỗi, observer báo lỗi thay vì dùng dữ liệu thiếu. Có thể gặp lúc thay pod. Đợi DNS cập nhật rồi đọc lại.

## 3.5 — step(action)

Trong thư mục gốc repo, chạy python -m unittest -v test_environment để test bằng mock (Python 3.11+). Đoạn sau thay đổi replica thật. Chỉ chạy khi kuberl-api bắt đầu ở 1 pod, không có autoscaler khác. Để đủ thời gian quan sát, tạo một Job thử thay cho Job 60 giây ở bước 02:

```powershell
$env:KUBECONFIG = "$PWD\.local\config"
(Get-Content load.yaml -Raw).Replace("duration:'60s'","duration:'190s'") | kubectl create -f -
```

Sau khi k6 chạy có tải ít nhất 60 giây, chạy đoạn sau bằng Python:

```python
from environment import KubernetesEnv, valid_actions
from observe import observe

env = KubernetesEnv()
state = observe()
assert state.desired_replicas == 1
for action in (1, 0, -1):
    assert action in valid_actions(state.desired_replicas)
    state = env.step(action)
    print(state)
```

Giữ cùng env cho các bước liên tiếp, tạo env mới khi bắt đầu episode mới. Không đợi Ready. Nếu lỗi sau lệnh scale, kiểm tra desired bằng kubectl --kubeconfig .local/config get deployment kuberl-api -o yaml và chỉ đọc lại observe() trước khi quyết định tiếp. Không tự động lặp action. Khi thay pod, Prometheus có thể tạm thiếu mẫu hoặc còn target cũ. Không dùng RPS hoàn thành làm ground truth của tải đến.


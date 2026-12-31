# Lab thu thập dữ liệu FastAPI

Đây là thí nghiệm độc lập phục vụ nghiên cứu A và D. Các hành động được lập trình trước, không do agent chọn. Để chạy Q-learning, xem [demo Helm](../../README.md).

Chạy mọi lệnh trong thư mục này. Thư mục cấu hình riêng vẫn nằm tại gốc repo và không đưa lên Git.

```sh
cd experiments/fastapi
```

[Ma trận tải và replica](EXPERIMENTS.md) · [Dữ liệu chuyển trạng thái](DATASET.md) · [CSV](episode01/transitions.csv)

## Kiến trúc

```mermaid
flowchart LR
  subgraph Host[Python]
    Policy[Kịch bản cố định] -->|action| Env[environment.py]
    Env --> Obs[observe.py]
    Obs -->|State| Policy
  end
  subgraph K3s[k3d kuberl01]
    API[Kubernetes API] -->|replicas| App[FastAPI pods]
    Load[k6 Job] --> Service --> App
    Prom[Prometheus] -->|scrape 5s| App
  end
  Env -->|scale| API
  Obs -->|Ready và Desired| API
  Obs -->|PromQL qua API proxy| Prom
```

[Thiết kế môi trường và giao diện agent](ARCHITECTURE.md) · [Hướng dẫn lab và PromQL](LAB.md)

## Chạy kiểm thử không cần cluster

Python 3.11 trở lên, chỉ dùng thư viện chuẩn cho phần điều khiển.

```powershell
python -m unittest -v test_environment
```

## Dựng lab trên Windows

Cần Docker Desktop chạy Linux containers, kubectl và [k3d v5.9.0](https://github.com/k3d-io/k3d/releases/tag/v5.9.0). Mở PowerShell tại thư mục experiments/fastapi. Đặt k3d-windows-amd64.exe đã kiểm tra checksum vào ../../.local với tên k3d.exe. Chỉ tạo cluster nếu chưa có kuberl01.

```powershell
New-Item -ItemType Directory -Force ../../.local
# Đặt k3d.exe vào ../../.local trước khi chạy tiếp
../../.local/k3d.exe cluster create kuberl01 --servers 1 --agents 0 --api-port 127.0.0.1:16551 --no-lb --k3s-arg '--disable=traefik@server:0' --kubeconfig-update-default=false --kubeconfig-switch-context=false
../../.local/k3d.exe kubeconfig get kuberl01 | Set-Content -Encoding ascii ../../.local/config
$env:KUBECONFIG = "$PWD/../../.local/config"
docker build -t kuberl-api:0.3 ./app
../../.local/k3d.exe image import kuberl-api:0.3 -c kuberl01
kubectl apply -f k8s.yaml -f monitoring.yaml
kubectl rollout status deployment/kuberl-api
kubectl rollout status deployment/lab-prom
```

## Demo 3 bước

Chỉ chạy trên lab với 1 replica ban đầu và không có controller khác ghi replicas. Trong cùng terminal, tạo tải 10 RPS trong 190 giây.

```powershell
(Get-Content load.yaml -Raw).Replace("duration:'60s'","duration:'190s'") | kubectl create -f -
kubectl get pods
```

Sau khi pod k6 chạy có tải 60 giây, chạy ngay hai lệnh sau. Demo thay đổi replica thật theo thứ tự 1 → 2 → 2 → 1. Nếu bị gián đoạn, kiểm tra lại Deployment trước khi chạy tiếp.

```powershell
python observe.py
python scripted_steps.py
```

## Một lần chạy trên lab

| Giây | Action | Ready | RPS hoàn thành | CPU trung bình | p95 server |
|---:|---:|---:|---:|---:|---:|
| 0 | Khởi đầu | 1 | 10,00 | 24,88% | 14,46 ms |
| 30,52 | +1 | 2 | 8,54 | 10,87% | 14,46 ms |
| 60,66 | 0 | 2 | 10,00 | 12,84% | 14,41 ms |
| 90,44 | −1 | 1 | 10,00 | 25,92% | 14,72 ms |

Ở mức tải này, tăng replica làm giảm CPU trung bình mỗi pod nhưng p95 thay đổi rất ít. Kết quả chỉ kiểm chứng luồng điều khiển. RPS hoàn thành có thể bị ước lượng thiếu khi pod mới xuất hiện. Cần đối chiếu với tải đến từ k6 trước khi dùng dữ liệu huấn luyện.

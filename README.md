# KubeRL · Khi lượng truy cập tăng, cần thêm bao nhiêu pod?

Khi cửa hàng mở đợt giảm giá, khách có thể phải chờ hơn một giây cho mỗi phản hồi. Thêm pod giúp chia tải, nhưng khi đợt cao điểm qua đi, bạn còn cần bao nhiêu pod?

**KubeRL cho bạn so sánh hai cách vận hành trên laptop.** Gửi cùng một đợt truy cập đến dịch vụ mẫu, lần đầu giữ một bản chạy (pod), lần sau để KubeRL tự tăng rồi giảm số pod. Bạn thấy ngay khách phải chờ bao lâu và có bao nhiêu yêu cầu thất bại.

| Khi chạy trên k3d | Giữ 1 pod | Cho KubeRL điều chỉnh |
|---|---:|---:|
| Độ trễ p95 khi có 26 yêu cầu/giây, sau khi tăng công suất | 1.243–1.247 ms | **114–135 ms** |
| Yêu cầu lỗi trong cả lượt | 178 | **0** |
| Đợt vượt 300 ms | 7/11 | **1/11** |

*p95 bằng 135 ms nghĩa là 95% yêu cầu thành công nhận phản hồi trong 135 ms hoặc nhanh hơn. [Hai lượt đo mẫu](k3d-results.txt) chạy chồng thời gian trên một cụm. Kết quả tùy máy. Chưa có kết luận về chi phí hay ưu thế so với HPA.*

## Tự thử trên máy

Cần [Docker](https://www.docker.com/products/docker-desktop/) đang chạy, [k3d](https://k3d.io/), [kubectl](https://kubernetes.io/docs/tasks/tools/) và [Helm](https://helm.sh/docs/intro/install/). Demo có sẵn ứng dụng và bộ sinh tải, không cần tài khoản cloud.

Tải [ZIP của dự án](https://github.com/funxyz2/kuberl/archive/refs/heads/main.zip), giải nén và mở terminal trong thư mục chứa `charts`. Nếu dùng Git, chạy hai lệnh sau thay cho tải ZIP.

```sh
git clone https://github.com/funxyz2/kuberl.git
cd kuberl
```

### 1 · Tạo cụm riêng

```sh
k3d cluster create kuberl-mvp --no-lb --api-port 127.0.0.1:16552
```

Nếu đã tạo cụm này, bỏ qua lệnh trên. Kiểm tra cả hai terminal đều hiện **k3d-kuberl-mvp** trước khi tiếp tục.

```sh
kubectl config current-context
```

### 2 · Chạy đối chứng với một pod

Cài ở chế độ quan sát. KubeRL chỉ đề xuất số pod.

```sh
helm upgrade --install demo ./charts/kuberl -n kuberl --create-namespace --set mode=observe --wait
```

Ở **terminal 1**, theo dõi cột READY. Giữ cửa sổ này mở.

```sh
kubectl -n kuberl get deploy demo-api -w
```

Ở **terminal 2**, chạy lệnh sinh tải. Chờ khoảng 1–2 phút và ghi lại dòng `SUMMARY`.

```sh
kubectl -n kuberl exec deploy/demo-runner -- python -u demo.py
```

### 3 · Bật KubeRL và chạy lại

Trong terminal 2, cho phép KubeRL điều chỉnh số pod của dịch vụ mẫu.

```sh
helm upgrade demo ./charts/kuberl -n kuberl --set mode=adaptive --wait
```

Phát lại đúng chuỗi tải **6 → 26 → 38 → 6 yêu cầu/giây**.

```sh
kubectl -n kuberl exec deploy/demo-runner -- python -u demo.py
```

**Xem điều gì thay đổi?** Ở terminal 1, số pod sẵn sàng có thể tăng từ 1 lên 3 rồi về 1. Ở terminal 2, so sánh hai dòng `SUMMARY`. Số đợt vượt 300 ms và số lỗi càng thấp càng tốt. Đừng bỏ qua đợt đầu khi tải tăng, vì pod mới cần thời gian khởi động.

## Bên trong KubeRL

![Runner phát tải qua Service và dùng chính sách Q-learning để thay đổi số pod qua Kubernetes API](architecture.png)

KubeRL học trước trên mô hình mô phỏng. Khi chạy thử, chính sách dùng mức tải do bộ sinh tải đặt và số pod yêu cầu để quyết định. Độ trễ đo từ HTTP thật dùng để đánh giá. Demo chưa tự theo dõi ứng dụng bên ngoài.

[Đổi cấu hình, thử λ cố định và xử lý lỗi](DEMO.md) · [Mã nguồn](charts/kuberl/src) · [Lab FastAPI và Prometheus](FASTAPI.md)

## Dọn dẹp

Chờ lượt chạy kết thúc, bấm Ctrl+C ở terminal theo dõi rồi gỡ ứng dụng.

```sh
helm uninstall demo -n kuberl
```

Nếu cụm chỉ dùng cho demo và không còn dữ liệu cần giữ, xóa cả cụm để giải phóng tài nguyên.

```sh
k3d cluster delete kuberl-mvp
```

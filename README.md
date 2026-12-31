# KubeRL · Khi lượng truy cập tăng, cần thêm bao nhiêu pod?

Khi cửa hàng mở đợt giảm giá, khách có thể phải chờ hơn một giây cho mỗi phản hồi. Thêm pod giúp chia tải, nhưng khi đợt cao điểm qua đi, bạn còn cần bao nhiêu pod?

**KubeRL cho bạn so sánh hai cách vận hành trên laptop.** Gửi cùng một đợt truy cập đến dịch vụ mẫu, lần đầu giữ một bản chạy (pod), lần sau để KubeRL tự tăng rồi giảm số pod. Bạn thấy ngay khách phải chờ bao lâu và có bao nhiêu yêu cầu thất bại.

| Khi chạy trên k3d | Giữ 1 pod | Cho KubeRL điều chỉnh |
|---|---:|---:|
| p95 ở 26 yêu cầu/giây, hai đợt cuối | 1.252–1.257 ms | **89–114 ms** |
| Yêu cầu lỗi trong cả lượt | 182 | **0** |
| Đợt vượt 300 ms | 7/11 | **2/11** |

*p95 bằng 135 ms nghĩa là 95% yêu cầu thành công nhận phản hồi trong 135 ms hoặc nhanh hơn. [Hai lượt đo mẫu](k3d-0.2.0.txt) chạy lần lượt trên cùng cụm với bản 0.2.0. Kết quả tùy máy. Chưa có kết luận về chi phí hay ưu thế so với HPA.*

## Tự thử trên máy

Cần [Docker](https://www.docker.com/products/docker-desktop/) đang chạy, [k3d](https://k3d.io/), [kubectl](https://kubernetes.io/docs/tasks/tools/) và [Helm](https://helm.sh/docs/intro/install/). Demo có sẵn ứng dụng và bộ sinh tải. Helm tải trực tiếp từ Docker Hub, không cần clone repo hay có tài khoản cloud.

[Helm chart 0.2.0](https://hub.docker.com/r/funxyz2/kuberl) · [Image cho AMD64 và ARM64](https://hub.docker.com/r/funxyz2/kuberl-demo)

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
helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.2.0 -n kuberl --create-namespace --set mode=observe --wait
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
helm upgrade demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.2.0 -n kuberl --set mode=adaptive --wait
```

Phát lại đúng chuỗi tải **6 → 26 → 38 → 6 yêu cầu/giây**.

```sh
kubectl -n kuberl exec deploy/demo-runner -- python -u demo.py
```

**Xem điều gì thay đổi?** Ở terminal 1, số pod sẵn sàng có thể tăng từ 1 lên 3 rồi về 1. Ở terminal 2, so sánh hai dòng `SUMMARY`. Ví dụ, `p95 > 300ms: 2/11 | errors: 0` nghĩa là hai đợt chậm và không có yêu cầu lỗi. Số đợt vượt 300 ms và số lỗi càng thấp càng tốt. Đừng bỏ qua đợt đầu khi tải tăng, vì pod mới cần thời gian khởi động.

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

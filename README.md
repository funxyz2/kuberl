# KubeRL · Có nên bật tự động co giãn cho dịch vụ mới?

**[Mở ứng dụng web →](https://funxyz2.github.io/kuberl/)** &nbsp; · &nbsp; [Tải mã nguồn để mở offline](https://github.com/funxyz2/kuberl/archive/refs/heads/main.zip)

Hãy thử làm người vận hành một giỏ hàng trước giờ mở bán. Bạn muốn khách ít phải chờ và tránh duy trì quá nhiều pod lúc vắng khách. KubeRL giúp bạn so sánh các lựa chọn trước khi cho phép hệ thống tự quyết định số pod.

## Thử trong một phút

1. **A · Dùng lại kinh nghiệm từ dịch vụ cũ.** Chọn **Giỏ hàng** và giữ 60 lượt học. Bật đường **Tự chỉnh · từ đầu** để so với **Tự chỉnh · học tiếp**. Cả hai có cùng thời gian xử lý và số lượt học trên dịch vụ mới. Chỉ nhánh học tiếp được dùng bảng quyết định đã học trên API mẫu.
2. **C · Đặt mục tiêu.** Chọn p95 tối đa 300 ms và cho phép 5% số đợt vượt ngưỡng. Agent tăng hoặc giảm mức phạt trong lúc học. Thử hạ ngân sách xuống 0% và xem kết quả có đổi không.
3. **D · Quyết định dựa trên kết quả.** Xem chính sách nào đạt mục tiêu trên toàn chuỗi, sau đó so pod-phút giữa các phương án đạt. Lọc theo mức tải để tìm lúc chậm. Nếu chưa có phương án đạt, hãy thử lại trước khi triển khai.

Mỗi thay đổi cập nhật ngay biểu đồ. Bạn có thể tải CSV hoặc mở tab **Kết quả k3d** để xem hai lượt đo thật đã lưu. Nếu đã tải ZIP, giải nén rồi mở `docs/index.html`.

**Phạm vi thử nghiệm.** Web chạy mô phỏng ngay trong trình duyệt. A chuyển bảng Q giữa các dịch vụ giả lập có tốc độ khác nhau. C tự chỉnh mức phạt độ trễ, chưa tối ưu tỷ lệ lỗi. D phát lại chuỗi tải và kiểm tra sai số mô hình trên log có sẵn. Web không điều khiển cluster và không dự báo chính xác mọi ứng dụng. [Câu hỏi nghiên cứu và cách kiểm chứng](RESEARCH.md)

## Kết quả đo trên Kubernetes

Bản Helm chạy một thử nghiệm riêng với API mẫu. Tab k3d hiển thị log của thử nghiệm này. Các thay đổi trên web không làm thay đổi số đo đã ghi.

| Khi chạy trên k3d | Giữ 1 pod | Cho KubeRL điều chỉnh |
|---|---:|---:|
| p95 ở 26 yêu cầu/giây, hai đợt cuối | 1.252–1.257 ms | **89–114 ms** |
| Yêu cầu lỗi trong cả lượt | 182 | **0** |
| Đợt vượt 300 ms | 7/11 | **2/11** |

*p95 bằng 114 ms nghĩa là 95% yêu cầu thành công nhận phản hồi trong 114 ms hoặc nhanh hơn. [Hai lượt đo mẫu](results/0.2.0-sequential.txt) chạy lần lượt trên cùng cụm với bản 0.2.0. Hai đợt vượt ngưỡng trên 11 đợt vẫn cao hơn ngân sách 5%. So sánh này minh họa tác động của việc cho phép tăng pod. Để đánh giá riêng C, cần so với agent cũng được phép tăng pod nhưng dùng mức phạt cố định.*

## Tự thử trên máy

<details><summary>Chạy lại trên Kubernetes bằng Helm (nâng cao)</summary>


Cần [Docker](https://www.docker.com/products/docker-desktop/) đang chạy, [k3d](https://k3d.io/), [kubectl](https://kubernetes.io/docs/tasks/tools/) và [Helm](https://helm.sh/docs/intro/install/). Demo có sẵn ứng dụng và bộ sinh tải. Helm tải trực tiếp từ Docker Hub, không cần clone repo hay có tài khoản cloud.

[Helm chart 0.2.1](https://hub.docker.com/r/funxyz2/kuberl) · [Image 0.2.0 cho AMD64 và ARM64](https://hub.docker.com/r/funxyz2/kuberl-demo)

### 1 · Tạo cụm riêng

```sh
k3d cluster create kuberl-mvp --no-lb --api-port 127.0.0.1:16552
```

Nếu đã tạo cụm này, bỏ qua lệnh trên. Kiểm tra cả hai terminal đều hiện **k3d-kuberl-mvp** trước khi tiếp tục.

```sh
kubectl config current-context
```

### 2 · Chạy đối chứng với một pod

Chart 0.2.1 mặc định chỉ quan sát. Runner được đọc số pod và ghi đề xuất, không được phép thay đổi số pod.

```sh
helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.2.1 -n kuberl --create-namespace --set mode=observe --wait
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
helm upgrade demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.2.1 -n kuberl --set mode=adaptive --wait
```

Phát lại đúng chuỗi tải **6 → 26 → 38 → 6 yêu cầu/giây**.

```sh
kubectl -n kuberl exec deploy/demo-runner -- python -u demo.py
```

**Xem điều gì thay đổi?** Ở terminal 1, số pod sẵn sàng có thể tăng từ 1 lên 3 rồi về 1. Ở terminal 2, so sánh hai dòng `SUMMARY`. Ví dụ, `p95 > 300ms: 2/11 | errors: 0` nghĩa là hai đợt chậm và không có yêu cầu lỗi. Số đợt vượt 300 ms và số lỗi càng thấp càng tốt. Đừng bỏ qua đợt đầu khi tải tăng, vì pod mới cần thời gian khởi động.

### 4 · Kiểm tra riêng phần C (tùy chọn)

Giữ nguyên chuỗi tải và quyền điều khiển. Lần này, đặt mức phạt λ bằng 1 trong suốt quá trình học.

```sh
helm upgrade demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.2.1 -n kuberl --set mode=fixed --set fixedLambda=1 --wait
```

```sh
kubectl -n kuberl exec deploy/demo-runner -- python -u demo.py
```

So sánh dòng `trained lambda`, số pod đề xuất và `SUMMARY` với bước 3. Hai mức phạt khác nhau vẫn có thể dẫn đến cùng quyết định. Một lượt chạy chưa cho biết phương pháp nào ít tốn công tinh chỉnh hơn.



### Bên trong bản Helm

![Runner phát tải qua Service và dùng chính sách Q-learning để thay đổi số pod qua Kubernetes API](architecture.png)

KubeRL học trước trên mô hình mô phỏng. Khi chạy thử, chính sách dùng mức tải do bộ sinh tải đặt và số pod yêu cầu để quyết định. Độ trễ đo từ HTTP thật dùng để đánh giá. Demo chưa tự theo dõi ứng dụng bên ngoài.

[Cấu hình và xử lý lỗi](DEMO.md) · [Mã nguồn](charts/kuberl/src) · [Lab FastAPI và Prometheus](experiments/fastapi/README.md)

### Dọn dẹp cụm thử nghiệm

Chờ lượt chạy kết thúc, bấm Ctrl+C ở terminal theo dõi rồi gỡ ứng dụng.

```sh
helm uninstall demo -n kuberl
```

Nếu cụm chỉ dùng cho demo và không còn dữ liệu cần giữ, xóa cả cụm để giải phóng tài nguyên.

```sh
k3d cluster delete kuberl-mvp
```

</details>

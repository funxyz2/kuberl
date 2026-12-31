# KubeRL · Từ mục tiêu dịch vụ đến quyết định bật autoscaling

Đội vận hành muốn 95% yêu cầu phản hồi trong 300 ms và muốn giảm tài nguyên khi hết giờ cao điểm. Khi áp dụng học tăng cường (RL) cho một API mới, họ còn phải trả lời ba câu hỏi. **Cần bao nhiêu dữ liệu? Phải chỉnh những gì? Làm sao biết có nên bật tự động?**

KubeRL nghiên cứu cách để đội vận hành **khai báo mục tiêu dịch vụ và xem bằng chứng trước khi trao quyền điều chỉnh số pod cho agent**.

## Ba trụ cột của sản phẩm

| Khi đưa một dịch vụ mới vào hệ thống | KubeRL hướng tới điều gì? | Demo hiện có gì? |
|---|---|---|
| **A · Thích nghi với workload mới** | Tận dụng kinh nghiệm từ dịch vụ trước để giảm số lần phải thử trên dịch vụ mới. | Huấn luyện lại trên mô phỏng mỗi lượt. Chưa chuyển chính sách giữa các dịch vụ. |
| **C · Tự cấu hình hàm thưởng** | Đội vận hành đặt mục tiêu độ trễ, tài nguyên và tỷ lệ lỗi. Agent tự cân bằng các mục tiêu khi học. | Tự chỉnh mức phạt vi phạm độ trễ trong lúc học. Chi phí pod và đổi replica vẫn dùng hệ số định trước. Lỗi chỉ được ghi nhận. |
| **D · Đánh giá trước triển khai** | Dùng lịch sử tải để ước lượng hiệu quả, so với cách đang vận hành và chỉ ra khi nào dự báo thiếu tin cậy. | Chế độ `observe` ghi đề xuất khi giữ một pod. Muốn biết hiệu quả thực tế, cần chạy thêm một lượt có bật điều khiển trong lab. |

**Trọng tâm khóa luận là C.** Khi đổi dịch vụ hoặc mục tiêu, liệu đội vận hành có thể thử ít cấu hình hơn mà vẫn đáp ứng độ trễ với lượng tài nguyên tương đương? [Xem cách nhóm dự kiến kiểm chứng cả ba hướng](RESEARCH.md).

## Trải nghiệm bản thử nghiệm

[Chạy trên laptop](#tự-thử-trên-máy) · [Xem log](results/0.2.0-sequential.txt) · [Xem kiến trúc demo](#bên-trong-kuberl)

Bạn sẽ phát cùng một chuỗi tải hai lần trên Kubernetes. Lần đầu dịch vụ chỉ có một bản chạy (pod). Lần sau, KubeRL được quyền thêm hoặc bớt pod. Bảng dưới cho thấy kết quả đo trên một máy.

| Khi chạy trên k3d | Giữ 1 pod | Cho KubeRL điều chỉnh |
|---|---:|---:|
| p95 ở 26 yêu cầu/giây, hai đợt cuối | 1.252–1.257 ms | **89–114 ms** |
| Yêu cầu lỗi trong cả lượt | 182 | **0** |
| Đợt vượt 300 ms | 7/11 | **2/11** |

*p95 bằng 114 ms nghĩa là 95% yêu cầu thành công nhận phản hồi trong 114 ms hoặc nhanh hơn. [Hai lượt đo mẫu](results/0.2.0-sequential.txt) chạy lần lượt trên cùng cụm với bản 0.2.0. Hai đợt vượt ngưỡng trên 11 đợt vẫn cao hơn ngân sách 5%. So sánh này minh họa tác động của việc cho phép tăng pod. Để đánh giá riêng C, cần so với agent cũng được phép tăng pod nhưng dùng mức phạt cố định.*

## Tự thử trên máy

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

## Bên trong KubeRL

![Runner phát tải qua Service và dùng chính sách Q-learning để thay đổi số pod qua Kubernetes API](architecture.png)

KubeRL học trước trên mô hình mô phỏng. Khi chạy thử, chính sách dùng mức tải do bộ sinh tải đặt và số pod yêu cầu để quyết định. Độ trễ đo từ HTTP thật dùng để đánh giá. Demo chưa tự theo dõi ứng dụng bên ngoài.

[Cấu hình và xử lý lỗi](DEMO.md) · [Mã nguồn](charts/kuberl/src) · [Lab FastAPI và Prometheus](experiments/fastapi/README.md)

## Dọn dẹp

Chờ lượt chạy kết thúc, bấm Ctrl+C ở terminal theo dõi rồi gỡ ứng dụng.

```sh
helm uninstall demo -n kuberl
```

Nếu cụm chỉ dùng cho demo và không còn dữ liệu cần giữ, xóa cả cụm để giải phóng tài nguyên.

```sh
k3d cluster delete kuberl-mvp
```

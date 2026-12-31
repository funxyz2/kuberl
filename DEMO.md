# KubeRL · Co giãn pod bằng Q-learning trên Kubernetes

Chạy thử trên k3d để quan sát số pod và độ trễ HTTP khi tải tăng rồi giảm. Ở lần chạy mẫu, tại **26 RPS**, sau khi tăng từ 1 lên 2 pod, p95 giảm từ **1.253,8 ms xuống 113,8–135,3 ms**.

[Mã nguồn Helm chart](charts/kuberl) · [Cấu hình](demo-values.yaml) · [Log hai lượt đo](k3d-results.txt) · [Lab FastAPI, k6 và Prometheus](FASTAPI.md)

## Chuẩn bị

Cần Docker chạy Linux containers, [k3d](https://k3d.io/), [kubectl](https://kubernetes.io/docs/tasks/tools/), [Helm](https://helm.sh/docs/intro/install/) và Internet để tải ảnh. Không cần cài Python hoặc Prometheus trên máy. Dùng cụm local riêng. Chế độ mặc định có quyền thay đổi số pod của **demo-api** trong namespace **kuberl**.

Chọn **Code → Download ZIP** và mở terminal trong thư mục vừa giải nén, hoặc dùng Git.

```sh
git clone https://github.com/funxyz2/kuberl.git
cd kuberl
```

## 1. Cài lần đầu

    k3d cluster create kuberl-mvp --no-lb --api-port 127.0.0.1:16552
    kubectl config current-context

Kiểm tra context là k3d-kuberl-mvp. Nếu máy đã có cụm này, kiểm tra đúng cụm trước khi dùng lại. Nếu cổng bận, chọn cổng trống khác.

    helm upgrade --install demo ./charts/kuberl -n kuberl --create-namespace -f demo-values.yaml --wait

Nếu Kubernetes không kéo được ảnh, chạy hai lệnh sau rồi cài lại bằng lệnh trên.

    docker pull funxyz2/kuberl-demo:0.2.0
    k3d image import funxyz2/kuberl-demo:0.2.0 -c kuberl-mvp

## 2. Xem và chạy

Cửa sổ 1 theo dõi số pod sẵn sàng của ứng dụng.

    kubectl -n kuberl get deploy demo-api -w

Cửa sổ 2 dùng cùng context k3d-kuberl-mvp. Từ thư mục repo, chạy trọn một lượt, thường khoảng 1–2 phút.

    kubectl -n kuberl exec deploy/demo-runner -- python -u demo.py

Runner huấn luyện 500 lượt trước khi gửi HTTP thật đến Service. Mỗi dòng tương ứng 4 giây phát tải, sau đó chờ phản hồi. RPS là tốc độ gửi đặt trước. p95 tính trên yêu cầu thành công, errors đếm yêu cầu lỗi. FAIL nếu có lỗi hoặc p95 vượt sloMs. Cột desired -> proposal là số replica yêu cầu trước và sau đề xuất. Quan sát READY ở cửa sổ 1 để biết pod thực sự sẵn sàng. Sau mỗi lần đổi, runner chờ 4 giây, pod có thể chưa sẵn sàng trên máy chậm.

Với YAML mặc định, theo dõi tải 6 → 26 → 38 → 6 RPS. So sánh p95 ở cùng mức tải trước và sau khi có thêm pod. Khi kết thúc, runner yêu cầu trở về 1 pod. Đợi lệnh kết thúc trước khi đổi cấu hình. Nếu bị ngắt, kiểm tra tiến trình đã dừng và đặt lại bằng lệnh sau.

    kubectl -n kuberl scale deploy/demo-api --replicas=1

### Đọc kết quả mẫu

| Tải đặt | Giữ 1 pod (observe) | Cho phép scale (adaptive) |
|---|---|---|
| 6 RPS đầu | 52,4 ms | 52,6 ms |
| 26 RPS | 1.243,3–1.247,4 ms | 1.253,8 ms ở 1 pod, sau đó 113,8–135,3 ms ở 2 pod |
| 38 RPS | 2.842,0–2.909,4 ms và 178 lỗi | 228,5 ms ở 2 pod, sau đó 119,9–124,0 ms ở 3 pod |
| 6 RPS cuối | 1.789,9 ms rồi về khoảng 53 ms | 52,5–52,7 ms khi giảm từ 3 về 1 pod |

Trong [log gốc](k3d-results.txt), 7/11 đợt ở chế độ observe và 1/11 đợt ở chế độ adaptive vượt ngưỡng 300 ms. Cả hai đều vượt ngân sách 5% nếu tính trên 11 đợt. Hai release được chạy chồng thời gian trên cùng cụm. Kết quả phụ thuộc máy, tốc độ khởi động pod và phân phối request. Hãy chạy lần lượt từng chế độ để so sánh trên máy của bạn.

## 3. Thử đối chứng và đổi YAML

Sửa một trường mỗi lần trong demo-values.yaml, áp dụng rồi chạy lại lệnh ở bước 2.

    helm upgrade demo ./charts/kuberl -n kuberl -f demo-values.yaml --wait

- mode: observe giữ nguyên 1 pod. Cột proposal chỉ là đề xuất. So sánh với adaptive trên cùng chuỗi tải.
- mode: fixed huấn luyện với fixedLambda không đổi. Dùng để kiểm tra riêng tác động của việc học λ.
- maxPods: 2 giới hạn tài nguyên. Xem p95 ở 38 RPS.
- serviceMs: 60 làm dịch vụ mẫu xử lý chậm hơn, tạo rollout thay pod API và runner. Để thấy tên pod thay đổi, dùng kubectl -n kuberl get pods -w trước khi upgrade.
- sloMs và budgetPercent thay đổi ngưỡng và ngân sách trong huấn luyện, chỉ tạo lại runner. Chính sách có thể vẫn chọn cùng hành động.

Khôi phục mặc định của chart sau khi thử.

    helm upgrade demo ./charts/kuberl -n kuberl --reset-values --wait

## 4. Phạm vi bằng chứng

Đây là bản demo độc lập cho dịch vụ HTTP một luồng đi kèm. Runner dùng Q-learning dạng bảng với trạng thái (mức RPS phát, số replica yêu cầu), hành động −1, 0, +1. Mô hình hàng đợi xấp xỉ sinh độ trễ để học. Thưởng gồm chi phí pod, phạt vi phạm và 0,05 cho mỗi lần đổi replica. λ được cập nhật sau mỗi lượt học ở chế độ adaptive. Chính sách cố định khi chạy trên cụm. p95 thực chỉ dùng đánh giá, chưa phản hồi vào quá trình học. Không đọc Prometheus hoặc tự phát hiện tải bên ngoài. Các cửa sổ ngắn không đủ để kết luận đạt ngân sách 5% hay vượt HPA. Bản này khác mô phỏng HTML.

Runner chỉ được đọc và sửa scale của Deployment mẫu qua Role do chart cấp. Không chạy demo song song trên cùng release. Không dùng cho production.

## 5. Nếu gặp lỗi

- Nếu kubectl không kết nối, kiểm tra Docker, k3d cluster list và kubectl config current-context ở cả hai terminal. Với cụm đã tạo, dùng kubectl config use-context k3d-kuberl-mvp nếu context này có trong kubectl config get-contexts.
- Nếu pod chưa Ready, chạy kubectl -n kuberl get pods và kubectl -n kuberl get events --sort-by=.metadata.creationTimestamp. Với ImagePullBackOff, xem cách nhập ảnh ở bước 1.
- Nếu runner báo khóa đang bận, đợi lượt trước kết thúc. File demo.py ở thư mục gốc là chương trình của [lab FastAPI](FASTAPI.md). Lệnh kubectl exec ở bước 2 dùng [runner bên trong chart](charts/kuberl/src/demo.py).

## 6. Gỡ

    helm uninstall demo -n kuberl

Nếu không còn cần cụm riêng và đã kiểm tra không có dữ liệu cần giữ, có thể xóa cả cụm bằng k3d cluster delete kuberl-mvp.

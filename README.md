# KubeRL · Từ mục tiêu p95 đến mức phạt trong RL

Đội vận hành muốn giỏ hàng phản hồi trong 300 ms. Khi dạy agent chọn số pod, họ phải phạt một lần vượt ngưỡng bao nhiêu? KubeRL thử tự điều chỉnh mức phạt λ theo tỷ lệ vi phạm cho phép. Hai policy cùng học bằng Q-learning và cùng có quyền scale.

**[Khám phá KubeRL](https://funxyz2.github.io/kuberl/)** · [Hướng dẫn từng bước](https://funxyz2.github.io/kuberl/#guide) · [Kiến trúc](https://funxyz2.github.io/kuberl/#architecture) · [FAQ](https://funxyz2.github.io/kuberl/#faq) · [Thuật ngữ](https://funxyz2.github.io/kuberl/#glossary)

## [Thử ngay trong trình duyệt](https://funxyz2.github.io/kuberl/#lab)

1. Giữ Giỏ hàng, Tăng dần, p95 300 ms và mức cho phép 5%. Tối đa 3 trong 60 khoảng đo được vượt ngưỡng.
2. Với Fixed λ = 1, Fixed vượt 11 lần và Adaptive vượt 1 lần. Đổi Fixed λ thành 5, cả hai cùng vượt 1 lần. So tiếp pod-phút.
3. Thử đổi dịch vụ. Một seed mô phỏng chưa chứng minh tự chỉnh λ giúp giảm số lần tinh chỉnh trên workload mới.

Trang công khai chạy mô phỏng và đọc bản ghi. [Kịch bản trình bày và câu hỏi phản biện](WALKTHROUGH.md) · [Thiết kế nghiên cứu](RESEARCH.md)

## Tự thử trên máy

Cài Docker, k3d, kubectl và Helm. Tạo cụm riêng nếu chưa có.

```sh
k3d cluster create kuberl-mvp --no-lb --api-port 127.0.0.1:16552
```

Kiểm tra `kubectl config current-context` hiển thị `k3d-kuberl-mvp`. Cài web kèm FastAPI, k6 và quyền scale riêng cho dịch vụ mẫu.

```sh
helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.3.3 -n kuberl --create-namespace --set mode=adaptive --wait
```

Mở kết nối cục bộ và giữ cửa sổ này trong lúc dùng.

```sh
kubectl -n kuberl port-forward deploy/demo-runner 8080:8080
```

**[Mở Cluster trên máy](http://127.0.0.1:8080/#live)** → chọn **Tăng dần** → bấm **Sinh tải & so sánh**. Không cần gõ lệnh để đổi tham số, chạy lại, dừng hay xuất CSV.

## Một lượt thử trên k3d

| [Tăng dần · log k6](results/0.3.3-k6.json) | Fixed λ = 1 | Adaptive λ |
|---|---:|---:|
| Khoảng đo vượt p95 300 ms | 1/7 | 2/7 |
| Pod-phút trong thời gian phát tải | 0,93 | 0,93 |
| Lỗi HTTP | 0 | 0 |

Cả hai chọn cùng chuỗi pod 1 → 1 → 2 → 2 → 3 → 3 → 2 và đều chưa đạt mục tiêu 5%. Chênh lệch độ trễ trong lần đo này không chứng minh ưu thế của policy nào. Runner học lại trên mô hình FastAPI 50 ms. k6 chỉ đo sau huấn luyện.

![Kiến trúc k3d, k6, FastAPI và runner](docs/architecture.png)

[Thử nghiệm và xử lý lỗi](DEMO.md) · [Nghiên cứu](RESEARCH.md) · [Lab dữ liệu FastAPI riêng](experiments/fastapi/README.md) · [Helm](https://hub.docker.com/r/funxyz2/kuberl) · [Image](https://hub.docker.com/r/funxyz2/kuberl-demo)

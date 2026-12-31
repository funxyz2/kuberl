# KubeRL · Thử trước khi bật autoscaling

Khi lượng truy cập tăng, thêm pod có giúp khách bớt chờ? Khi tải giảm, có thể trả bớt tài nguyên không? Thử cùng một kịch bản với một pod cố định và với Policy do Q-learning tạo ra.

**[Khám phá KubeRL](https://funxyz2.github.io/kuberl/)** · [Hướng dẫn từng bước](https://funxyz2.github.io/kuberl/#guide) · [Kiến trúc](https://funxyz2.github.io/kuberl/#architecture) · [FAQ](https://funxyz2.github.io/kuberl/#faq) · [Thuật ngữ](https://funxyz2.github.io/kuberl/#glossary)

## [Thử ngay trong trình duyệt](https://funxyz2.github.io/kuberl/#lab)

1. **Chọn workload.** Chọn Giỏ hàng. So sánh học từ đầu với học tiếp từ Q-table của dịch vụ mẫu.
2. **Đặt mục tiêu.** Thử p95 tối đa 300 ms và cho phép 5% cửa sổ vượt ngưỡng. Xem Adaptive điều chỉnh λ so với Fixed.
3. **Đánh giá kết quả.** Xem Policy nào đạt mục tiêu, sau đó so pod-phút và lọc theo tải.

Trang công khai chỉ mô phỏng và xem log đã lưu. MDP được thiết kế sẵn. Mục tiêu nghiên cứu là để KubeRL tự chọn các tham số phù hợp khi tiếp nhận workload thật.

## Tự thử trên máy

Cài Docker, k3d, kubectl và Helm. Tạo cụm riêng nếu chưa có.

```sh
k3d cluster create kuberl-mvp --no-lb --api-port 127.0.0.1:16552
```

Kiểm tra `kubectl config current-context` hiển thị `k3d-kuberl-mvp`. Cài web kèm FastAPI, k6 và quyền scale riêng cho dịch vụ mẫu.

```sh
helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.3.2 -n kuberl --create-namespace --set mode=adaptive --wait
```

Mở kết nối cục bộ và giữ cửa sổ này trong lúc dùng.

```sh
kubectl -n kuberl port-forward deploy/demo-runner 8080:8080
```

**[Mở Cluster trên máy](http://127.0.0.1:8080/#live)** → chọn **Nhanh** → bấm **Sinh tải & so sánh**. Không cần gõ lệnh để đổi tham số, chạy lại, dừng hay xuất CSV.

## Một lượt thử trên k3d

| [Kịch bản nhanh](results/0.3.0-k6.json) | Baseline | Adaptive |
|---|---:|---:|
| p95 ở lần thứ hai đạt 26 RPS | 1.323 ms | 119 ms |
| Cửa sổ vượt 300 ms | 2/4 | 1/4 |
| Lỗi HTTP | 0 | 0 |

Cả hai chưa đạt ngân sách 5%. Demo kiểm chứng khả năng điều khiển và đo đạc. Bốn cửa sổ chưa đủ đánh giá dài hạn hay kết luận RL tốt hơn HPA.

![Kiến trúc k3d, k6, FastAPI và runner](docs/architecture.png)

[Thử nghiệm và xử lý lỗi](DEMO.md) · [Nghiên cứu](RESEARCH.md) · [Lab dữ liệu FastAPI riêng](experiments/fastapi/README.md) · [Helm](https://hub.docker.com/r/funxyz2/kuberl) · [Image](https://hub.docker.com/r/funxyz2/kuberl-demo)

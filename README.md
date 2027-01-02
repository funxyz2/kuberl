# KubeRL · Tự điều chỉnh mức phạt theo SLO

KubeRL là demo khóa luận về một câu hỏi. Nếu kỹ sư chỉ khai báo mục tiêu độ trễ, việc tự chỉnh hệ số phạt λ có giúp giảm số lần thử cấu hình reward cho RL autoscaling trên Kubernetes?

[Thử quy tắc λ trên web](https://funxyz2.github.io/kuberl/#lab) · [Xem lượt đo k3d](https://funxyz2.github.io/kuberl/#live) · [Hồ sơ tái thực thi](REPRODUCE.md)

Demo cài lại quy tắc cập nhật λ ở Algorithm 2 của Stooke và cộng sự, ICML 2020. Sau đó dùng FastAPI mẫu để đo ba policy Q-learning với Fixed λ, Integral λ và PID λ. Bảng tóm tắt đạt SLO và pod-phút. Nhật ký chi tiết tải được dưới dạng JSON.

## Cài demo trên k3d

Cần Docker đang chạy, k3d, kubectl và Helm.

```sh
k3d cluster create kuberl-mvp --no-lb --api-port 127.0.0.1:16552
kubectl config current-context
```

Sau khi thấy context `k3d-kuberl-mvp`, cài Helm và mở cổng cục bộ.

```sh
helm upgrade --install demo oci://registry-1.docker.io/funxyz2/kuberl --version 0.4.0 -n kuberl --create-namespace --set mode=adaptive --wait
kubectl -n kuberl port-forward deploy/demo-runner 8080:8080
```

[Mở web trên máy](http://127.0.0.1:8080/#live), giữ các giá trị mặc định, bấm **Chạy đối chứng**. Khi đo xong, xem đạt SLO trước rồi so pod-phút. Lượt chạy mẫu là bước kiểm tra tính khả thi. Khóa luận cần nhiều lượt để đo công tinh chỉnh.

[Khắc phục sự cố](DEMO.md) · [Hướng nghiên cứu](RESEARCH.md) · [Kịch bản trình bày](WALKTHROUGH.md)

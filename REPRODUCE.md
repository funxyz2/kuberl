# Tái thực thi Algorithm 2 và phép thử KubeRL

## Nguồn và phạm vi

[Stooke, Achiam và Abbeel, ICML 2020, mục 5.3 và Algorithm 2](https://proceedings.mlr.press/v119/stooke20a.html) mô tả quy tắc cập nhật Lagrange multiplier trong Safe RL. Mã KubeRL cài lại phần cập nhật này và đối chiếu kết quả với một chuỗi đầu vào tính tay. [Long và Fraysse, CNSM 2024](https://doi.org/10.23919/CNSM62983.2024.10814355) là tiền lệ cho việc áp dụng Lagrangian và PID-Lagrangian vào autoscaling.

| Thành phần | KubeRL |
|---|---|
| Quy tắc cập nhật | Algorithm 2, phép chiếu về miền không âm, tích lũy sai lệch và chỉ tính phần tăng của tín hiệu chi phí |
| Đối chứng Integral | Cùng Algorithm 2 với Kp = Kd = 0 |
| Đối chứng Fixed | Giữ λ ở mức 1 theo mặc định |
| Tín hiệu chi phí | Tỷ lệ cửa sổ có p95 ước lượng vượt ngưỡng trong một lượt học |
| Bộ học và môi trường | Q-learning dạng bảng trên mô hình độ trễ FastAPI, đo policy đã học trên Kubernetes |
| Phạm vi tái thực thi | Quy tắc cập nhật scalar. Bảng và đồ thị Safety Gym trong paper cần môi trường và thiết lập riêng của tác giả |

## Kiểm tra quy tắc với số liệu tính tay

Với tỷ lệ chi phí c, mức cho phép d và mức chi phí trước c_prev, đặt:

```text
error = c - d
increase = max(0, c - c_prev)
integral = max(0, integral + error)
lambda = max(0, Kp * error + Ki * integral + Kd * increase)
c_prev = c
```

Khởi tạo tích lũy và chi phí trước bằng 0. KubeRL chọn hệ số minh họa Kp = 2, Ki = 0.5 và Kd = 1 cho PID, Ki = 0.5 cho Integral. Các hệ số dùng cho demo là lựa chọn của nhóm. Để tái lập thí nghiệm Safety Gym, tác giả dẫn tới [mã safe-rlpyt gốc](https://github.com/astooke/safe-rlpyt) trong mục 6.2 của paper.

Ở hai bước đầu, chi phí lần lượt là 5% và 30%, mục tiêu 5%. Bước đầu Integral cho λ = 0. PID cho λ = 0.05 vì chi phí trước được khởi tạo bằng 0. Bước sau sai lệch, phần tăng và tích lũy đều bằng 0.25. Integral cho λ = 0.125. PID cho λ = 0.875.

Từ thư mục repo, cần Python 3.12. Có thể chạy mà không cần cluster.

```sh
python tools/reproduce.py --check
python -m unittest discover -s tests -p test_penalty.py
```

Bỏ `--check` để tạo lại `docs/model.js`, gồm chuỗi minh họa và phép thử trên mô hình. [Mã cập nhật λ](charts/kuberl/src/penalty.py) được dùng ở cả hai đường chạy.

## Cấu hình cho phép thử k3d

- FastAPI mẫu mất 50 ms để xử lý một yêu cầu. Bắt đầu mỗi lượt ở một pod, tối đa bốn pod theo cấu hình mặc định.
- Cả ba dùng Q-learning, bảng Q khởi tạo bằng 0, seed 42, 500 lượt học, 20 bước cho mỗi mức tải 6, 26 và 38 RPS. Cùng hệ số cập nhật Q 0.15 và hệ số chiết khấu 0.9.
- Reward trừ số pod chuẩn hóa, trừ 0.05 khi đổi một replica và trừ λ khi vượt ngưỡng độ trễ. Ước lượng độ trễ dùng mô hình hàng đợi đơn giản với nhiễu khi học. Xem [mã bộ học](charts/kuberl/src/demo.py).
- Sau khi học, k6 phát 6 → 26 → 26 → 38 → 38 → 6 → 6 RPS. Mỗi cửa sổ phát tải 4 giây. Hành động có hiệu lực ở cửa sổ kế. Runner chờ đủ pod Ready. Thứ tự mặc định Fixed, Integral, PID.
- Mở giao diện Helm theo [README](README.md), giữ 300 ms, 5% và Fixed λ = 1, bấm **Chạy đối chứng**, tải JSON khi hoàn tất. JSON lưu tham số đầu vào, lịch sử λ khi học, p95, pod, hành động, lỗi HTTP và yêu cầu k6 bỏ lỡ theo cửa sổ. Web công khai mở [bản ghi mẫu](docs/cluster-run.json).

Kết quả mô hình phải khớp với fixture cùng phiên bản. Số đo k6 phụ thuộc cụm và biến động giữa các lần chạy. Pod-phút chỉ gồm thời gian phát tải. Thời gian chờ pod Ready và lỗi được xem riêng. Một lượt bảy cửa sổ chỉ chứng minh quy trình đo. Để đo công tinh chỉnh cần lặp trên workload, SLO và seed khác nhau, đổi thứ tự chạy, tách tải chọn tham số và tải đánh giá, tính cả công chọn các hệ số của Integral và PID.

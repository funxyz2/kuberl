# Tự điều chỉnh hệ số phạt trong RL autoscaling Kubernetes

**Câu hỏi chính.** Khi đổi workload hoặc SLO, tự điều chỉnh λ có giảm số lần thử cấu hình so với Fixed λ được tinh chỉnh, đồng thời giữ tỷ lệ đạt SLO và mức dùng tài nguyên tương đương không?

**Điểm xuất phát.** Tái thực thi Lagrangian và PID-Lagrangian theo [hồ sơ tái lập](REPRODUCE.md). Fixed, Integral và PID chạy cùng một bộ học, cùng state và action, cùng ngân sách học. Lagrangian và PID-Lagrangian đã có tiền lệ. Thí nghiệm khóa luận đo công tinh chỉnh trong bối cảnh Kubernetes.

**Tiêu chí.** Đếm các cấu hình cần thử để đạt SLO trên tải đánh giá. Tách tải chọn tham số khỏi tải đánh giá, tính công chọn cả tham số cập nhật λ, lặp nhiều seed, báo cáo số trường hợp thất bại, tỷ lệ vi phạm, pod-phút và độ biến động.

[Quay lại bản demo](README.md)

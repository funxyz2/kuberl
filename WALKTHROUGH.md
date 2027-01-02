# Trình bày KubeRL với thầy

> Nhóm em muốn giảm lượng tinh chỉnh reward khi dùng RL autoscaling. Kỹ sư đặt mục tiêu độ trễ. Nhóm em kiểm tra xem việc tự chỉnh khoản phạt vượt ngưỡng có giúp giảm số cấu hình cần thử hay không.

1. Mở [Thử quy tắc](https://funxyz2.github.io/kuberl/#lab). Bấm bước tiếp theo khi tỷ lệ vi phạm tăng và chỉ vào ba mức λ. Fixed giữ nguyên, Integral tích lũy phần sai lệch, PID phản ứng thêm với sai lệch hiện tại và mức tăng vi phạm.
2. Mở [Đo trên k3d](https://funxyz2.github.io/kuberl/#live). Chạy một lượt qua bản Helm hoặc xem bản ghi công khai. Ba policy đều dùng Q-learning và cùng được scale. Lần lượt đọc có đạt SLO không, rồi đến pod-phút.
3. Mở [hồ sơ tái thực thi](REPRODUCE.md). Chỉ vào Algorithm 2, ví dụ tính tay và lệnh Python tạo lại dữ liệu. Phương trình cập nhật được tái thực thi. Các kết quả Safety Gym của paper cần môi trường gốc. KubeRL kiểm tra quy tắc với workload Kubernetes mẫu.
4. Chốt câu hỏi thí nghiệm. Nếu Fixed cũng đạt, số cấu hình cần thử để tìm policy đạt mới là điều cần đo. Một lượt thử kiểm tra luồng học và đo. Khóa luận sẽ đo trên nhiều cấu hình SLO, tải và seed.

[Cài và chạy lại](README.md#cài-demo-trên-k3d)

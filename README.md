
# HỆ THỐNG QUẢN LÝ VÀ BÁO CÁO DẤU CHÂN CARBON CHO DOANH NGHIỆP

**ĐỒ ÁN TỐT NGHIỆP – NGÀNH HỆ THỐNG THÔNG TIN**

**Sinh viên thực hiện:** Nguyễn Quang Tiến  
**Mã số sinh viên:** 1150070044  
**Giảng viên hướng dẫn:** TS. Báo Văn Tuy  
**Trường:** Đại học Tài nguyên và Môi trường Thành phố Hồ Chí Minh

---

## 1. GIỚI THIỆU ĐỀ TÀI

CEMIS là hệ thống quản lý và báo cáo dấu chân carbon được xây dựng trong khuôn khổ đồ án tốt nghiệp ngành Hệ thống thông tin.

Hệ thống hỗ trợ doanh nghiệp quản lý dữ liệu hoạt động liên quan đến phát thải khí nhà kính, thực hiện kê khai, thẩm định, phê duyệt và tổng hợp báo cáo phát thải.

Dữ liệu được tổ chức theo từng cơ sở, kỳ báo cáo và nguồn phát thải, giúp người dùng thuận tiện theo dõi, tra cứu và đối chiếu kết quả.

Phạm vi nguyên mẫu bao gồm Scope 1, Scope 2 và một số nhóm hoạt động thuộc Scope 3.

### Liên kết hệ thống

- **Website demo:** https://cemis-web.vercel.app/
- **Backend API:** https://cemis-api.onrender.com/
- **GitHub Frontend:** https://github.com/1150070044-cyber/cemis-web
- **GitHub Backend:** https://github.com/1150070044-cyber/cemis-api

---

## 2. CÁC CHỨC NĂNG CHÍNH

### 2.1. Tổng quan Dashboard

- Hiển thị tổng lượng phát thải khí nhà kính.
- Thống kê phát thải theo Scope 1, Scope 2 và Scope 3.
- Theo dõi lượng phát thải theo tháng và năm.
- Lọc dữ liệu theo doanh nghiệp và từng cơ sở.
- Trực quan hóa dữ liệu bằng biểu đồ.

### 2.2. Kê khai dữ liệu hoạt động

- Nhập dữ liệu tiêu thụ điện, xăng, dầu và các hoạt động phát thải.
- Quản lý số lượng, đơn vị, ngày sử dụng và thông tin hóa đơn.
- Gắn dữ liệu với cơ sở và kỳ báo cáo.
- Gửi phiếu kê khai vào quy trình thẩm định.

### 2.3. Thẩm định và phê duyệt

- Hiển thị danh sách các phiếu đang chờ duyệt.
- Kiểm tra thông tin kê khai và chứng từ.
- Hỗ trợ phê duyệt hoặc từ chối theo phân quyền.
- Lưu trạng thái và lịch sử phê duyệt.
- Tính toán lượng phát thải khi phiếu được phê duyệt hợp lệ.

### 2.4. Quản lý hệ số phát thải

- Quản lý danh mục nguồn phát thải.
- Theo dõi hệ số phát thải tương ứng với từng nguồn.
- Phân loại theo Scope và đơn vị tính.
- Xác định năm áp dụng và phiên bản GWP.

### 2.5. Báo cáo phát thải khí nhà kính

- Tổng hợp báo cáo kiểm kê khí nhà kính.
- Hiển thị báo cáo năng lượng GRI 302.
- Hiển thị báo cáo phát thải GRI 305.
- Xuất dữ liệu Excel và PDF theo điều kiện nghiệp vụ.
- Hỗ trợ đối chiếu số liệu theo cơ sở và kỳ báo cáo.

### 2.6. Audit Trail

- Truy vết dữ liệu phát thải theo từng bản ghi.
- Kiểm tra nguồn phát thải, hóa đơn và kết quả tính toán.
- Theo dõi người phê duyệt và thời gian phê duyệt.
- Hỗ trợ đối chiếu dữ liệu phục vụ kiểm tra.

### 2.7. Quản lý người dùng và phân quyền

- Quản lý tài khoản người dùng.
- Phân quyền theo vai trò.
- Giới hạn dữ liệu theo cơ sở phụ trách.
- Kiểm soát quyền truy cập các chức năng hệ thống.

---

## 3. CÔNG NGHỆ SỬ DỤNG

| Thành phần | Công nghệ |
|---|---|
| Frontend | React, TypeScript |
| Công cụ phát triển | Vite |
| Giao tiếp API | Axios, HTTP/JSON |
| Backend | ASP.NET Core 8 Web API |
| Cơ sở dữ liệu | PostgreSQL |
| Xác thực | JWT |
| Phân quyền | Role-Based Access Control (RBAC) |
| Triển khai Frontend | Vercel |
| Triển khai Backend | Render, Docker |
| Cơ sở dữ liệu trực tuyến | Neon PostgreSQL |

---

## 4. KIẾN TRÚC HỆ THỐNG

Hệ thống được xây dựng theo mô hình ứng dụng web gồm ba thành phần chính:

**Frontend (React + TypeScript):**
- Hiển thị giao diện người dùng.
- Tiếp nhận thao tác và dữ liệu nhập.
- Gửi yêu cầu đến Backend thông qua API.

**Backend (ASP.NET Core 8):**
- Xử lý các nghiệp vụ của hệ thống.
- Xác thực và phân quyền người dùng.
- Kiểm tra và lưu trữ dữ liệu kê khai.
- Tính toán phát thải CO₂ tương đương.
- Tổng hợp và xuất báo cáo.

**Database (PostgreSQL):**
- Lưu trữ tổ chức, người dùng và vai trò.
- Quản lý kỳ báo cáo và dữ liệu hoạt động.
- Lưu hệ số phát thải, kết quả tính toán và lịch sử phê duyệt.

---

## 5. CẤU TRÚC THƯ MỤC FRONTEND

```text
cemis-web/
├── public/
├── src/
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

**Giải thích:**

- `public/`: Chứa tài nguyên tĩnh.
- `src/`: Chứa mã nguồn giao diện và xử lý tương tác.
- `index.html`: Tệp HTML chính.
- `package.json`: Khai báo thư viện và các lệnh chạy dự án.
- `vite.config.ts`: Cấu hình Vite.

---

## 6. HƯỚNG DẪN CÀI ĐẶT VÀ CHẠY DỰ ÁN

### 6.1. Yêu cầu môi trường

- Node.js
- npm
- Visual Studio Code hoặc trình soạn thảo tương đương

### 6.2. Tải mã nguồn

```bash
git clone https://github.com/1150070044-cyber/cemis-web.git
cd cemis-web
```

### 6.3. Cài đặt thư viện

```bash
npm install
```

### 6.4. Cấu hình kết nối API

Tạo tệp `.env.local` tại thư mục gốc dự án.

Ví dụ khi sử dụng Backend chạy trên máy cá nhân:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Điều chỉnh địa chỉ và cổng theo Backend thực tế.

### 6.5. Chạy Frontend

```bash
npm run dev
```

Mở địa chỉ localhost được Vite hiển thị trong Terminal để truy cập giao diện.

**Lưu ý:** Không đưa mật khẩu, khóa bí mật hoặc chuỗi kết nối cơ sở dữ liệu lên GitHub.

---

## 7. QUY TRÌNH NGHIỆP VỤ MINH HỌA

Hệ thống thực hiện quy trình quản lý dữ liệu phát thải theo các bước:

**Bước 1:** Nhân viên đăng nhập và lựa chọn cơ sở, kỳ báo cáo.

**Bước 2:** Nhập dữ liệu hoạt động như lượng điện hoặc nhiên liệu tiêu thụ.

**Bước 3:** Hệ thống kiểm tra thông tin và ghi nhận phiếu kê khai.

**Bước 4:** Nhân viên gửi phiếu vào quy trình thẩm định.

**Bước 5:** Người có thẩm quyền kiểm tra và phê duyệt dữ liệu.

**Bước 6:** Backend sử dụng hệ số phát thải phù hợp để tính kết quả CO₂e.

**Bước 7:** Dữ liệu được tổng hợp để hiển thị trên Dashboard và các báo cáo.

---

## 8. TRIỂN KHAI HỆ THỐNG

Phiên bản demo được triển khai trên môi trường trực tuyến:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** Neon PostgreSQL

Người dùng truy cập giao diện thông qua:

https://cemis-web.vercel.app/

Hệ thống sử dụng API để giao tiếp giữa giao diện người dùng và máy chủ xử lý nghiệp vụ.

---

## 9. KẾT QUẢ ĐẠT ĐƯỢC

Trong phạm vi đồ án, hệ thống đã xây dựng được các chức năng chính:

- Giao diện quản lý dữ liệu phát thải khí nhà kính.
- Dashboard tổng hợp số liệu và biểu đồ.
- Kê khai và quản lý dữ liệu hoạt động.
- Quy trình thẩm định và phê duyệt.
- Tính toán phát thải CO₂ tương đương.
- Quản lý danh mục nguồn và hệ số phát thải.
- Tổng hợp và xuất báo cáo.
- Truy vết thông tin phê duyệt.
- Xác thực và phân quyền người dùng.
- Triển khai nguyên mẫu trên môi trường web.

---

## 10. HẠN CHẾ VÀ HƯỚNG PHÁT TRIỂN

Đây là sản phẩm nguyên mẫu phục vụ học tập và bảo vệ đồ án tốt nghiệp. Một số dữ liệu và hệ số phát thải được sử dụng để minh họa, chưa thay thế hoạt động thẩm tra độc lập.

Trong thời gian tới, hệ thống có thể tiếp tục được phát triển theo các hướng:

- Mở rộng danh mục nguồn phát thải và phạm vi kiểm kê.
- Hoàn thiện chức năng quản lý chứng từ điện tử.
- Tăng cường bảo mật và quản lý người dùng.
- Cải thiện khả năng phân tích và trực quan hóa dữ liệu.
- Chuẩn hóa báo cáo phục vụ nhu cầu triển khai thực tế.

---

## 11. THÔNG TIN ĐỒ ÁN

**Tên đề tài:** Hệ thống quản lý và báo cáo dấu chân carbon cho doanh nghiệp.

**Sinh viên thực hiện:** Nguyễn Quang Tiến  
**MSSV:** 1150070044  
**Ngành:** Hệ thống thông tin  
**Giảng viên hướng dẫn:** TS. Báo Văn Tuy  
**Trường:** Đại học Tài nguyên và Môi trường Thành phố Hồ Chí Minh

---

*Tài liệu được xây dựng phục vụ mục đích học tập, nghiên cứu và bảo vệ đồ án tốt nghiệp.*

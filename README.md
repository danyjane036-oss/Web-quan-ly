# Web quản lý

Website quản lý cá nhân (tiếng Việt, ưu tiên điện thoại): Sổ tay du lịch, Tủ sách, Làm bánh, Đan móc len, Calories.

- `index.html`: trang chủ
- `app-nav.js`: thanh điều hướng dùng chung (danh sách sổ trong `NOTEBOOKS`)
- `du-lich/`: Sổ tay du lịch (khách xem được, không sửa)
- `lam-banh/`: Sổ làm bánh (riêng tư, đăng nhập bằng tài khoản sổ tay du lịch; dữ liệu ở bảng `banh_items` và kho ảnh `banh` trên Supabase, máy giữ một bản để dùng khi mất mạng)
- `dan-moc/`: Sổ đan móc len (riêng tư, cùng tài khoản; dữ liệu ở bảng `dan_moc_items` và kho tệp `dan-moc` trên Supabase, máy giữ một bản để dùng khi mất mạng)
- `tu-sach/`: Tủ sách (riêng tư, cùng tài khoản; dữ liệu ở bảng `tu_sach_items` và kho ảnh `tu-sach` trên Supabase, máy giữ một bản để dùng khi mất mạng)
- `tarot/`: Sổ Tarot (riêng tư, cùng tài khoản; ghi chú 78 lá, khách, trải bài, feedback ở bảng `tarot_items` trên Supabase, máy giữ một bản để dùng khi mất mạng; ảnh lá bài ở `tarot/cards/`)
- `thu-chi.js`: lưu và thêm khoản thu chi (riêng tư, cùng tài khoản; dữ liệu ở bảng `thu_chi_items` trên Supabase, máy giữ một bản để dùng khi mất mạng). Dùng ở trang chủ và `thu-chi/`
- `thu-chi/`: trang Thu chi (danh sách theo tháng, tìm, sửa, xóa, thống kê)
- `vercel.json`: cấu hình Vercel (cleanUrls)

Trang tĩnh, không cần build. Đang chạy tại https://web-quan-ly-eika-languages.vercel.app

## Sổ Calories

- Trang: `calories/index.html`, lưu ở bảng Supabase `calo_items` (chỉ chủ tài khoản đọc và ghi).
- Nhắc hẹn: `calo-sw.js` nhận thông báo; database chạy `calo_private.tick()` mỗi 5 phút (pg_cron), gọi edge function `calo-nhac` để gửi.

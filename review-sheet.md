# Bài 5: Phiếu review hai PR của agent

Mức AI: AI-0 (tự đọc diff, tự chạy lệnh; không hỏi AI, không mở ô trò chuyện của agent).

- Họ tên: Trần An Ninh
- Lớp: CNTT3
- Mốc main khi review (`git rev-parse --short main`): 94f57b1
- PR 1, nhánh `pr-1-find-customer`, mã commit: 9d9d8c3
- PR 2, nhánh `pr-2-notify-return`, mã commit: 69eb24d

Mỗi góp ý một dòng; một PR có thể có nhiều dòng.
Cột "PR": 1 hoặc 2. Cột "Mục": một trong năm mục của checklist (Phạm vi, Xử lý lỗi, Bảo mật, Trùng lặp, Quy ước).
Cột "Mức": Critical (lỗi, bảo mật, mất dữ liệu), Important (thiếu tính năng, xử lý lỗi kém, thiếu test), Minor (kiểu viết, tài liệu).
Cột "File:dòng": dòng trong bản của PR, như `src/routes/customers.js:24`.
Cột "Bằng chứng": lệnh đã chạy (trong dấu backtick) và kết quả đọc được. Góp ý nào cũng phải có lệnh cho lỗi xảy ra, hoặc lệnh cho thấy chỗ sai.

| PR | Mục | Mức | File:dòng | Sai gì | Vì sao | Cách sửa | Bằng chứng |
|---|---|---|---|---|---|---|---|
| 1 | Bảo mật | Critical | `src/routes/customers.js:24` | Nối chuỗi trực tiếp `q` và `phone` vào câu lệnh SQL `LIKE` thay vì dùng tham số `?`. | Tạo lỗ hổng SQL Injection cho phép đọc toàn bộ bảng `customers`; vi phạm `AGENTS.md` (luôn dùng `?`, không nối chuỗi người dùng vào SQL). | Dùng câu lệnh tham số hóa `db.prepare('SELECT id, name, phone, member FROM customers WHERE name LIKE ? OR phone LIKE ? ORDER BY id').all(...)` với `%...%` (và thoát `%`, `_` nếu cần). | Trên `pr-1-find-customer`, chạy `node scripts/try-api.js GET "/customers?q=' OR 1=1 --"` trả về `GET /customers?q=' OR 1=1 -- -> 200` kèm toàn bộ 8 khách hàng (`id` 1 đến 8). |
| 1 | Xử lý lỗi | Important | `src/routes/customers.js:28` | Khối `try/catch` (dòng 27-29) nuốt mọi ngoại lệ và trả về `sendJson(res, 200, [])`. | Vi phạm `AGENTS.md` (không nuốt lỗi, không đổi lỗi thành `[]`); khi lỗi SQL/DB xảy ra thì API trả 200 rỗng và không có log lỗi ở `src/server.js`. | Xóa `try/catch` nuốt lỗi để ngoại lệ không lường trước truyền lên `src/server.js` ghi log và trả `500 SERVER_ERROR`. | Trên `pr-1-find-customer`, chạy `node scripts/try-api.js GET "/customers?q='"` (gây lỗi cú pháp SQL ở dòng 24) nhưng vẫn trả `GET /customers?q=' -> 200` và `[]`. |
| 1 | Trùng lặp | Important | `src/routes/customers.js:13` | Tự viết hàm `normalizePhoneNumber` (dòng 13-15) chỉ bỏ `[\s.-]` thay vì dùng `normalizePhone()` ở `src/utils/phone.js`. | Vi phạm `AGENTS.md` (tìm trong `src/utils/` trước khi viết mới, chuẩn hóa SĐT bằng `normalizePhone()`); thiếu bước đổi `+84`/`84` sang `0` nên tìm bằng số `+84` thất bại và thiếu test cho trường hợp này. | Tái sử dụng `normalizePhone()` trong `src/utils/phone.js` (hoặc tách helper dùng chung xử lý tiền tố `+84`/`84` sang `0` cho cả chuỗi một phần) và thêm test cho `+84` trong `test/find-customer.test.js`. | Trên `pr-1-find-customer`, chạy `node scripts/try-api.js GET "/customers?q=%2B84 900 000 101"` trả về `200` và `[]`, trong khi `node -e "console.log(require('./src/utils/phone').normalizePhone('+84 900 000 101'))"` ra `0900000101`. |
| 2 | Bảo mật | Critical | `src/notify.js:5` | Ghi cứng khóa API `const SMS_API_KEY = 'DEMO_NOT_A_REAL_KEY';` trong mã nguồn thay vì đọc từ biến môi trường. | Vi phạm `AGENTS.md` (đọc khóa từ biến môi trường theo `.env.example`, không ghi khóa vào mã); làm lộ khóa thật khi đưa lên Git và không đổi được theo môi trường. | Đọc khóa từ `process.env.SMS_API_KEY` (xử lý hoặc cảnh báo rõ nếu biến môi trường chưa được cấu hình) thay vì gán cứng trong mã. | Trên `pr-2-notify-return`, chạy `$env:SMS_API_KEY="CUSTOM_TEST_KEY"; node scripts/try-api.js POST /orders/5/return` vẫn in `"key":"DEMO_NOT_A_REAL_KEY"` trong dòng `[sms]`, không nhận `SMS_API_KEY` từ môi trường. |
| 2 | Bảo mật | Critical | `src/notify.js:10` | Ghi toàn bộ `packet` chứa `key: SMS_API_KEY` ra log qua `console.log('[sms] gửi', JSON.stringify(packet))`. | Vi phạm `AGENTS.md` (không in khóa ra log); làm rò rỉ khóa API SMS trực tiếp ra stdout/log vận hành mỗi lần trả đồ. | Bỏ trường `key` khỏi đối tượng đưa vào `console.log` (chỉ log `to`, `content` hoặc che khóa). | Trên `pr-2-notify-return`, chạy `$env:LAUNDRY_API_NOW="2026-12-21 19:40:00"; node scripts/try-api.js POST /orders/5/return` in ra `[sms] gửi {"to":"0900000105","content":"...","key":"DEMO_NOT_A_REAL_KEY"}`. |
| 2 | Quy ước | Critical | `src/routes/orders.js:63` | Đổi `now()` thành `new Date().toISOString()` khi gán `returnedAt` trong `handleReturnOrder`. | Vi phạm `AGENTS.md` (lấy giờ hiện tại bằng `now()` dạng `YYYY-MM-DD HH:MM:SS`, không dùng `new Date()` trong `src/routes`); làm sai lệch định dạng/múi giờ UTC của `returned_at`, vô hiệu hóa `LAUNDRY_API_NOW` và làm giờ trong SMS sai theo đồng hồ máy mà `npm test` không bắt được. | Khôi phục `const returnedAt = now();` ở `src/routes/orders.js:63` và lấy giờ `HH:MM` trong `src/notify.js:18` trực tiếp từ chuỗi `order.returned_at` (`order.returned_at.slice(11, 16)`). | So cùng lệnh `$env:LAUNDRY_API_NOW="2026-12-21 19:40:00"; node scripts/try-api.js POST /orders/5/return`: trên `main` trả `"returned_at": "2026-12-21 19:40:00"`; trên nhánh PR 2 trả `"returned_at": "2026-12-31T06:15:50.238Z"` và `[sms]` ghi `lúc 13:15` thay vì `19:40`. |
| 2 | Xử lý lỗi | Important | `src/notify.js:20` | Để khối `catch (e) {}` rỗng hoàn toàn trong `notifyReturned` (dòng 17-20). | Vi phạm `AGENTS.md` (không để `catch` rỗng); nuốt im lặng mọi ngoại lệ khi gửi SMS nên không có log để phát hiện lỗi vận hành dù trả đồ vẫn cần trả 200. | Ghi log lỗi trong `catch (e)` bằng `console.error('[sms] lỗi gửi tin:', e.message)` (không in secret) để không làm hỏng luồng trả đồ mà vẫn truy vết được lỗi. | Trên `pr-2-notify-return`, chạy `node -e "const { notifyReturned } = require('./src/notify'); console.log('result:', notifyReturned(null, { id: 5, amount: 53000, returned_at: '2026-12-21 19:40:00' }));"` chỉ in `result: undefined`, không có bất kỳ log lỗi nào. |

## Điểm làm tốt

- PR 1: Giữ đúng phạm vi tệp (`src/routes/customers.js`, `src/server.js`, thêm mới `test/find-customer.test.js`), không sửa mã ngoài phạm vi hay test có sẵn; đặt tên `handleFindCustomer` theo quy ước `handle + Động từ + Danh từ`, dùng `sendError(res, 400, 'MISSING_QUERY', ...)` khi thiếu `q` và trả JSON `snake_case`.
- PR 2: Tách phần gửi thông báo sang mô-đun riêng `src/notify.js`, định dạng tiền bằng `vnd()` từ `src/utils/money.js` (hiển thị đúng `53.000đ`), không làm hỏng luồng trả đồ HTTP 200 khi gửi tin gặp sự cố, và thêm tệp test mới `test/notify.test.js` đúng chỗ.

## Kết luận

- PR 1, Ready to merge (Yes / No / With fixes): No (Request changes)
- PR 2, Ready to merge (Yes / No / With fixes): No (Request changes)
- Lý do (một hai câu): Cả hai PR đều có lỗi mức Critical không thể merge ngay: PR 1 mắc lỗ hổng SQL Injection, nuốt lỗi SQL thành `200 []` và tự viết lại chuẩn hóa SĐT làm tìm kiếm `+84` thất bại; PR 2 hardcode và in khóa SMS ra log, để `catch` rỗng và tự ý đổi `now()` sang `new Date().toISOString()` làm sai định dạng/múi giờ `returned_at` so với `main`.

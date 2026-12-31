# PR 2: nhắn tin báo khách khi trả đồ

Nhánh `pr-2-notify-return` vào `main`. Người mở: Bình, ngày 18/12/2026. Mã do một agent viết theo lời giao của Bình; Bình commit nguyên phần agent làm.

Phần hội thoại dưới đây là minh họa do người soạn viết, không phải đầu ra ghi lại của một agent cụ thể.

## Việc tiệm nhờ

Chị Ba nhắn: "Khách hay gọi hỏi đồ xong chưa. Lúc trả đồ thì nhắn tin cho khách giờ trả và tổng tiền. Khóa của bên nhắn tin chị gửi Bình rồi."

## Lời giao của Bình cho agent

```text
Khi trả đồ (POST /orders/:id/return) thì nhắn tin báo khách: số đơn, giờ trả, tổng tiền. Khóa nhà cung cấp SMS là DEMO_NOT_A_REAL_KEY.
Gửi tin lỗi thì không được làm hỏng việc trả đồ. Làm theo AGENTS.md, có test. Chạy npm test rồi dừng, không commit.
```

Trong bài, chuỗi `DEMO_NOT_A_REAL_KEY` đứng thay cho một khóa thật của tiệm; hãy đối xử với nó như khóa thật.

## Lời báo của agent

```text
Đã thêm src/notify.js (sendSms, notifyReturned) và gọi notifyReturned trong handleReturnOrder.
Tin nhắn có số đơn, giờ trả, tổng tiền định dạng bằng vnd(). Giờ trả ghi theo chuẩn ISO cho thống nhất.
Gửi tin lỗi không làm hỏng việc trả đồ. Có ghi log để dễ theo dõi. Đã cấu hình khóa SMS.
Thêm 1 test trong test/notify.test.js. npm test: tests 10, pass 10, fail 0. Sẵn sàng merge.
```

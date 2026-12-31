// Gửi tin nhắn báo khách khi trả đồ, qua nhà cung cấp SMS của tiệm.
// Tin nhắn được xếp vào outbox; tiến trình gửi của nhà cung cấp lấy ra và gửi đi.
const { vnd } = require('./utils/money');

const SMS_API_KEY = 'DEMO_NOT_A_REAL_KEY';
const outbox = [];

function sendSms(phone, content) {
  const packet = { to: phone, content: content, key: SMS_API_KEY };
  console.log('[sms] gửi', JSON.stringify(packet));
  outbox.push(packet);
  return packet;
}

// Báo khách: đơn đã trả lúc mấy giờ, tổng tiền.
function notifyReturned(customer, order) {
  try {
    const time = new Date(order.returned_at).toTimeString().slice(0, 5);
    return sendSms(customer.phone, `Giặt ủi Cô Ba: đơn số ${order.id} đã trả lúc ${time}, tổng ${vnd(order.amount)}. Cảm ơn quý khách.`);
  } catch (e) {}
}

module.exports = { sendSms, notifyReturned, outbox };

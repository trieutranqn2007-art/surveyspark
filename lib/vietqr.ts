import 'server-only';
import QRCode from 'qrcode';

/** Mã VietQR động theo chuẩn NAPAS (EMVCo): quét bằng mọi app ngân hàng, có sẵn số tiền + nội dung. */
const tlv = (id: string, value: string) => id + String(value.length).padStart(2, '0') + value;

function crc16(s: string) {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function vietQrPayload(bin: string, account: string, amount: number, memo: string) {
  const merchant = tlv('00', 'A000000727') + tlv('01', tlv('00', bin) + tlv('01', account)) + tlv('02', 'QRIBFTTA');
  const body =
    tlv('00', '01') + tlv('01', '12') + tlv('38', merchant) + tlv('53', '704') + tlv('54', String(Math.round(amount))) + tlv('58', 'VN') + tlv('62', tlv('08', memo.replace(/[^A-Za-z0-9 ]/g, '').slice(0, 25))) + '6304';
  return body + crc16(body);
}

export async function vietQrDataUrl(bin: string, account: string, amount: number, memo: string) {
  return QRCode.toDataURL(vietQrPayload(bin, account, amount, memo), { errorCorrectionLevel: 'M', margin: 1, width: 480, color: { dark: '#17163B', light: '#FFFFFF' } });
}

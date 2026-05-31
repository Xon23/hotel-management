import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Footer from '../../../components/Client/Layout/Footer/Footer';

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
}

function formatDate(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleDateString('vi-VN');
}

function formatDateTime(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function getStoredNumber(key, fallback = 0) {
  const raw = localStorage.getItem(key);
  const value = Number(raw);

  return Number.isNaN(value) ? fallback : value;
}

function readJsonFromLocalStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);

    if (!raw) return fallback;

    return JSON.parse(raw);
  } catch (error) {
    console.error(`Không đọc được ${key}:`, error);
    return fallback;
  }
}

function readFallbackInvoice() {
  const storedInvoice = readJsonFromLocalStorage('lastBookingInvoice', null);

  if (storedInvoice) {
    return storedInvoice;
  }

  const selectedRoom = readJsonFromLocalStorage('selectedRoom', null);

  const guest = readJsonFromLocalStorage('currentGuest', {
    fullName: '',
    email: '',
    phone: '',
    cccd: '',
    address: ''
  });

  const services = readJsonFromLocalStorage('selectedBookingServices', []);

  const roomAmount = getStoredNumber('bookingRoomAmount', 0);
  const serviceAmount = getStoredNumber('bookingServiceAmount', 0);

  const totalBeforePromo = getStoredNumber(
    'bookingTotalBeforePromo',
    roomAmount + serviceAmount
  );

  const amountPaidToday = getStoredNumber('lastBookingTotal', totalBeforePromo);

  return {
    bookingDate: new Date().toISOString(),

    guest,

    selectedRoom,

    services,

    roomAmount,
    serviceAmount,
    totalBeforePromo,
    discountAmount: 0,

    finalOrderAmount: totalBeforePromo,
    amountPaidToday,
    remainingAmount: Math.max(totalBeforePromo - amountPaidToday, 0),

    paymentPlan: amountPaidToday < totalBeforePromo ? 'DAT_COC_60' : 'THANH_TOAN_TOAN_BO',
    paymentRate: amountPaidToday < totalBeforePromo ? 60 : 100,

    paymentPlanLabel:
      amountPaidToday < totalBeforePromo
        ? 'Thanh toán trước 60%, còn lại trả tại quầy'
        : 'Thanh toán toàn bộ',

    paymentMethodCode: '',
    paymentMethodLabel: '',

    appliedPromo: null
  };
}

export default function BookingSuccess() {
  const navigate = useNavigate();
  const location = useLocation();

  const [copied, setCopied] = useState(false);

  const bookingCode =
    location.state?.maBooking ||
    localStorage.getItem('lastBookingCode') ||
    '---';

  const invoice = useMemo(() => {
    return location.state?.invoiceData || readFallbackInvoice();
  }, [location.state]);

  const selectedRoom = invoice?.selectedRoom || null;
  const guest = invoice?.guest || {};
  const services = Array.isArray(invoice?.services) ? invoice.services : [];

  const roomAmount = Number(invoice?.roomAmount || 0);
  const serviceAmount = Number(invoice?.serviceAmount || 0);

  const totalBeforePromo = Number(
    invoice?.totalBeforePromo || roomAmount + serviceAmount
  );

  const discountAmount = Number(invoice?.discountAmount || 0);

  const finalOrderAmount = Number(
    invoice?.finalOrderAmount ||
    invoice?.finalTotalAmount ||
    Math.max(totalBeforePromo - discountAmount, 0)
  );

  const amountPaidToday = Number(
    invoice?.amountPaidToday ||
    invoice?.finalTotalAmount ||
    invoice?.totalAmount ||
    getStoredNumber('lastBookingTotal', finalOrderAmount)
  );

  const remainingAmount = Number(
    invoice?.remainingAmount ??
    Math.max(finalOrderAmount - amountPaidToday, 0)
  );

  const paymentPlan = invoice?.paymentPlan || (
    remainingAmount > 0 ? 'DAT_COC_60' : 'THANH_TOAN_TOAN_BO'
  );

  const paymentRate = Number(
    invoice?.paymentRate || (paymentPlan === 'DAT_COC_60' ? 60 : 100)
  );

  const paymentPlanLabel =
    invoice?.paymentPlanLabel ||
    (
      paymentPlan === 'DAT_COC_60'
        ? 'Thanh toán trước 60%, còn lại trả tại quầy'
        : 'Thanh toán toàn bộ'
    );

  const paymentMethodLabel = invoice?.paymentMethodLabel || '---';

  const appliedPromo = invoice?.appliedPromo || null;

  const bookingDate = invoice?.bookingDate || new Date().toISOString();

  const nights = selectedRoom?.nights || 1;
  const guests = selectedRoom?.guests || 1;

  const handleCopyBookingCode = async () => {
    try {
      await navigator.clipboard.writeText(bookingCode);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch (error) {
      console.error('Không copy được mã booking:', error);
    }
  };

  return (
    <div style={{ background: '#f5f7fb', minHeight: '100vh' }}>
      <main style={{ maxWidth: '980px', margin: '0 auto', padding: '28px 16px 48px' }}>
        <div
          style={{
            background: '#ffffff',
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: '0 8px 30px rgba(15, 23, 42, 0.08)',
            border: '1px solid #e5e7eb'
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#ffffff',
              padding: '22px 28px'
            }}
          >
            <div style={{ fontSize: '22px', fontWeight: 800, marginBottom: '6px' }}>
              Đặt phòng thành công
            </div>

            <div style={{ fontSize: '14px', opacity: 0.95 }}>
              Cảm ơn bạn đã lựa chọn The Imperial Hanoi Hotel.
            </div>
          </div>

          <div style={{ padding: '28px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '16px',
                flexWrap: 'wrap',
                alignItems: 'flex-start',
                marginBottom: '24px'
              }}
            >
              <div>
                <div
                  style={{
                    color: '#6b7280',
                    fontSize: '14px',
                    fontWeight: 700,
                    marginBottom: '8px',
                    textTransform: 'uppercase'
                  }}
                >
                  Mã đặt phòng
                </div>

                <div
                  style={{
                    fontSize: '44px',
                    fontWeight: 900,
                    color: '#111827',
                    lineHeight: 1
                  }}
                >
                  {bookingCode}
                </div>

                <div style={{ marginTop: '12px', fontSize: '14px', color: '#4b5563' }}>
                  Ngày đặt: <strong>{formatDateTime(bookingDate)}</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyBookingCode}
                style={{
                  border: '1px solid #d1d5db',
                  background: '#fff',
                  borderRadius: '10px',
                  padding: '12px 18px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  color: '#111827'
                }}
              >
                {copied ? 'Đã copy' : 'Copy mã booking'}
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px',
                marginBottom: '24px'
              }}
            >
              <div
                style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '16px',
                  padding: '20px',
                  background: '#fff'
                }}
              >
                <div
                  style={{
                    fontSize: '20px',
                    fontWeight: 800,
                    marginBottom: '18px',
                    color: '#111827'
                  }}
                >
                  Thông tin khách hàng
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '14px'
                  }}
                >
                  <div>
                    <div style={{ color: '#6b7280', fontSize: '13px', marginBottom: '4px' }}>
                      Họ và tên
                    </div>

                    <div style={{ fontWeight: 700, color: '#111827' }}>
                      {guest.fullName || '---'}
                    </div>
                  </div>

                  <div>
                    <div style={{ color: '#6b7280', fontSize: '13px', marginBottom: '4px' }}>
                      CCCD / Passport
                    </div>

                    <div style={{ fontWeight: 700, color: '#111827' }}>
                      {guest.cccd || '---'}
                    </div>
                  </div>

                  <div>
                    <div style={{ color: '#6b7280', fontSize: '13px', marginBottom: '4px' }}>
                      Số điện thoại
                    </div>

                    <div style={{ fontWeight: 700, color: '#111827' }}>
                      {guest.phone || '---'}
                    </div>
                  </div>

                  <div>
                    <div style={{ color: '#6b7280', fontSize: '13px', marginBottom: '4px' }}>
                      Email
                    </div>

                    <div style={{ fontWeight: 700, color: '#111827' }}>
                      {guest.email || '---'}
                    </div>
                  </div>

                  {guest.address && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div style={{ color: '#6b7280', fontSize: '13px', marginBottom: '4px' }}>
                        Địa chỉ
                      </div>

                      <div style={{ fontWeight: 700, color: '#111827' }}>
                        {guest.address}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div
                style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '16px',
                  padding: '20px',
                  background: '#fff'
                }}
              >
                <div
                  style={{
                    fontSize: '20px',
                    fontWeight: 800,
                    marginBottom: '18px',
                    color: '#111827'
                  }}
                >
                  Thông tin lưu trú
                </div>

                <div
                  style={{
                    fontSize: '28px',
                    fontWeight: 800,
                    color: '#111827',
                    marginBottom: '10px'
                  }}
                >
                  {selectedRoom?.roomName || '---'}
                </div>

                <div style={{ color: '#4b5563', marginBottom: '18px', fontWeight: 600 }}>
                  {guests} Người lớn
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '12px',
                    padding: '16px',
                    borderRadius: '14px',
                    background: '#f9fafb',
                    border: '1px solid #e5e7eb'
                  }}
                >
                  <div>
                    <div style={{ color: '#6b7280', fontSize: '13px', marginBottom: '4px' }}>
                      Nhận phòng
                    </div>

                    <div style={{ fontWeight: 800, fontSize: '18px', color: '#111827' }}>
                      {formatDate(selectedRoom?.checkIn)}
                    </div>

                    <div style={{ color: '#9ca3af', fontSize: '13px', marginTop: '3px' }}>
                      Sau 14:00
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: '#6b7280', fontSize: '13px', marginBottom: '4px' }}>
                      Trả phòng
                    </div>

                    <div style={{ fontWeight: 800, fontSize: '18px', color: '#111827' }}>
                      {formatDate(selectedRoom?.checkOut)}
                    </div>

                    <div style={{ color: '#9ca3af', fontSize: '13px', marginTop: '3px' }}>
                      Trước 12:00
                    </div>
                  </div>

                  <div
                    style={{
                      gridColumn: '1 / -1',
                      marginTop: '6px',
                      color: '#4b5563',
                      fontWeight: 600
                    }}
                  >
                    Thời gian lưu trú:{' '}
                    {selectedRoom?.bookingType === 'trong_ngay' ? 'Trong ngày' : `${nights} đêm`}
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: '16px',
                overflow: 'hidden',
                marginBottom: '24px',
                background: '#fff'
              }}
            >
              <div
                style={{
                  padding: '18px 20px',
                  borderBottom: '1px solid #e5e7eb',
                  fontSize: '20px',
                  fontWeight: 800,
                  color: '#111827',
                  background: '#f9fafb'
                }}
              >
                Hóa đơn chi tiết
              </div>

              <div style={{ padding: '18px 20px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                    <span style={{ color: '#4b5563' }}>Tiền phòng</span>

                    <strong style={{ color: '#111827' }}>
                      {formatCurrency(roomAmount)}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                    <span style={{ color: '#4b5563' }}>Dịch vụ thêm</span>

                    <strong style={{ color: '#111827' }}>
                      {formatCurrency(serviceAmount)}
                    </strong>
                  </div>

                  {services.length > 0 && (
                    <div
                      style={{
                        marginTop: '4px',
                        paddingTop: '12px',
                        borderTop: '1px dashed #d1d5db'
                      }}
                    >
                      {services.map((service, index) => (
                        <div
                          key={`${service._id || service.maDichVu || 'service'}-${index}`}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '16px',
                            marginBottom: '10px',
                            color: '#4b5563',
                            fontSize: '14px'
                          }}
                        >
                          <span>
                            {service.tenDichVu} x {service.soLuong}
                            {service.donViTinh ? ` (${service.donViTinh})` : ''}
                          </span>

                          <strong style={{ color: '#111827' }}>
                            {formatCurrency(service.thanhTien)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '16px',
                      paddingTop: '12px',
                      borderTop: '1px dashed #d1d5db'
                    }}
                  >
                    <span style={{ color: '#4b5563' }}>Tổng tạm tính</span>

                    <strong style={{ color: '#111827' }}>
                      {formatCurrency(totalBeforePromo)}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                    <span style={{ color: '#4b5563' }}>Mã khuyến mãi</span>

                    <strong style={{ color: '#111827', textAlign: 'right' }}>
                      {appliedPromo?.code
                        ? `${appliedPromo.code}${appliedPromo.name ? ` - ${appliedPromo.name}` : ''}`
                        : 'Không áp dụng'}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                    <span style={{ color: '#4b5563' }}>Giảm giá</span>

                    <strong style={{ color: discountAmount > 0 ? '#16a34a' : '#111827' }}>
                      {discountAmount > 0 ? `- ${formatCurrency(discountAmount)}` : formatCurrency(0)}
                    </strong>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '16px',
                      paddingTop: '12px',
                      borderTop: '1px dashed #d1d5db'
                    }}
                  >
                    <span style={{ color: '#4b5563' }}>Tổng đơn sau giảm</span>

                    <strong style={{ color: '#111827' }}>
                      {formatCurrency(finalOrderAmount)}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                    <span style={{ color: '#4b5563' }}>Hình thức thanh toán</span>

                    <strong style={{ color: '#111827', textAlign: 'right' }}>
                      {paymentPlanLabel}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                    <span style={{ color: '#4b5563' }}>Tỷ lệ thanh toán trước</span>

                    <strong style={{ color: '#111827' }}>
                      {paymentRate}%
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                    <span style={{ color: '#4b5563' }}>Phương thức thanh toán</span>

                    <strong style={{ color: '#111827', textAlign: 'right' }}>
                      {paymentMethodLabel || '---'}
                    </strong>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '16px',
                      paddingTop: '14px',
                      marginTop: '6px',
                      borderTop: '2px solid #111827'
                    }}
                  >
                    <span style={{ fontSize: '20px', fontWeight: 900, color: '#111827' }}>
                      Đã thanh toán hôm nay
                    </span>

                    <span style={{ fontSize: '30px', fontWeight: 900, color: '#16a34a' }}>
                      {formatCurrency(amountPaidToday)}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '16px',
                      paddingTop: '10px'
                    }}
                  >
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#111827' }}>
                      Còn lại thanh toán tại quầy
                    </span>

                    <span
                      style={{
                        fontSize: '24px',
                        fontWeight: 900,
                        color: remainingAmount > 0 ? '#dc2626' : '#16a34a'
                      }}
                    >
                      {formatCurrency(remainingAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                background: '#fff7ed',
                border: '1px solid #fed7aa',
                color: '#9a3412',
                borderRadius: '14px',
                padding: '16px 18px',
                marginBottom: '16px',
                fontSize: '14px',
                lineHeight: 1.7
              }}
            >
              <strong>Chính sách hủy đơn:</strong>
              <br />
              Nếu hủy trước 24 giờ so với thời gian nhận phòng, khách được hoàn 100%
              số tiền đã thanh toán. Nếu hủy sau mốc 24 giờ, số tiền hoàn được tính
              theo chính sách hoàn tiền trên tổng đơn sau khuyến mãi và không vượt quá
              số tiền khách đã thanh toán.
            </div>

            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1e3a8a',
                borderRadius: '14px',
                padding: '16px 18px',
                marginBottom: '24px',
                fontSize: '14px',
                lineHeight: 1.7
              }}
            >
              <strong>Lưu ý:</strong> Vui lòng xuất trình CCCD/Passport khi nhận phòng.
              Nếu bạn chọn thanh toán trước 60%, phần còn lại sẽ được thanh toán trực tiếp
              tại quầy lễ tân khi nhận phòng.
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => navigate('/')}
                style={{
                  flex: 1,
                  minWidth: '220px',
                  padding: '16px 18px',
                  background: '#0f172a',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                Trở về Trang chủ
              </button>

              <button
                type="button"
                onClick={() => navigate('/my-bookings')}
                style={{
                  flex: 1,
                  minWidth: '220px',
                  padding: '16px 18px',
                  background: '#ffffff',
                  color: '#111827',
                  border: '1px solid #d1d5db',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                Xem đơn đã đặt
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
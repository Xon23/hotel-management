import React, { useState, useEffect } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';
import styles from './InvoiceManagement.module.css';

const API_BASE_URL = 'http://localhost:8000/api';

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString('vi-VN');
}

function formatDate(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleDateString('vi-VN');
}

function formatTime(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateTime(value) {
  if (!value) return '---';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '---';

  return date.toLocaleString('vi-VN');
}

function calculateNights(checkIn, checkOut) {
  const start = new Date(checkIn);
  const end = new Date(checkOut);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 1;
  }

  const diff = end.getTime() - start.getTime();

  if (diff <= 0) return 1;

  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getPayment(booking) {
  return booking?.thanhToan || {};
}

function getCancelInfo(booking) {
  return booking?.thongTinHuy || {};
}

function getCustomerName(booking) {
  return booking?.khachHangId?.hoTen || 'Khách vãng lai';
}

function getCustomerPhone(booking) {
  return booking?.khachHangId?.sdt || 'N/A';
}

function getCustomerEmail(booking) {
  return booking?.khachHangId?.email || 'N/A';
}

function getRoomCode(booking) {
  return booking?.phongId?.maPhong || 'N/A';
}

function getRoomType(booking) {
  return (
    booking?.phongId?.loaiPhong?.tenLoai ||
    booking?.phongId?.loaiPhong?.tenLoaiPhong ||
    booking?.phongId?.loaiPhong?.ten ||
    booking?.phongId?.tenLoaiPhong ||
    'Chưa rõ loại phòng'
  );
}

function getPaidAmount(booking) {
  const payment = getPayment(booking);
  const total = Number(payment?.tongTienPhaiTra || 0);

  if (Number(payment?.soTienDaThanhToan || 0) > 0) {
    return Number(payment.soTienDaThanhToan);
  }

  if (payment?.trangThaiThanhToan === 'DA_THANH_TOAN') {
    return total;
  }

  return 0;
}

function getRemainingAmount(booking) {
  const payment = getPayment(booking);

  if (payment?.soTienConLai !== undefined) {
    return Number(payment.soTienConLai || 0);
  }

  return Math.max(Number(payment?.tongTienPhaiTra || 0) - getPaidAmount(booking), 0);
}

function getPaymentMethodText(method) {
  if (method === 'THE') return 'THẺ';
  if (method === 'CHUYEN_KHOAN') return 'CHUYỂN KHOẢN';
  if (method === 'TIEN_MAT') return 'TIỀN MẶT';

  return method || 'CHƯA RÕ';
}

function getPaymentPlanText(booking) {
  const plan = getPayment(booking)?.hinhThucThanhToan;

  if (plan === 'DAT_COC_60') return 'ĐẶT CỌC 60%';
  if (plan === 'THANH_TOAN_TOAN_BO') return 'THANH TOÁN 100%';

  return 'CHƯA RÕ';
}

function getPaymentStatusInfo(booking) {
  const payment = getPayment(booking);
  const cancelInfo = getCancelInfo(booking);

  const bookingStatus = booking?.trangThaiBooking;
  const paymentStatus = payment?.trangThaiThanhToan;
  const remaining = getRemainingAmount(booking);

  if (bookingStatus === 'DA_HUY' && cancelInfo?.trangThaiHoanTien === 'DA_HOAN') {
    return {
      text: 'ĐÃ HỦY / ĐÃ HOÀN',
      className: styles.statusPaid,
      color: '#22c55e',
      isDebt: false,
    };
  }

  if (bookingStatus === 'DA_HUY' && cancelInfo?.trangThaiHoanTien === 'KHONG_HOAN') {
    return {
      text: 'ĐÃ HỦY / KHÔNG HOÀN',
      className: styles.statusUnpaid,
      color: '#ef4444',
      isDebt: false,
    };
  }

  if (bookingStatus === 'CHO_XAC_NHAN_HUY') {
    return {
      text: 'CHỜ XỬ LÝ HỦY',
      className: styles.statusUnpaid,
      color: '#f59e0b',
      isDebt: false,
    };
  }

  if (bookingStatus === 'DANG_XU_LY_HOAN_TIEN') {
    return {
      text: 'ĐANG HOÀN TIỀN',
      className: styles.statusUnpaid,
      color: '#eab308',
      isDebt: false,
    };
  }

  if (paymentStatus === 'DA_THANH_TOAN' || remaining <= 0) {
    return {
      text: 'ĐÃ THANH TOÁN',
      className: styles.statusPaid,
      color: '#10b981',
      isDebt: false,
    };
  }

  if (paymentStatus === 'THANH_TOAN_MOT_PHAN') {
    return {
      text: `ĐÃ CỌC - CÒN ${formatCurrency(remaining)}`,
      className: styles.statusUnpaid,
      color: '#f59e0b',
      isDebt: true,
    };
  }

  return {
    text: 'CHƯA THANH TOÁN',
    className: styles.statusUnpaid,
    color: '#ef4444',
    isDebt: true,
  };
}

function buildServices(booking) {
  const services = Array.isArray(booking?.dichVuSuDung) ? booking.dichVuSuDung : [];

  return services.map((service, index) => {
    const serviceDoc = service?.dichVuId || {};

    return {
      id: String(index + 1).padStart(2, '0'),
      name:
        service?.tenDichVuSnapshot ||
        serviceDoc?.tenDichVu ||
        service?.tenDichVu ||
        'Dịch vụ',
      sub: `MÃ: ${serviceDoc?.maDichVu || service?.maDichVu || 'N/A'}`,
      price: Number(service?.donGia || serviceDoc?.giaDichVu || 0),
      qty: Number(service?.soLuong || 1),
      total: Number(service?.thanhTien || 0),
    };
  });
}

function buildTransactions(booking) {
  const payment = getPayment(booking);
  const cancelInfo = getCancelInfo(booking);

  const paidAmount = getPaidAmount(booking);
  const deskPayments = Array.isArray(payment?.lichSuThuTaiQuay)
    ? payment.lichSuThuTaiQuay
    : [];

  const deskTotal = deskPayments.reduce((sum, item) => {
    return sum + Number(item?.soTien || 0);
  }, 0);

  const firstPayment = Math.max(paidAmount - deskTotal, 0);

  const transactions = [];

  if (firstPayment > 0) {
    transactions.push({
      icon: 'payments',
      name: getPaymentPlanText(booking),
      time: formatDateTime(payment?.ngayThanhToan || booking?.createdAt),
      amount: firstPayment,
      type: 'IN',
      method: getPaymentMethodText(payment?.phuongThuc),
    });
  }

  deskPayments.forEach((item) => {
    transactions.push({
      icon: 'point_of_sale',
      name: item?.loaiThu || 'Thu tại quầy',
      time: formatDateTime(item?.thoiGian),
      amount: Number(item?.soTien || 0),
      type: 'IN',
      method: getPaymentMethodText(item?.phuongThuc),
    });
  });

  if (booking?.trangThaiBooking === 'DA_HUY' && Number(cancelInfo?.soTienHoan || 0) > 0) {
    transactions.push({
      icon: 'keyboard_return',
      name: 'Hoàn tiền cho khách',
      time: formatDateTime(cancelInfo?.ngayHoanTien),
      amount: Number(cancelInfo?.soTienHoan || 0),
      type: 'OUT',
      method: cancelInfo?.maGiaoDichHoanTien || 'Không có mã GD',
    });
  }

  return transactions;
}

function normalizeInvoice(booking) {
  const payment = getPayment(booking);
  const cancelInfo = getCancelInfo(booking);
  const statusInfo = getPaymentStatusInfo(booking);

  const roomAmount = Number(payment?.tongTienPhong || 0);
  const serviceAmount = Number(payment?.tongTienDichVu || 0);
  const beforeDiscount = Number(
    payment?.tongTienTruocGiam ||
    roomAmount + serviceAmount
  );

  const discount = Number(booking?.tienGiamGia || 0);
  const extraFee = Number(payment?.tongPhuThu || 0);
  const finalTotal = Number(payment?.tongTienPhaiTra || 0);
  const paidAmount = getPaidAmount(booking);
  const remainingAmount = getRemainingAmount(booking);
  const refundAmount = Number(cancelInfo?.soTienHoan || 0);

  const nights = calculateNights(booking?.ngayNhanPhong, booking?.ngayTraPhong);

  return {
    raw: booking,

    id: booking?.maBooking || booking?._id,
    payer: getCustomerName(booking),
    phone: getCustomerPhone(booking),
    email: getCustomerEmail(booking),
    taxCode: 'Không xuất HĐ GTGT',

    bookingId: booking?.maBooking || booking?._id,
    room: getRoomCode(booking),
    roomType: getRoomType(booking),

    schedule: `${formatDate(booking?.ngayNhanPhong)} - ${formatDate(booking?.ngayTraPhong)}`,
    checkIn: formatDate(booking?.ngayNhanPhong),
    checkOut: formatDate(booking?.ngayTraPhong),
    nights,
    guests: `${booking?.soKhach || 1} Người`,

    date: formatDate(booking?.createdAt),
    time: formatTime(booking?.createdAt),

    totalAmount: finalTotal,
    paidAmount,
    remainingAmount,
    refundAmount,

    roomAmount,
    serviceAmount,
    beforeDiscount,
    discount,
    extraFee,

    status: statusInfo.text,
    statusClass: statusInfo.className,
    statusColor: statusInfo.color,
    isDebt: statusInfo.isDebt,

    bookingStatus: booking?.trangThaiBooking,
    paymentStatus: payment?.trangThaiThanhToan || '',
    refundStatus: cancelInfo?.trangThaiHoanTien || '',
    cancelRequestStatus: cancelInfo?.trangThaiYeuCau || '',

    method: getPaymentMethodText(payment?.phuongThuc),
    paymentPlanText: getPaymentPlanText(booking),
    paymentRate: payment?.tyLeThanhToanTruoc || '',
    creator: 'HỆ THỐNG',

    services: buildServices(booking),
    transactions: buildTransactions(booking),

    cancelInfo,

    summary: {
      roomAmount,
      serviceAmount,
      beforeDiscount,
      discountLabel: booking?.maKhuyenMaiApDung || booking?.maGiamGiaDaDung || '',
      discountValue: discount,
      extraFee,
      tax: 0,
      finalTotal,
      paidAmount,
      remainingAmount,
      refundAmount,
      netCollected: Math.max(paidAmount - refundAmount, 0),
    },
  };
}

export default function InvoiceManagement() {
  const [searchTerm, setSearchTerm] = useState('');

  const [viewingInvoice, setViewingInvoice] = useState(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchInvoices = async () => {
    setLoading(true);

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể tải danh sách hóa đơn');
      }

      const formattedData = (result.data || []).map(normalizeInvoice);

      setInvoices(formattedData);
    } catch (error) {
      console.error('Lỗi khi tải hóa đơn:', error);
      alert(error.message || 'Lỗi khi tải hóa đơn');
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const filteredInvoices = invoices.filter((invoice) => {
    const keyword = searchTerm.trim().toLowerCase();

    if (!keyword) return true;

    return (
      invoice.id.toLowerCase().includes(keyword) ||
      invoice.bookingId.toLowerCase().includes(keyword) ||
      invoice.payer.toLowerCase().includes(keyword) ||
      invoice.phone.toLowerCase().includes(keyword) ||
      invoice.email.toLowerCase().includes(keyword) ||
      invoice.room.toLowerCase().includes(keyword) ||
      invoice.status.toLowerCase().includes(keyword) ||
      invoice.paymentPlanText.toLowerCase().includes(keyword)
    );
  });

  const tongDaThu = invoices.reduce((sum, invoice) => {
    if (invoice.bookingStatus === 'DA_HUY') {
      return sum;
    }

    return sum + Number(invoice.paidAmount || 0);
  }, 0);

  const tongCongNo = invoices.reduce((sum, invoice) => {
    if (invoice.bookingStatus === 'DA_HUY') {
      return sum;
    }

    return sum + Number(invoice.remainingAmount || 0);
  }, 0);

  const tongDaHoan = invoices.reduce((sum, invoice) => {
    return sum + Number(invoice.refundAmount || 0);
  }, 0);

  const handlePrintInvoice = () => {
    window.print();
  };

  const handleSendInvoiceEmail = () => {
    alert('Chức năng gửi hóa đơn email cần thêm API backend riêng. Hiện tại hóa đơn đã có đủ dữ liệu để in/xem.');
  };

  return (
    <AdminLayout activeItem="invoices">
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Invoice Management</h1>

          <p className={styles.pageSubtitle}>
            Danh sách hóa đơn, tiền đã thu, công nợ, đặt cọc 60% và hoàn tiền của khách hàng.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            type="button"
            className={styles.btnExport}
            onClick={fetchInvoices}
          >
            <span className="material-symbols-outlined">refresh</span>
            LÀM MỚI
          </button>

          <button
            type="button"
            className={styles.btnExport}
            onClick={() => setIsExportModalOpen(true)}
          >
            <span className="material-symbols-outlined">download</span>
            XUẤT BÁO CÁO
          </button>
        </div>
      </div>

      <div className={styles.searchAndStatsRow}>
        <div className={styles.searchBar}>
          <span className="material-symbols-outlined">search</span>

          <input
            type="text"
            placeholder="Tìm mã hóa đơn, booking, khách hàng, SĐT, email, phòng, trạng thái..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div
          className={styles.financialSummaryWrap}
          style={{ display: 'flex', gap: '18px', flexWrap: 'wrap' }}
        >
          <div className={styles.statBoxGreen}>
            <span>ĐÃ THU:</span>{' '}
            <strong>{formatCurrency(tongDaThu)}</strong>
          </div>

          <div className={styles.statBoxRed}>
            <span>CÔNG NỢ:</span>{' '}
            <strong>{formatCurrency(tongCongNo)}</strong>
          </div>

          <div style={{ color: '#f59e0b', fontWeight: 900 }}>
            <span>ĐÃ HOÀN:</span>{' '}
            <strong>{formatCurrency(tongDaHoan)}</strong>
          </div>
        </div>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.invoiceTable}>
          <thead>
            <tr>
              <th style={{ width: '14%' }}>MÃ HÓA ĐƠN</th>
              <th style={{ width: '24%' }}>NGƯỜI THANH TOÁN</th>
              <th style={{ width: '15%' }}>NGÀY LẬP</th>
              <th style={{ width: '17%' }}>TỔNG TIỀN</th>
              <th style={{ width: '20%' }}>TRẠNG THÁI PHÍ</th>
              <th style={{ width: '10%', textAlign: 'center' }}>THAO TÁC</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>
                  Đang tải dữ liệu hóa đơn...
                </td>
              </tr>
            ) : filteredInvoices.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>
                  Chưa có hóa đơn nào trong hệ thống.
                </td>
              </tr>
            ) : (
              filteredInvoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td className={invoice.isDebt ? styles.invoiceIdDebt : styles.invoiceIdNormal}>
                    {invoice.id}

                    <div className={styles.timeSubText}>
                      Room: {invoice.room}
                    </div>
                  </td>

                  <td>
                    <div className={styles.payerName}>
                      {invoice.payer}
                    </div>

                    <div className={styles.bookingLinkRow}>
                      <span className="material-symbols-outlined">link</span>
                      <span>Booking: {invoice.bookingId}</span>
                    </div>

                    <div className={styles.timeSubText}>
                      {invoice.phone}
                    </div>
                  </td>

                  <td>
                    <div className={styles.dateText}>
                      {invoice.date}
                    </div>

                    <div className={styles.timeSubText}>
                      {invoice.time}
                    </div>

                    <div className={styles.timeSubText}>
                      {invoice.schedule}
                    </div>
                  </td>

                  <td>
                    <div className={`${styles.amountText} ${invoice.isDebt ? styles.amountRed : ''}`}>
                      {formatNumber(invoice.totalAmount)}
                    </div>

                    <div className={styles.timeSubText} style={{ color: '#10b981' }}>
                      Đã thu: {formatCurrency(invoice.paidAmount)}
                    </div>

                    {invoice.remainingAmount > 0 && invoice.bookingStatus !== 'DA_HUY' && (
                      <div className={styles.timeSubText} style={{ color: '#f59e0b' }}>
                        Còn lại: {formatCurrency(invoice.remainingAmount)}
                      </div>
                    )}

                    {invoice.refundAmount > 0 && (
                      <div className={styles.timeSubText} style={{ color: '#f59e0b' }}>
                        Đã hoàn: {formatCurrency(invoice.refundAmount)}
                      </div>
                    )}
                  </td>

                  <td>
                    <span
                      className={`${styles.badgeStatusBase} ${invoice.statusClass}`}
                      style={{
                        color: invoice.statusColor,
                        borderColor: invoice.statusColor,
                      }}
                    >
                      {invoice.status}
                    </span>

                    <div className={styles.methodSubText}>
                      {invoice.method}
                    </div>

                    <div className={styles.timeSubText}>
                      {invoice.paymentPlanText}
                    </div>
                  </td>

                  <td>
                    <div className={styles.actionsCell}>
                      <button
                        type="button"
                        className={styles.actionBtnRow}
                        title="Xem chi tiết"
                        onClick={() => setViewingInvoice(invoice)}
                      >
                        <span className="material-symbols-outlined">visibility</span>
                      </button>

                      <button
                        type="button"
                        className={styles.actionBtnRow}
                        title="In hóa đơn"
                        onClick={() => {
                          setViewingInvoice(invoice);
                          setTimeout(() => window.print(), 200);
                        }}
                      >
                        <span className="material-symbols-outlined">print</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className={styles.paginationRow}>
          <span>
            Hiển thị 1 - {filteredInvoices.length} của {filteredInvoices.length} hóa đơn
          </span>

          <div className={styles.btnPaginationGroup}>
            <button type="button" disabled>Trước</button>
            <button type="button" className={styles.activePage}>1</button>
            <button type="button" disabled>Sau</button>
          </div>
        </div>
      </div>

      {viewingInvoice && (
        <div className={styles.modalOverlay}>
          <div className={styles.invoiceModalCard}>
            <div className={styles.invoiceHeader}>
              <div className={styles.invoiceHeaderLeft}>
                <span
                  className="material-symbols-outlined"
                  style={{ color: '#d4af37', fontSize: '28px' }}
                >
                  receipt_long
                </span>

                <div>
                  <div className={styles.invoiceHeaderTitleRow}>
                    <h3>
                      HÓA ĐƠN DỊCH VỤ - {viewingInvoice.id}
                    </h3>

                    <span
                      className={`${styles.badgeStatusBase} ${viewingInvoice.statusClass}`}
                      style={{
                        marginLeft: '1rem',
                        color: viewingInvoice.statusColor,
                        borderColor: viewingInvoice.statusColor,
                      }}
                    >
                      {viewingInvoice.status}
                    </span>
                  </div>

                  <p className={styles.invoiceHeaderSub}>
                    NGÀY LẬP: {viewingInvoice.date} {viewingInvoice.time} | LẬP BỞI: {viewingInvoice.creator || 'HỆ THỐNG'}
                  </p>
                </div>
              </div>

              <div className={styles.invoiceHeaderActions}>
                <button
                  type="button"
                  className={styles.btnIconOutline}
                  title="In hóa đơn"
                  onClick={handlePrintInvoice}
                >
                  <span className="material-symbols-outlined">print</span>
                </button>

                <button
                  type="button"
                  className={styles.btnCloseIcon}
                  onClick={() => setViewingInvoice(null)}
                >
                  ×
                </button>
              </div>
            </div>

            <div className={styles.invoiceBody}>
              <div className={styles.invoiceInfoGrid}>
                <div className={styles.invoiceInfoBlock}>
                  <h6>
                    <span className="material-symbols-outlined">person</span>
                    THÔNG TIN THANH TOÁN
                  </h6>

                  <div className={styles.infoLine}>
                    <span>KHÁCH HÀNG:</span>
                    <strong>{viewingInvoice.payer}</strong>
                  </div>

                  <div className={styles.infoLine}>
                    <span>SỐ ĐIỆN THOẠI:</span>
                    <strong>{viewingInvoice.phone || 'N/A'}</strong>
                  </div>

                  <div className={styles.infoLine}>
                    <span>EMAIL:</span>
                    <strong>{viewingInvoice.email || 'N/A'}</strong>
                  </div>

                  <div className={styles.infoLine}>
                    <span>MÃ SỐ THUẾ:</span>
                    <strong>{viewingInvoice.taxCode || 'Không xuất HĐ GTGT'}</strong>
                  </div>
                </div>

                <div className={styles.invoiceInfoBlock}>
                  <h6>
                    <span className="material-symbols-outlined">hotel</span>
                    THÔNG TIN ĐƠN PHÒNG
                  </h6>

                  <div className={styles.infoLine}>
                    <span>MÃ BOOKING:</span>
                    <strong className={styles.highlightGold}>{viewingInvoice.bookingId}</strong>
                  </div>

                  <div className={styles.infoLine}>
                    <span>PHÒNG:</span>
                    <strong>{viewingInvoice.room} - {viewingInvoice.roomType}</strong>
                  </div>

                  <div className={styles.infoLine}>
                    <span>LỊCH TRÌNH:</span>
                    <strong>{viewingInvoice.schedule}</strong>
                  </div>

                  <div className={styles.infoLine}>
                    <span>SỐ KHÁCH:</span>
                    <strong>{viewingInvoice.guests}</strong>
                  </div>

                  <div className={styles.infoLine}>
                    <span>HÌNH THỨC:</span>
                    <strong>{viewingInvoice.paymentPlanText}</strong>
                  </div>
                </div>
              </div>

              <div className={styles.invoiceServiceSection}>
                <h6>CHI TIẾT DỊCH VỤ SỬ DỤNG</h6>

                <table className={styles.serviceTable}>
                  <thead>
                    <tr>
                      <th style={{ width: '8%' }}>STT</th>
                      <th style={{ width: '45%' }}>NỘI DUNG CHI TIẾT</th>
                      <th style={{ width: '15%', textAlign: 'right' }}>ĐƠN GIÁ</th>
                      <th style={{ width: '12%', textAlign: 'center' }}>SỐ LƯỢNG</th>
                      <th style={{ width: '20%', textAlign: 'right' }}>THÀNH TIỀN (VND)</th>
                    </tr>
                  </thead>

                  <tbody>
                    <tr>
                      <td style={{ color: '#4b5563' }}>00</td>

                      <td>
                        <div className={styles.serviceName}>
                          Tiền phòng: {viewingInvoice.room}
                        </div>

                        <div className={styles.serviceSub}>
                          THỜI GIAN: {viewingInvoice.schedule} • {viewingInvoice.nights} ĐÊM
                        </div>
                      </td>

                      <td style={{ textAlign: 'right' }}>-</td>
                      <td style={{ textAlign: 'center' }}>{viewingInvoice.nights}</td>

                      <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#fff' }}>
                        {formatNumber(viewingInvoice.summary.roomAmount)}
                      </td>
                    </tr>

                    {viewingInvoice.services.length > 0 ? (
                      viewingInvoice.services.map((service) => (
                        <tr key={service.id}>
                          <td style={{ color: '#4b5563' }}>
                            {service.id}
                          </td>

                          <td>
                            <div className={styles.serviceName}>
                              {service.name}
                            </div>

                            <div className={styles.serviceSub}>
                              {service.sub}
                            </div>
                          </td>

                          <td style={{ textAlign: 'right' }}>
                            {service.price === 0 ? '-' : formatNumber(service.price)}
                          </td>

                          <td style={{ textAlign: 'center' }}>
                            {service.qty}
                          </td>

                          <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#fff' }}>
                            {formatNumber(service.total)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', color: '#6b7280', fontStyle: 'italic' }}>
                          Không có dịch vụ thêm.
                        </td>
                      </tr>
                    )}

                    {viewingInvoice.summary.extraFee > 0 && (
                      <tr>
                        <td style={{ color: '#4b5563' }}>99</td>

                        <td>
                          <div className={styles.serviceName}>
                            Phụ thu phát sinh
                          </div>

                          <div className={styles.serviceSub}>
                            Phụ thu tại quầy / checkout muộn
                          </div>
                        </td>

                        <td style={{ textAlign: 'right' }}>-</td>
                        <td style={{ textAlign: 'center' }}>1</td>

                        <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#fff' }}>
                          {formatNumber(viewingInvoice.summary.extraFee)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className={styles.invoiceFooterGrid}>
                <div className={styles.transactionColumn}>
                  <h6>LỊCH SỬ GIAO DỊCH</h6>

                  {viewingInvoice.transactions.length > 0 ? (
                    viewingInvoice.transactions.map((transaction, index) => (
                      <div key={`${transaction.name}-${index}`} className={styles.txCard}>
                        <div className={styles.txIconBox}>
                          <span className="material-symbols-outlined">
                            {transaction.icon}
                          </span>
                        </div>

                        <div className={styles.txInfo}>
                          <div className={styles.txName}>
                            {transaction.name}
                          </div>

                          <div className={styles.txTime}>
                            {transaction.time} • {transaction.method}
                          </div>
                        </div>

                        <div
                          className={styles.txAmount}
                          style={{
                            color: transaction.type === 'OUT' ? '#ef4444' : '#10b981',
                          }}
                        >
                          {transaction.type === 'OUT' ? '- ' : '+ '}
                          {formatCurrency(transaction.amount)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p style={{ color: '#6b7280', fontSize: '12px' }}>
                      Chưa ghi nhận giao dịch thanh toán.
                    </p>
                  )}
                </div>

                <div className={styles.summaryColumn}>
                  <div className={styles.summaryRow}>
                    <span>TIỀN PHÒNG</span>
                    <strong>{formatNumber(viewingInvoice.summary.roomAmount)}</strong>
                  </div>

                  <div className={styles.summaryRow}>
                    <span>DỊCH VỤ THÊM</span>
                    <strong>{formatNumber(viewingInvoice.summary.serviceAmount)}</strong>
                  </div>

                  <div className={styles.summaryRow}>
                    <span>TỔNG TRƯỚC GIẢM</span>
                    <strong>{formatNumber(viewingInvoice.summary.beforeDiscount)}</strong>
                  </div>

                  {viewingInvoice.summary.discountValue > 0 && (
                    <div className={styles.summaryRow} style={{ color: '#10b981' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        KHUYẾN MÃI
                        {viewingInvoice.summary.discountLabel && (
                          <span className={styles.badgeVip}>
                            {viewingInvoice.summary.discountLabel}
                          </span>
                        )}
                      </span>

                      <strong>
                        - {formatNumber(viewingInvoice.summary.discountValue)}
                      </strong>
                    </div>
                  )}

                  {viewingInvoice.summary.extraFee > 0 && (
                    <div className={styles.summaryRow} style={{ color: '#ef4444' }}>
                      <span>PHỤ THU</span>
                      <strong>{formatNumber(viewingInvoice.summary.extraFee)}</strong>
                    </div>
                  )}

                  <div className={styles.finalTotalBox}>
                    <span>TỔNG THANH TOÁN</span>
                    <h2>{formatNumber(viewingInvoice.summary.finalTotal)}</h2>
                  </div>

                  <div className={styles.summaryRow} style={{ color: '#10b981' }}>
                    <span>ĐÃ THU</span>
                    <strong>{formatNumber(viewingInvoice.summary.paidAmount)}</strong>
                  </div>

                  {viewingInvoice.summary.remainingAmount > 0 && viewingInvoice.bookingStatus !== 'DA_HUY' && (
                    <div className={styles.summaryRow} style={{ color: '#f59e0b' }}>
                      <span>CÒN LẠI PHẢI THU</span>
                      <strong>{formatNumber(viewingInvoice.summary.remainingAmount)}</strong>
                    </div>
                  )}

                  {viewingInvoice.summary.refundAmount > 0 && (
                    <div className={styles.summaryRow} style={{ color: '#ef4444' }}>
                      <span>ĐÃ HOÀN CHO KHÁCH</span>
                      <strong>- {formatNumber(viewingInvoice.summary.refundAmount)}</strong>
                    </div>
                  )}

                  {viewingInvoice.bookingStatus === 'DA_HUY' && (
                    <div
                      style={{
                        marginTop: '1rem',
                        padding: '12px',
                        borderRadius: '10px',
                        background: '#111827',
                        border: '1px solid #334155',
                        color: '#d1d5db',
                        fontSize: '12px',
                        lineHeight: 1.6,
                      }}
                    >
                      <strong style={{ color: '#f9fafb' }}>Thông tin hủy:</strong>
                      <br />
                      Lý do: {viewingInvoice.cancelInfo?.lyDo || 'Không có'}
                      <br />
                      Trạng thái hoàn tiền: {viewingInvoice.refundStatus || '---'}
                      <br />
                      Mã giao dịch: {viewingInvoice.cancelInfo?.maGiaoDichHoanTien || 'Không có'}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.invoiceActionRow}>
                <button
                  type="button"
                  className={styles.btnEmailInvoice}
                  onClick={handleSendInvoiceEmail}
                >
                  <span className="material-symbols-outlined">mail</span>
                  GỬI HÓA ĐƠN EMAIL
                </button>

                <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem' }}>
                  <button
                    type="button"
                    className={styles.btnCancel}
                    onClick={() => setViewingInvoice(null)}
                  >
                    ĐÓNG
                  </button>

                  <button
                    type="button"
                    className={styles.btnPrintLarge}
                    onClick={handlePrintInvoice}
                  >
                    <span className="material-symbols-outlined">print</span>
                    IN HÓA ĐƠN LỚN
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isExportModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.exportModalCard}>
            <div className={styles.exportHeader}>
              <div className={styles.exportHeaderTitle}>
                <span className="material-symbols-outlined" style={{ color: '#d4af37' }}>
                  query_stats
                </span>

                <h3>XUẤT BÁO CÁO TÀI CHÍNH</h3>
              </div>

              <button
                type="button"
                className={styles.btnCloseIcon}
                onClick={() => setIsExportModalOpen(false)}
              >
                ×
              </button>
            </div>

            <div className={styles.exportBody}>
              <div className={styles.formGroup}>
                <label>LOẠI BÁO CÁO</label>

                <select className={styles.selectControl}>
                  <option>Báo cáo doanh thu tổng hợp</option>
                  <option>Báo cáo công nợ khách hàng</option>
                  <option>Báo cáo đặt cọc 60%</option>
                  <option>Báo cáo hoàn tiền</option>
                </select>
              </div>

              <div className={styles.formGridTwo}>
                <div className={styles.formGroup}>
                  <label>TỪ NGÀY</label>
                  <input type="date" className={styles.inputControl} defaultValue="2026-05-01" />
                </div>

                <div className={styles.formGroup}>
                  <label>ĐẾN NGÀY</label>
                  <input type="date" className={styles.inputControl} defaultValue="2026-05-31" />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>ĐỊNH DẠNG FILE</label>

                <div className={styles.fileFormatWrap}>
                  <label className={styles.radioLabel}>
                    <input type="radio" name="format" defaultChecked />
                    <span className={styles.customRadio}></span>
                    <span className="material-symbols-outlined" style={{ color: '#10b981' }}>
                      description
                    </span>
                    Microsoft Excel (.xlsx)
                  </label>

                  <label className={styles.radioLabel}>
                    <input type="radio" name="format" />
                    <span className={styles.customRadio}></span>
                    <span className="material-symbols-outlined" style={{ color: '#ef4444' }}>
                      picture_as_pdf
                    </span>
                    PDF Document (.pdf)
                  </label>
                </div>
              </div>

              <div className={styles.exportActionRow}>
                <button
                  type="button"
                  className={styles.btnCancel}
                  onClick={() => setIsExportModalOpen(false)}
                >
                  HỦY BỎ
                </button>

                <button
                  type="button"
                  className={styles.btnDownloadNow}
                  onClick={() => alert('Cần thêm API export Excel/PDF ở backend để tải file thật.')}
                >
                  <span className="material-symbols-outlined">download</span>
                  TẢI BÁO CÁO
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
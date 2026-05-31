import React, { useEffect, useState } from 'react';
import AdminLayout from '../../../components/Admin/Layout/AdminLayout';
import styles from './AccountManagement.module.css';

export default function CancelRequestManagement() {
  const [cancelRequests, setCancelRequests] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [refundModalBooking, setRefundModalBooking] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundTransactionCode, setRefundTransactionCode] = useState('');
  const [refundNote, setRefundNote] = useState('');
  const [refundChecked, setRefundChecked] = useState(false);
  const [refundError, setRefundError] = useState('');
  const [isRefundSubmitting, setIsRefundSubmitting] = useState(false);

  const [rejectModalBooking, setRejectModalBooking] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectNote, setRejectNote] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [isRejectSubmitting, setIsRejectSubmitting] = useState(false);

  const API_BASE_URL = 'http://localhost:8000/api';

  const getHeaders = () => {
    const token = localStorage.getItem('token');

    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  };

  const fetchCancelRequests = async () => {
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/bookings/cancel-requests`, {
        method: 'GET',
        headers: getHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Không thể tải danh sách yêu cầu hủy');
      }

      setCancelRequests(result.data || []);
    } catch (error) {
      console.error('Lỗi tải danh sách yêu cầu hủy:', error);
      alert(error.message || 'Có lỗi xảy ra khi tải danh sách yêu cầu hủy');
      setCancelRequests([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCancelRequests();
  }, []);

  const formatCurrency = (value) => {
    const numberValue = Number(value || 0);
    return numberValue.toLocaleString('vi-VN') + ' đ';
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return 'Chưa có';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return 'Không hợp lệ';

    return date.toLocaleDateString('vi-VN');
  };

  const formatDateTime = (dateValue) => {
    if (!dateValue) return 'Chưa có';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return 'Không hợp lệ';

    return date.toLocaleString('vi-VN');
  };

  const getCancelInfo = (booking) => {
    return booking?.thongTinHuy || {};
  };

  const getPayment = (booking) => {
    return booking?.thanhToan || {};
  };

  const getCustomerName = (booking) => {
    return (
      booking?.khachHangId?.hoTen ||
      booking?.khachHangId?.tenKhachHang ||
      booking?.khachHang?.hoTen ||
      booking?.khachHang?.tenKhachHang ||
      booking?.customer?.hoTen ||
      booking?.customer?.tenKhachHang ||
      booking?.user?.hoTen ||
      booking?.tenKhachHang ||
      'Chưa rõ'
    );
  };

  const getCustomerPhone = (booking) => {
    return (
      booking?.khachHangId?.sdt ||
      booking?.khachHangId?.soDienThoai ||
      booking?.khachHang?.sdt ||
      booking?.khachHang?.soDienThoai ||
      booking?.customer?.sdt ||
      booking?.customer?.soDienThoai ||
      booking?.soDienThoai ||
      'Chưa có SĐT'
    );
  };

  const getCustomerEmail = (booking) => {
    return (
      booking?.thongTinHuy?.emailXacNhan ||
      booking?.khachHangId?.email ||
      booking?.khachHang?.email ||
      booking?.customer?.email ||
      booking?.email ||
      ''
    );
  };

  const getRoomName = (booking) => {
    const roomCode = booking?.phongId?.maPhong || booking?.maPhong || '';
    const roomType =
      booking?.phongId?.loaiPhong?.tenLoai ||
      booking?.phongId?.loaiPhong?.tenLoaiPhong ||
      booking?.phongId?.loaiPhong?.ten ||
      booking?.phongId?.tenLoaiPhong ||
      '';

    if (roomCode && roomType) return `${roomCode} - ${roomType}`;
    if (roomCode) return roomCode;
    if (roomType) return roomType;

    return 'Chưa có phòng';
  };

  const getBookingCode = (booking) => {
    return booking?.maBooking || booking?._id || 'Không có mã';
  };

  const getApiBookingId = (booking) => {
    return booking?.maBooking || booking?._id;
  };

  const getBookingTotal = (booking) => {
    return (
      booking?.thanhToan?.tongTienPhaiTra ||
      booking?.thanhToan?.tongTien ||
      booking?.thanhToan?.tongThanhToan ||
      booking?.thanhToan?.tongCong ||
      booking?.tongTien ||
      booking?.tongThanhToan ||
      booking?.totalAmount ||
      0
    );
  };

  const getPaidAmount = (booking) => {
    const payment = getPayment(booking);
    const total = Number(payment?.tongTienPhaiTra || 0);

    if (Number(payment?.soTienDaThanhToan || 0) > 0) {
      return Number(payment.soTienDaThanhToan);
    }

    if (payment?.trangThaiThanhToan === 'DA_THANH_TOAN') {
      return total;
    }

    return 0;
  };

  const getRemainingAmount = (booking) => {
    const payment = getPayment(booking);

    if (payment?.soTienConLai !== undefined) {
      return Number(payment.soTienConLai || 0);
    }

    return Math.max(Number(payment?.tongTienPhaiTra || 0) - getPaidAmount(booking), 0);
  };

  const getPaymentPlanLabel = (booking) => {
    const plan = booking?.thanhToan?.hinhThucThanhToan;

    if (plan === 'DAT_COC_60') return 'Thanh toán trước 60%';
    if (plan === 'THANH_TOAN_TOAN_BO') return 'Thanh toán toàn bộ';

    return 'Chưa rõ';
  };

  const getPaymentMethodLabel = (booking) => {
    const method = booking?.thanhToan?.phuongThuc;

    if (method === 'CHUYEN_KHOAN') return 'Chuyển khoản';
    if (method === 'THE') return 'Thẻ';
    if (method === 'TIEN_MAT') return 'Tiền mặt';

    return method || 'Chưa rõ';
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'CHO_XAC_NHAN':
        return 'CHỜ XÁC NHẬN';

      case 'DA_XAC_NHAN':
        return 'ĐÃ XÁC NHẬN';

      case 'DANG_LUU_TRU':
        return 'ĐANG LƯU TRÚ';

      case 'DA_TRA_PHONG':
        return 'ĐÃ TRẢ PHÒNG';

      case 'CHO_XAC_NHAN_HUY':
        return 'CHỜ XỬ LÝ HỦY';

      case 'DANG_XU_LY_HOAN_TIEN':
        return 'ĐANG XỬ LÝ HOÀN TIỀN';

      case 'DA_HUY':
        return 'ĐÃ HỦY';

      default:
        return status || 'KHÔNG RÕ';
    }
  };

  const getCancelRequestStatusText = (status) => {
    switch (status) {
      case 'CHUA_GUI':
        return 'Chưa gửi';

      case 'CHO_XAC_NHAN':
        return 'Chờ xử lý hủy';

      case 'DANG_XU_LY':
        return 'Đang xử lý hoàn tiền';

      case 'DA_HOAN_TAT':
        return 'Đã hoàn tất';

      case 'TU_CHOI':
        return 'Từ chối';

      default:
        return status || 'Chưa có';
    }
  };

  const getRefundStatusText = (status) => {
    switch (status) {
      case 'CHUA_HOAN':
        return 'Chưa hoàn tiền';

      case 'DANG_HOAN':
        return 'Đang hoàn tiền';

      case 'DA_HOAN':
        return 'Đã hoàn tiền';

      case 'KHONG_HOAN':
        return 'Không hoàn tiền';

      default:
        return 'Chưa hoàn tiền';
    }
  };

  const getStatusColor = (status, refundStatus) => {
    if (status === 'DA_HUY' && refundStatus === 'DA_HOAN') return '#22c55e';
    if (status === 'DA_HUY') return '#6b7280';
    if (status === 'DANG_XU_LY_HOAN_TIEN') return '#f59e0b';
    if (status === 'CHO_XAC_NHAN_HUY') return '#38bdf8';

    return '#9ca3af';
  };

  const openRefundModal = (booking) => {
    const cancelInfo = getCancelInfo(booking);
    const suggestedAmount = Number(cancelInfo?.soTienHoan || 0);

    setRefundModalBooking(booking);
    setRefundAmount(String(suggestedAmount));
    setRefundTransactionCode(cancelInfo?.maGiaoDichHoanTien || '');
    setRefundNote(cancelInfo?.ghiChuKeToan || '');
    setRefundChecked(false);
    setRefundError('');
  };

  const closeRefundModal = () => {
    if (isRefundSubmitting) return;

    setRefundModalBooking(null);
    setRefundAmount('');
    setRefundTransactionCode('');
    setRefundNote('');
    setRefundChecked(false);
    setRefundError('');
  };

  const openRejectModal = (booking) => {
    const cancelInfo = getCancelInfo(booking);

    setRejectModalBooking(booking);
    setRejectReason(cancelInfo?.lyDoTuChoi || '');
    setRejectNote(cancelInfo?.ghiChuKeToan || '');
    setRejectError('');
  };

  const closeRejectModal = () => {
    if (isRejectSubmitting) return;

    setRejectModalBooking(null);
    setRejectReason('');
    setRejectNote('');
    setRejectError('');
  };

  const handleCompleteRefund = async () => {
    if (!refundModalBooking) return;

    const bookingId = getApiBookingId(refundModalBooking);
    const amount = Number(refundAmount);

    if (!bookingId) {
      setRefundError('Không tìm thấy mã booking.');
      return;
    }

    if (Number.isNaN(amount) || amount < 0) {
      setRefundError('Số tiền hoàn không hợp lệ.');
      return;
    }

    if (!refundChecked) {
      setRefundError('Vui lòng xác nhận kế toán đã chuyển khoản đúng thông tin hoàn tiền.');
      return;
    }

    setIsRefundSubmitting(true);
    setRefundError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/bookings/${bookingId}/confirm-refund`,
        {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify({
            soTienHoan: amount,
            maGiaoDichHoanTien: refundTransactionCode,
            ghiChuKeToan: refundNote,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Không thể xác nhận hoàn tiền');
      }

      closeRefundModal();
      fetchCancelRequests();
    } catch (error) {
      console.error('Lỗi xác nhận hoàn tiền:', error);
      setRefundError(error.message || 'Không thể hoàn tất hoàn tiền');
    } finally {
      setIsRefundSubmitting(false);
    }
  };

  const handleRejectCancelRequest = async () => {
    if (!rejectModalBooking) return;

    const bookingId = getApiBookingId(rejectModalBooking);

    if (!bookingId) {
      setRejectError('Không tìm thấy mã booking để từ chối.');
      return;
    }

    if (!rejectReason.trim()) {
      setRejectError('Vui lòng nhập lý do từ chối yêu cầu hủy.');
      return;
    }

    setIsRejectSubmitting(true);
    setRejectError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/bookings/${bookingId}/reject-cancel-request`,
        {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify({
            lyDoTuChoi: rejectReason,
            ghiChuKeToan: rejectNote,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Không thể từ chối yêu cầu hủy');
      }

      closeRejectModal();
      fetchCancelRequests();
    } catch (error) {
      console.error('Lỗi từ chối yêu cầu hủy:', error);
      setRejectError(error.message || 'Có lỗi xảy ra khi từ chối yêu cầu hủy');
    } finally {
      setIsRejectSubmitting(false);
    }
  };

  const filteredCancelRequests = cancelRequests.filter((booking) => {
    const keyword = searchTerm.trim().toLowerCase();

    if (!keyword) return true;

    const cancelInfo = getCancelInfo(booking);

    return (
      String(booking?.maBooking || '').toLowerCase().includes(keyword) ||
      String(booking?._id || '').toLowerCase().includes(keyword) ||
      getCustomerName(booking).toLowerCase().includes(keyword) ||
      getCustomerPhone(booking).toLowerCase().includes(keyword) ||
      getCustomerEmail(booking).toLowerCase().includes(keyword) ||
      getRoomName(booking).toLowerCase().includes(keyword) ||
      String(booking?.trangThaiBooking || '').toLowerCase().includes(keyword) ||
      String(cancelInfo?.lyDo || '').toLowerCase().includes(keyword) ||
      String(cancelInfo?.nganHangHoanTien || '').toLowerCase().includes(keyword) ||
      String(cancelInfo?.stkHoanTien || '').toLowerCase().includes(keyword) ||
      String(cancelInfo?.chuTaiKhoan || '').toLowerCase().includes(keyword) ||
      String(cancelInfo?.emailXacNhan || '').toLowerCase().includes(keyword) ||
      String(cancelInfo?.trangThaiYeuCau || '').toLowerCase().includes(keyword) ||
      String(cancelInfo?.trangThaiHoanTien || '').toLowerCase().includes(keyword)
    );
  });

  return (
    <AdminLayout activeItem="cancelRequests">
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Cancel Request Management</h1>
          <p className={styles.pageSubtitle}>
            Quản lý yêu cầu hủy phòng, kiểm tra thông tin hoàn tiền và xác nhận sau khi kế toán đã chuyển khoản.
          </p>
        </div>

        <button
          type="button"
          className={styles.btnCreateAccount}
          onClick={fetchCancelRequests}
        >
          <span className="material-symbols-outlined">refresh</span>
          LÀM MỚI
        </button>
      </div>

      <div className={styles.searchBar}>
        <span className="material-symbols-outlined">search</span>
        <input
          type="text"
          placeholder="Tìm mã booking, khách hàng, phòng, ngân hàng, số tài khoản, email..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
      </div>

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
          Đang tải danh sách yêu cầu hủy...
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.accountTable}>
            <thead>
              <tr>
                <th style={{ width: '12%' }}>MÃ BOOKING</th>
                <th style={{ width: '18%' }}>KHÁCH HÀNG</th>
                <th style={{ width: '13%' }}>NGÀY YÊU CẦU</th>
                <th style={{ width: '14%' }}>TRẠNG THÁI</th>
                <th style={{ width: '16%' }}>LÝ DO HỦY</th>
                <th style={{ width: '17%' }}>THÔNG TIN HOÀN TIỀN</th>
                <th style={{ width: '10%', textAlign: 'center' }}>THAO TÁC</th>
              </tr>
            </thead>

            <tbody>
              {filteredCancelRequests.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>
                    Chưa có yêu cầu hủy phòng nào.
                  </td>
                </tr>
              ) : (
                filteredCancelRequests.map((booking) => {
                  const cancelInfo = getCancelInfo(booking);
                  const bookingCode = getBookingCode(booking);
                  const status = booking?.trangThaiBooking;
                  const refundStatus = cancelInfo?.trangThaiHoanTien;
                  const statusColor = getStatusColor(status, refundStatus);

                  return (
                    <tr key={booking?._id || bookingCode}>
                      <td className={styles.accountIdCell}>
                        {bookingCode}

                        <div className={styles.emailSubText}>
                          {getRoomName(booking)}
                        </div>

                        <div className={styles.emailSubText}>
                          Tổng: {formatCurrency(getBookingTotal(booking))}
                        </div>

                        <div className={styles.emailSubText}>
                          Đã TT: {formatCurrency(getPaidAmount(booking))}
                        </div>
                      </td>

                      <td>
                        <div className={styles.usernameText}>
                          {getCustomerName(booking)}
                        </div>

                        <div className={styles.emailSubText}>
                          {getCustomerPhone(booking)}
                        </div>

                        {getCustomerEmail(booking) && (
                          <div className={styles.emailSubText}>
                            {getCustomerEmail(booking)}
                          </div>
                        )}
                      </td>

                      <td>
                        <div className={styles.ownerText}>
                          {formatDateTime(
                            cancelInfo?.ngayYeuCauHuy ||
                            booking?.updatedAt ||
                            booking?.createdAt
                          )}
                        </div>

                        <div className={styles.emailSubText}>
                          Hoàn tiền: {formatDate(cancelInfo?.ngayHoanTien)}
                        </div>

                        {cancelInfo?.maGiaoDichHoanTien && (
                          <div className={styles.emailSubText}>
                            Mã GD: {cancelInfo.maGiaoDichHoanTien}
                          </div>
                        )}
                      </td>

                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '5px 9px',
                            borderRadius: '999px',
                            background: `${statusColor}22`,
                            color: statusColor,
                            fontSize: '11px',
                            fontWeight: 800,
                          }}
                        >
                          {getStatusText(status)}
                        </span>

                        <div className={styles.emailSubText}>
                          Yêu cầu: {getCancelRequestStatusText(cancelInfo?.trangThaiYeuCau)}
                        </div>

                        <div className={styles.emailSubText}>
                          Hoàn tiền: {getRefundStatusText(cancelInfo?.trangThaiHoanTien)}
                        </div>
                      </td>

                      <td className={styles.ownerText}>
                        {cancelInfo?.lyDo || 'Không có lý do'}

                        {cancelInfo?.lyDoTuChoi && (
                          <div className={styles.emailSubText}>
                            Từ chối: {cancelInfo.lyDoTuChoi}
                          </div>
                        )}

                        {cancelInfo?.ghiChuKeToan && (
                          <div className={styles.emailSubText}>
                            Ghi chú KT: {cancelInfo.ghiChuKeToan}
                          </div>
                        )}
                      </td>

                      <td>
                        <div className={styles.emailSubText}>
                          NH: {cancelInfo?.nganHangHoanTien || 'Chưa có'}
                        </div>

                        <div className={styles.emailSubText}>
                          STK: {cancelInfo?.stkHoanTien || 'Chưa có'}
                        </div>

                        <div className={styles.emailSubText}>
                          Chủ TK: {cancelInfo?.chuTaiKhoan || 'Chưa có'}
                        </div>

                        <div className={styles.emailSubText}>
                          Email: {cancelInfo?.emailXacNhan || getCustomerEmail(booking) || 'Chưa có'}
                        </div>

                        <div className={styles.usernameText} style={{ color: '#22c55e' }}>
                          Hoàn: {formatCurrency(cancelInfo?.soTienHoan || 0)}
                        </div>

                        <div className={styles.emailSubText}>
                          Tỷ lệ hoàn: {cancelInfo?.tyLeHoan ?? 0}%
                        </div>

                        <div className={styles.emailSubText}>
                          Phí hủy: {formatCurrency(cancelInfo?.phiHuy || 0)}
                        </div>
                      </td>

                      <td>
                        <div
                          className={styles.actionsGroup}
                          style={{
                            justifyContent: 'center',
                            flexWrap: 'wrap',
                            gap: '0.55rem',
                          }}
                        >
                          {['CHO_XAC_NHAN_HUY', 'DANG_XU_LY_HOAN_TIEN'].includes(status) && (
                            <button
                              type="button"
                              title="Xử lý và xác nhận hoàn tiền"
                              onClick={() => openRefundModal(booking)}
                              style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '12px',
                                border: 'none',
                                background: '#22c55e',
                                color: '#ffffff',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                boxShadow: '0 8px 20px rgba(34,197,94,0.35)',
                              }}
                            >
                              <span className="material-symbols-outlined">
                                payments
                              </span>
                            </button>
                          )}

                          {status !== 'DA_HUY' && (
                            <button
                              type="button"
                              title="Từ chối yêu cầu hủy"
                              onClick={() => openRejectModal(booking)}
                              style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '12px',
                                border: 'none',
                                background: '#ef4444',
                                color: '#ffffff',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                boxShadow: '0 8px 20px rgba(239,68,68,0.35)',
                              }}
                            >
                              <span className="material-symbols-outlined">
                                cancel
                              </span>
                            </button>
                          )}

                          {status === 'DA_HUY' && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                color: '#22c55e',
                                fontSize: '12px',
                                fontWeight: 800,
                              }}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                                task_alt
                              </span>
                              Đã hoàn
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          <div
            style={{
              padding: '1rem 1.25rem',
              borderTop: '1px solid #1f2937',
              color: '#9ca3af',
              fontSize: '12px',
            }}
          >
            Tổng số yêu cầu: {filteredCancelRequests.length}
          </div>
        </div>
      )}

      {refundModalBooking && (
        <RefundModal
          booking={refundModalBooking}
          refundAmount={refundAmount}
          setRefundAmount={setRefundAmount}
          refundTransactionCode={refundTransactionCode}
          setRefundTransactionCode={setRefundTransactionCode}
          refundNote={refundNote}
          setRefundNote={setRefundNote}
          refundChecked={refundChecked}
          setRefundChecked={setRefundChecked}
          refundError={refundError}
          isRefundSubmitting={isRefundSubmitting}
          onClose={closeRefundModal}
          onSubmit={handleCompleteRefund}
          helpers={{
            formatCurrency,
            formatDateTime,
            getCancelInfo,
            getCustomerName,
            getCustomerEmail,
            getRoomName,
            getPayment,
            getPaidAmount,
            getRemainingAmount,
            getPaymentPlanLabel,
            getPaymentMethodLabel,
            getBookingCode,
          }}
        />
      )}

      {rejectModalBooking && (
        <RejectModal
          booking={rejectModalBooking}
          rejectReason={rejectReason}
          setRejectReason={setRejectReason}
          rejectNote={rejectNote}
          setRejectNote={setRejectNote}
          rejectError={rejectError}
          isRejectSubmitting={isRejectSubmitting}
          onClose={closeRejectModal}
          onSubmit={handleRejectCancelRequest}
          helpers={{
            getBookingCode,
            getCustomerName,
            getRoomName,
          }}
        />
      )}
    </AdminLayout>
  );
}

function RefundModal({
  booking,
  refundAmount,
  setRefundAmount,
  refundTransactionCode,
  setRefundTransactionCode,
  refundNote,
  setRefundNote,
  refundChecked,
  setRefundChecked,
  refundError,
  isRefundSubmitting,
  onClose,
  onSubmit,
  helpers,
}) {
  const {
    formatCurrency,
    formatDateTime,
    getCancelInfo,
    getCustomerName,
    getCustomerEmail,
    getRoomName,
    getPayment,
    getPaidAmount,
    getRemainingAmount,
    getPaymentPlanLabel,
    getPaymentMethodLabel,
    getBookingCode,
  } = helpers;

  const cancelInfo = getCancelInfo(booking);
  const payment = getPayment(booking);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0,0,0,0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
      onMouseDown={onClose}
    >
      <div
        style={{
          width: 'min(920px, 100%)',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#0b1120',
          border: '1px solid #334155',
          borderRadius: '22px',
          boxShadow: '0 30px 90px rgba(0,0,0,0.45)',
          padding: '24px',
        }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '16px',
            borderBottom: '1px solid #334155',
            paddingBottom: '16px',
            marginBottom: '18px',
          }}
        >
          <div>
            <h2
              style={{
                color: '#f9fafb',
                fontSize: '24px',
                fontWeight: 900,
                margin: 0,
              }}
            >
              Xác nhận hoàn tiền
            </h2>

            <p style={{ color: '#94a3b8', margin: '6px 0 0 0' }}>
              Mã booking:{' '}
              <strong style={{ color: '#e5e7eb' }}>
                {getBookingCode(booking)}
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isRefundSubmitting}
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              border: '1px solid #334155',
              background: '#111827',
              color: '#e5e7eb',
              cursor: isRefundSubmitting ? 'not-allowed' : 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '14px',
            marginBottom: '16px',
          }}
        >
          <RefundInfoBox label="Khách hàng" value={getCustomerName(booking)} />
          <RefundInfoBox label="Email nhận xác nhận" value={cancelInfo?.emailXacNhan || getCustomerEmail(booking) || 'Chưa có'} />
          <RefundInfoBox label="Phòng" value={getRoomName(booking)} />
          <RefundInfoBox label="Ngày yêu cầu hủy" value={formatDateTime(cancelInfo?.ngayYeuCauHuy)} />
          <RefundInfoBox label="Hình thức thanh toán" value={getPaymentPlanLabel(booking)} />
          <RefundInfoBox label="Phương thức thanh toán" value={getPaymentMethodLabel(booking)} />
          <RefundInfoBox label="Lý do hủy" value={cancelInfo?.lyDo || 'Không có'} />
          <RefundInfoBox label="Trước check-in" value={`${cancelInfo?.soGioTruocCheckIn ?? 0} giờ`} />
        </div>

        <div
          style={{
            background: '#111827',
            border: '1px solid #334155',
            borderRadius: '14px',
            padding: '16px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              color: '#f9fafb',
              fontWeight: 900,
              marginBottom: '12px',
              fontSize: '16px',
            }}
          >
            Chi tiết thanh toán và hoàn tiền
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
            }}
          >
            <RefundInfoBox label="Tiền phòng" value={formatCurrency(payment?.tongTienPhong)} />
            <RefundInfoBox label="Dịch vụ thêm" value={formatCurrency(payment?.tongTienDichVu)} />
            <RefundInfoBox label="Tổng trước giảm" value={formatCurrency(payment?.tongTienTruocGiam)} />
            <RefundInfoBox label="Khuyến mãi đã giảm" value={`- ${formatCurrency(booking?.tienGiamGia)}`} highlight />
            <RefundInfoBox label="Tổng đơn sau giảm" value={formatCurrency(payment?.tongTienPhaiTra)} strong />
            <RefundInfoBox label="Đã thanh toán" value={formatCurrency(getPaidAmount(booking))} highlight strong />
            <RefundInfoBox label="Còn lại tại quầy" value={formatCurrency(getRemainingAmount(booking))} danger={getRemainingAmount(booking) > 0} />
            <RefundInfoBox label="Số tiền hoàn theo chính sách" value={formatCurrency(cancelInfo?.soTienHoan)} highlight strong />
            <RefundInfoBox label="Tỷ lệ hoàn" value={`${cancelInfo?.tyLeHoan ?? 0}%`} />
            <RefundInfoBox label="Phí hủy dự kiến" value={formatCurrency(cancelInfo?.phiHuy)} danger={Number(cancelInfo?.phiHuy || 0) > 0} />
          </div>
        </div>

        <div
          style={{
            background: '#111827',
            border: '1px solid #334155',
            borderRadius: '14px',
            padding: '16px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              color: '#f9fafb',
              fontWeight: 900,
              marginBottom: '12px',
              fontSize: '16px',
            }}
          >
            Tài khoản nhận hoàn tiền
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
            }}
          >
            <RefundInfoBox label="Ngân hàng" value={cancelInfo?.nganHangHoanTien || 'Chưa có'} />
            <RefundInfoBox label="Số tài khoản" value={cancelInfo?.stkHoanTien || 'Chưa có'} strong />
            <RefundInfoBox label="Chủ tài khoản" value={cancelInfo?.chuTaiKhoan || 'Chưa có'} />
            <RefundInfoBox label="Email xác nhận" value={cancelInfo?.emailXacNhan || getCustomerEmail(booking) || 'Chưa có'} />
          </div>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label
            style={{
              display: 'block',
              color: '#cbd5e1',
              fontSize: '13px',
              fontWeight: 800,
              marginBottom: '7px',
              textTransform: 'uppercase',
            }}
          >
            Số tiền thực tế đã chuyển khoản
          </label>

          <input
            type="number"
            value={refundAmount}
            onChange={(event) => setRefundAmount(event.target.value)}
            disabled={isRefundSubmitting}
            style={{
              width: '100%',
              borderRadius: '12px',
              border: '1px solid #334155',
              background: '#111827',
              color: '#f9fafb',
              padding: '12px',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label
            style={{
              display: 'block',
              color: '#cbd5e1',
              fontSize: '13px',
              fontWeight: 800,
              marginBottom: '7px',
              textTransform: 'uppercase',
            }}
          >
            Mã giao dịch chuyển khoản
          </label>

          <input
            type="text"
            value={refundTransactionCode}
            onChange={(event) => setRefundTransactionCode(event.target.value)}
            placeholder="VD: VCB202605270001"
            disabled={isRefundSubmitting}
            style={{
              width: '100%',
              borderRadius: '12px',
              border: '1px solid #334155',
              background: '#111827',
              color: '#f9fafb',
              padding: '12px',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label
            style={{
              display: 'block',
              color: '#cbd5e1',
              fontSize: '13px',
              fontWeight: 800,
              marginBottom: '7px',
              textTransform: 'uppercase',
            }}
          >
            Ghi chú kế toán
          </label>

          <textarea
            value={refundNote}
            onChange={(event) => setRefundNote(event.target.value)}
            placeholder="Ví dụ: Đã chuyển khoản hoàn tiền cho khách qua Vietcombank..."
            disabled={isRefundSubmitting}
            style={{
              width: '100%',
              minHeight: '92px',
              resize: 'vertical',
              borderRadius: '12px',
              border: '1px solid #334155',
              background: '#111827',
              color: '#f9fafb',
              padding: '12px',
              outline: 'none',
            }}
          />
        </div>

        <label
          style={{
            display: 'flex',
            gap: '10px',
            alignItems: 'flex-start',
            color: '#e5e7eb',
            fontSize: '14px',
            lineHeight: 1.5,
            background: '#052e16',
            border: '1px solid #166534',
            borderRadius: '12px',
            padding: '12px',
            cursor: 'pointer',
            marginBottom: '14px',
          }}
        >
          <input
            type="checkbox"
            checked={refundChecked}
            onChange={(event) => setRefundChecked(event.target.checked)}
            disabled={isRefundSubmitting}
            style={{ marginTop: '3px' }}
          />

          <span>
            Tôi xác nhận kế toán đã chuyển khoản đúng ngân hàng, đúng số tài khoản,
            đúng chủ tài khoản và đúng số tiền hoàn. Sau khi bấm hoàn thành,
            đơn sẽ chuyển sang trạng thái <strong>Đã hủy / Đã hoàn tiền</strong>
            và hệ thống gửi email xác nhận cho khách.
          </span>
        </label>

        {refundError && (
          <div
            style={{
              background: '#7f1d1d',
              color: '#fecaca',
              border: '1px solid #ef4444',
              borderRadius: '12px',
              padding: '12px',
              fontSize: '14px',
              fontWeight: 700,
              marginBottom: '14px',
            }}
          >
            {refundError}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            paddingTop: '8px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isRefundSubmitting}
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              border: '1px solid #334155',
              background: '#111827',
              color: '#e5e7eb',
              cursor: isRefundSubmitting ? 'not-allowed' : 'pointer',
              fontWeight: 800,
            }}
          >
            Hủy
          </button>

          <button
            type="button"
            onClick={onSubmit}
            disabled={isRefundSubmitting}
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              border: 'none',
              background: '#22c55e',
              color: '#ffffff',
              cursor: isRefundSubmitting ? 'not-allowed' : 'pointer',
              fontWeight: 900,
              boxShadow: '0 10px 28px rgba(34,197,94,0.35)',
              opacity: isRefundSubmitting ? 0.7 : 1,
            }}
          >
            {isRefundSubmitting ? 'Đang hoàn tất...' : 'Hoàn thành hoàn tiền'}
          </button>
        </div>
      </div>
    </div>
  );
}

function RejectModal({
  booking,
  rejectReason,
  setRejectReason,
  rejectNote,
  setRejectNote,
  rejectError,
  isRejectSubmitting,
  onClose,
  onSubmit,
  helpers,
}) {
  const {
    getBookingCode,
    getCustomerName,
    getRoomName,
  } = helpers;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0,0,0,0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
      onMouseDown={onClose}
    >
      <div
        style={{
          width: 'min(680px, 100%)',
          background: '#0b1120',
          border: '1px solid #334155',
          borderRadius: '22px',
          boxShadow: '0 30px 90px rgba(0,0,0,0.45)',
          padding: '24px',
        }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '16px',
            borderBottom: '1px solid #334155',
            paddingBottom: '16px',
            marginBottom: '18px',
          }}
        >
          <div>
            <h2
              style={{
                color: '#f9fafb',
                fontSize: '24px',
                fontWeight: 900,
                margin: 0,
              }}
            >
              Từ chối yêu cầu hủy
            </h2>

            <p style={{ color: '#94a3b8', margin: '6px 0 0 0' }}>
              Mã booking:{' '}
              <strong style={{ color: '#e5e7eb' }}>
                {getBookingCode(booking)}
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isRejectSubmitting}
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              border: '1px solid #334155',
              background: '#111827',
              color: '#e5e7eb',
              cursor: isRejectSubmitting ? 'not-allowed' : 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <RefundInfoBox label="Khách hàng" value={getCustomerName(booking)} />
          <RefundInfoBox label="Phòng" value={getRoomName(booking)} />
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label
            style={{
              display: 'block',
              color: '#cbd5e1',
              fontSize: '13px',
              fontWeight: 800,
              marginBottom: '7px',
              textTransform: 'uppercase',
            }}
          >
            Lý do từ chối
          </label>

          <textarea
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
            placeholder="Ví dụ: Đơn không đủ điều kiện hủy theo chính sách khách sạn..."
            disabled={isRejectSubmitting}
            style={{
              width: '100%',
              minHeight: '92px',
              resize: 'vertical',
              borderRadius: '12px',
              border: '1px solid #334155',
              background: '#111827',
              color: '#f9fafb',
              padding: '12px',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label
            style={{
              display: 'block',
              color: '#cbd5e1',
              fontSize: '13px',
              fontWeight: 800,
              marginBottom: '7px',
              textTransform: 'uppercase',
            }}
          >
            Ghi chú nội bộ
          </label>

          <textarea
            value={rejectNote}
            onChange={(event) => setRejectNote(event.target.value)}
            placeholder="Ghi chú kế toán nếu có..."
            disabled={isRejectSubmitting}
            style={{
              width: '100%',
              minHeight: '80px',
              resize: 'vertical',
              borderRadius: '12px',
              border: '1px solid #334155',
              background: '#111827',
              color: '#f9fafb',
              padding: '12px',
              outline: 'none',
            }}
          />
        </div>

        {rejectError && (
          <div
            style={{
              background: '#7f1d1d',
              color: '#fecaca',
              border: '1px solid #ef4444',
              borderRadius: '12px',
              padding: '12px',
              fontSize: '14px',
              fontWeight: 700,
              marginBottom: '14px',
            }}
          >
            {rejectError}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            paddingTop: '8px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isRejectSubmitting}
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              border: '1px solid #334155',
              background: '#111827',
              color: '#e5e7eb',
              cursor: isRejectSubmitting ? 'not-allowed' : 'pointer',
              fontWeight: 800,
            }}
          >
            Hủy
          </button>

          <button
            type="button"
            onClick={onSubmit}
            disabled={isRejectSubmitting}
            style={{
              padding: '12px 18px',
              borderRadius: '12px',
              border: 'none',
              background: '#ef4444',
              color: '#ffffff',
              cursor: isRejectSubmitting ? 'not-allowed' : 'pointer',
              fontWeight: 900,
              boxShadow: '0 10px 28px rgba(239,68,68,0.35)',
              opacity: isRejectSubmitting ? 0.7 : 1,
            }}
          >
            {isRejectSubmitting ? 'Đang xử lý...' : 'Từ chối yêu cầu'}
          </button>
        </div>
      </div>
    </div>
  );
}

function RefundInfoBox({ label, value, highlight, danger, strong }) {
  return (
    <div
      style={{
        background: '#111827',
        border: '1px solid #334155',
        borderRadius: '12px',
        padding: '12px',
        minHeight: '68px',
      }}
    >
      <div
        style={{
          color: '#94a3b8',
          fontSize: '12px',
          marginBottom: '6px',
          textTransform: 'uppercase',
          fontWeight: 800,
        }}
      >
        {label}
      </div>

      <div
        style={{
          color: danger ? '#f87171' : highlight ? '#4ade80' : '#f9fafb',
          fontSize: strong ? '18px' : '15px',
          fontWeight: strong || highlight || danger ? 900 : 700,
          wordBreak: 'break-word',
        }}
      >
        {value || '---'}
      </div>
    </div>
  );
}
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import Footer from '../../../components/Client/Layout/Footer/Footer';
import styles from './BookingInfo.module.css';

const API_BASE_URL = 'http://localhost:8000';

function splitFullName(fullName = '') {
  const parts = String(fullName).trim().split(' ').filter(Boolean);

  if (parts.length <= 1) {
    return {
      firstName: parts[0] || '',
      lastName: ''
    };
  }

  return {
    firstName: parts.pop(),
    lastName: parts.join(' ')
  };
}

function formatCurrency(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' đ';
}

export default function BookingInfo() {
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cccd, setCccd] = useState('');
  const [address, setAddress] = useState('');

  const [services, setServices] = useState([]);
  const [serviceQuantities, setServiceQuantities] = useState({});
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isLoadingServices, setIsLoadingServices] = useState(true);

  const savedRoomData = localStorage.getItem('selectedRoom');

  const selectedRoom = savedRoomData
    ? JSON.parse(savedRoomData)
    : {
        idPhong: '',
        roomName: 'Chưa chọn phòng',
        price: 0,
        image: '',
        checkIn: new Date().toISOString(),
        checkOut: new Date().toISOString(),
        nights: 1,
        guests: 2,
        bookingType: 'qua_dem'
      };

  const roomAmount = useMemo(() => {
    if (!selectedRoom) return 0;

    if (selectedRoom.bookingType === 'trong_ngay') {
      return Number(selectedRoom.price || 0);
    }

    return Number(selectedRoom.price || 0) * Number(selectedRoom.nights || 1);
  }, [selectedRoom]);

  const selectedServices = useMemo(() => {
    return services
      .map((service) => {
        const quantity = Number(serviceQuantities[service._id] || 0);
        const price = Number(service.giaDichVu || 0);

        return {
          _id: service._id,
          maDichVu: service.maDichVu,
          tenDichVu: service.tenDichVu,
          giaDichVu: price,
          donViTinh: service.donViTinh,
          soLuong: quantity,
          thanhTien: price * quantity
        };
      })
      .filter((service) => service.soLuong > 0);
  }, [services, serviceQuantities]);

  const serviceAmount = useMemo(() => {
    return selectedServices.reduce((total, service) => {
      return total + Number(service.thanhTien || 0);
    }, 0);
  }, [selectedServices]);

  const totalBeforePromo = roomAmount + serviceAmount;

  useEffect(() => {
    if (!savedRoomData) {
      alert('Bạn chưa chọn phòng. Vui lòng chọn phòng trước khi nhập thông tin.');
      navigate('/rooms');
    }
  }, [savedRoomData, navigate]);

  useEffect(() => {
    const fetchProfileFromDatabase = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        alert('Vui lòng đăng nhập trước khi đặt phòng!');
        navigate('/login');
        return;
      }

      try {
        const headers = {
          Authorization: `Bearer ${token}`
        };

        const [profileResponse, customerResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/api/users/profile`, { headers }),
          fetch(`${API_BASE_URL}/api/customers/me`, { headers })
        ]);

        const profileResult = await profileResponse.json();
        const customerResult = await customerResponse.json();

        const profile = profileResult.success ? profileResult.data : null;
        const customer = customerResult.success ? customerResult.data : null;

        const source = {
          hoTen: customer?.hoTen || profile?.hoTen || '',
          email: customer?.email || profile?.email || '',
          sdt: customer?.sdt || profile?.sdt || '',
          cccd: customer?.cccd || '',
          diaChi: customer?.diaChi || profile?.diaChi || ''
        };

        const nameParts = splitFullName(source.hoTen);

        setFirstName(nameParts.firstName);
        setLastName(nameParts.lastName);
        setEmail(source.email || '');
        setPhone(source.sdt || '');
        setCccd(source.cccd || '');
        setAddress(source.diaChi || '');

      } catch (error) {
        console.error('Lỗi lấy thông tin khách từ DB:', error);
        alert('Không lấy được thông tin tài khoản từ cơ sở dữ liệu. Vui lòng kiểm tra backend.');
      } finally {
        setIsLoadingProfile(false);
      }
    };

    fetchProfileFromDatabase();
  }, [navigate]);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/services`);
        const result = await response.json();

        if (result.success) {
          setServices(result.data || []);
        } else {
          setServices([]);
        }

      } catch (error) {
        console.error('Lỗi lấy danh sách dịch vụ:', error);
        setServices([]);
      } finally {
        setIsLoadingServices(false);
      }
    };

    fetchServices();
  }, []);

  const handleChangeServiceQuantity = (serviceId, nextQuantity) => {
    const quantity = Math.max(0, Number(nextQuantity || 0));

    setServiceQuantities((prev) => ({
      ...prev,
      [serviceId]: quantity
    }));
  };

  const handleNextStep = () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim() || !cccd.trim()) {
      alert('Vui lòng điền đầy đủ các trường thông tin bắt buộc có dấu (*)');
      return;
    }

    const cccdRegex = /^[A-Za-z0-9]{8,12}$/;

    if (!cccdRegex.test(cccd.trim())) {
      alert('Định dạng CCCD hoặc Hộ chiếu không hợp lệ! Vui lòng nhập từ 8-12 ký tự.');
      return;
    }

    const guestData = {
      fullName: `${lastName.trim()} ${firstName.trim()}`,
      email: email.trim(),
      phone: phone.trim(),
      cccd: cccd.trim(),
      address: address.trim()
    };

    localStorage.setItem('currentGuest', JSON.stringify(guestData));
    localStorage.setItem('selectedBookingServices', JSON.stringify(selectedServices));
    localStorage.setItem('bookingRoomAmount', String(roomAmount));
    localStorage.setItem('bookingServiceAmount', String(serviceAmount));
    localStorage.setItem('bookingTotalBeforePromo', String(totalBeforePromo));

    navigate('/checkout');
  };

  return (
    <div className={styles.pageWrapper}>
      <main className={styles.mainContent}>
        <div className={styles.headerRow}>
          <button className={styles.backBtn} onClick={() => navigate(-1)}>
            <span className="material-symbols-outlined">arrow_back</span>
          </button>

          <h1 className={styles.pageTitle}>Thông tin khách lưu trú</h1>
        </div>

        <div className={styles.layoutFlex}>
          <div className={styles.formColumn}>
            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Khách chính (Đại diện nhận phòng)</h2>

              {isLoadingProfile && (
                <p style={{ marginTop: 0, color: '#6b7280', fontSize: '14px' }}>
                  Đang lấy thông tin khách hàng từ cơ sở dữ liệu...
                </p>
              )}

              <div className={styles.formGrid}>
                <div className={styles.inputGroup} style={{ marginBottom: 0 }}>
                  <label>Tên *</label>
                  <input
                    className={styles.inputControl}
                    type="text"
                    placeholder="VD: Hoàn"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.inputGroup} style={{ marginBottom: 0 }}>
                  <label>Họ *</label>
                  <input
                    className={styles.inputControl}
                    type="text"
                    placeholder="VD: Nguyễn Hữu"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.inputGroup} style={{ marginTop: '1.25rem' }}>
                <label>Số CCCD / Hộ chiếu *</label>
                <input
                  className={styles.inputControl}
                  type="text"
                  placeholder="Nhập 12 số CCCD hoặc Passport"
                  value={cccd}
                  onChange={(event) => setCccd(event.target.value)}
                  required
                />
              </div>

              <div className={styles.inputGroup}>
                <label>Email *</label>
                <input
                  className={styles.inputControl}
                  type="email"
                  placeholder="nguyenvan@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>

              <div className={styles.formGrid}>
                <div className={styles.inputGroup} style={{ marginBottom: 0 }}>
                  <label>Số điện thoại *</label>
                  <div className={styles.phoneGroup}>
                    <select className={styles.inputControl} style={{ width: '90px' }}>
                      <option>+84</option>
                    </select>

                    <input
                      className={styles.inputControl}
                      type="tel"
                      placeholder="Nhập số điện thoại"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      style={{ flex: 1 }}
                      required
                    />
                  </div>
                </div>

                <div className={styles.inputGroup} style={{ marginBottom: 0 }}>
                  <label>Địa chỉ thường trú</label>
                  <input
                    className={styles.inputControl}
                    type="text"
                    placeholder="Nhập địa chỉ"
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                  />
                </div>
              </div>
            </section>

            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle} style={{ marginBottom: '0.5rem' }}>
                Dịch vụ thêm
              </h2>

              <p style={{ marginTop: 0, color: '#6b7280', fontSize: '14px' }}>
                Chọn dịch vụ dùng kèm trong thời gian lưu trú. Phần này sẽ được cộng vào tổng tiền tạm tính trước khi áp mã giảm giá.
              </p>

              {isLoadingServices && (
                <p style={{ color: '#6b7280', fontSize: '14px' }}>
                  Đang tải danh sách dịch vụ...
                </p>
              )}

              {!isLoadingServices && services.length === 0 && (
                <p style={{ color: '#dc2626', fontSize: '14px' }}>
                  Chưa có dịch vụ trong cơ sở dữ liệu. Hãy seed dữ liệu dịch vụ trước.
                </p>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {services.map((service) => {
                  const quantity = Number(serviceQuantities[service._id] || 0);
                  const lineTotal = Number(service.giaDichVu || 0) * quantity;

                  return (
                    <div
                      key={service._id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 120px',
                        gap: '16px',
                        alignItems: 'center',
                        padding: '14px',
                        border: '1px solid #e5e7eb',
                        borderRadius: '10px',
                        background: quantity > 0 ? '#f0fdf4' : '#fff'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: '#111827' }}>
                          {service.tenDichVu}
                        </div>

                        <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
                          {formatCurrency(service.giaDichVu)} / {service.donViTinh}
                        </div>

                        {service.moTa && (
                          <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
                            {service.moTa}
                          </div>
                        )}

                        {quantity > 0 && (
                          <div style={{ fontSize: '13px', color: '#16a34a', fontWeight: 700, marginTop: '6px' }}>
                            Thành tiền: {formatCurrency(lineTotal)}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => handleChangeServiceQuantity(service._id, quantity - 1)}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            border: '1px solid #d1d5db',
                            background: '#fff',
                            cursor: 'pointer',
                            fontWeight: 700
                          }}
                        >
                          -
                        </button>

                        <input
                          type="number"
                          min="0"
                          value={quantity}
                          onChange={(event) => handleChangeServiceQuantity(service._id, event.target.value)}
                          style={{
                            width: '48px',
                            height: '32px',
                            textAlign: 'center',
                            borderRadius: '8px',
                            border: '1px solid #d1d5db'
                          }}
                        />

                        <button
                          type="button"
                          onClick={() => handleChangeServiceQuantity(service._id, quantity + 1)}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            border: '1px solid #d1d5db',
                            background: '#111827',
                            color: '#fff',
                            cursor: 'pointer',
                            fontWeight: 700
                          }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className={styles.summaryColumn}>
            <div className={styles.summaryCard}>
              <div className={styles.summarySection}>
                <div className={styles.roomInfoFlex}>
                  <div>
                    <h3 className={styles.hotelName}>The Imperial Hanoi</h3>
                    <p className={styles.roomName}>{selectedRoom.roomName}</p>
                  </div>

                  <img
                    src={selectedRoom.image}
                    alt="Room"
                    className={styles.roomImg}
                    style={{ objectFit: 'cover' }}
                  />
                </div>
              </div>

              <div className={styles.summarySection}>
                <div className={styles.detailRow}>
                  <div className={styles.detailLabelFlex}>
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                      calendar_today
                    </span>
                    Thời gian lưu trú
                  </div>

                  <div className={styles.detailValue} style={{ textAlign: 'right' }}>
                    {selectedRoom.bookingType === 'trong_ngay' ? (
                      <>
                        <span
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#fef3c7',
                            color: '#d97706',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            marginBottom: '4px'
                          }}
                        >
                          TRONG NGÀY
                        </span>

                        <div style={{ fontWeight: 'bold', color: '#111827' }}>
                          {new Date(selectedRoom.checkIn).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}{' '}
                          -{' '}
                          {new Date(selectedRoom.checkOut).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>

                        <div style={{ fontSize: '13px', color: '#6b7280' }}>
                          Ngày {new Date(selectedRoom.checkIn).toLocaleDateString('vi-VN')}
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          {new Date(selectedRoom.checkIn).toLocaleDateString('vi-VN')} -{' '}
                          {new Date(selectedRoom.checkOut).toLocaleDateString('vi-VN')}
                        </div>

                        <div className={styles.detailSubValue}>
                          {selectedRoom.nights} Đêm
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className={styles.detailRow} style={{ marginTop: '1rem' }}>
                  <div className={styles.detailLabelFlex}>
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                      person
                    </span>
                    Số lượng khách
                  </div>

                  <div className={styles.detailValue}>
                    {selectedRoom.guests} Người lớn
                  </div>
                </div>
              </div>

              <div className={styles.summarySection}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tiền phòng</span>
                    <strong>{formatCurrency(roomAmount)}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Dịch vụ thêm</span>
                    <strong>{formatCurrency(serviceAmount)}</strong>
                  </div>

                  {selectedServices.length > 0 && (
                    <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #d1d5db' }}>
                      {selectedServices.map((service) => (
                        <div
                          key={service._id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '8px',
                            fontSize: '13px',
                            color: '#4b5563',
                            marginBottom: '6px'
                          }}
                        >
                          <span>
                            {service.tenDichVu} x {service.soLuong}
                          </span>

                          <span>
                            {formatCurrency(service.thanhTien)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.totalSection}>
                <span>Tổng tiền tạm tính</span>

                <span style={{ fontSize: '20px', color: '#16a34a' }}>
                  {formatCurrency(totalBeforePromo)}
                </span>
              </div>

              <div className={styles.actionSection}>
                <button className={styles.checkoutBtn} onClick={handleNextStep}>
                  Tiếp tục thanh toán
                  <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
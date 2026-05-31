import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

export default function BookingWidget({ roomData }) {
  const navigate = useNavigate();

  const API_BASE_URL = 'http://localhost:8000/api';

  const safeRoom = roomData || {
    price: 0,
    name: 'Đang tải...',
    id: '',
    max: 2,
    img: '',
  };

  const getToday = () => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  };

  const normalizeDate = (dateValue) => {
    const date = new Date(dateValue);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  };

  const addDays = (dateValue, days) => {
    const date = normalizeDate(dateValue);
    date.setDate(date.getDate() + days);
    return normalizeDate(date);
  };

  const formatDateForApi = (dateValue) => {
    if (!dateValue) return '';

    const date = new Date(dateValue);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  };

  const buildDateTime = (dateValue, timeText) => {
    const date = normalizeDate(dateValue);
    const [hour, minute] = timeText.split(':').map(Number);

    date.setHours(hour, minute || 0, 0, 0);

    return date;
  };

  const hasDateTimeOverlap = (startA, endA, startB, endB) => {
    return startA < endB && endA > startB;
  };

  const isSameDate = (dateA, dateB) => {
    const a = normalizeDate(dateA);
    const b = normalizeDate(dateB);

    return a.getTime() === b.getTime();
  };

  const today = getToday();
  const tomorrow = addDays(today, 1);

  const [bookingType, setBookingType] = useState('qua_dem');

  const [checkInDate, setCheckInDate] = useState(today);
  const [checkOutDate, setCheckOutDate] = useState(tomorrow);

  const [dayUseDate, setDayUseDate] = useState(today);
  const [timeIn, setTimeIn] = useState('08:00');
  const [timeOut, setTimeOut] = useState('18:00');

  const [guests, setGuests] = useState(2);

  const [bookedRanges, setBookedRanges] = useState([]);
  const [isLoadingBookedDates, setIsLoadingBookedDates] = useState(false);

  const normalizedBookedRanges = useMemo(() => {
    return bookedRanges
      .map((range) => {
        const start = new Date(range.start);
        const end = new Date(range.end);

        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
          return null;
        }

        return {
          ...range,
          start,
          end,
        };
      })
      .filter(Boolean);
  }, [bookedRanges]);

  const getDayUseTouchedDates = (startDate, endDate) => {
    const dates = [];
    const current = normalizeDate(startDate);
    const end = normalizeDate(endDate);

    // Trong ngày: khóa cả ngày trả phòng.
    // Ví dụ khách cũ ở 25/05 14:00 đến 26/05 12:00
    // thì ngày 26 vẫn bị khóa cho gói trong ngày.
    while (current <= end) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return dates;
  };

  const dayUseBlockedDates = useMemo(() => {
    return normalizedBookedRanges.flatMap((range) => {
      return getDayUseTouchedDates(range.start, range.end);
    });
  }, [normalizedBookedRanges]);

  const isDayUseBlockedDate = (date) => {
    return dayUseBlockedDates.some((blockedDate) => isSameDate(blockedDate, date));
  };

  const isOvernightCheckInBlocked = (date) => {
    if (!date) return false;

    const candidateStart = buildDateTime(date, '14:00');
    const candidateEnd = buildDateTime(addDays(date, 1), '12:00');

    return normalizedBookedRanges.some((range) => {
      return hasDateTimeOverlap(candidateStart, candidateEnd, range.start, range.end);
    });
  };

  const isCheckoutDateAllowed = (date) => {
    if (!checkInDate || !date) return false;

    const candidateStart = buildDateTime(checkInDate, '14:00');
    const candidateEnd = buildDateTime(date, '12:00');

    if (candidateEnd <= candidateStart) return false;

    const hasOverlap = normalizedBookedRanges.some((range) => {
      return hasDateTimeOverlap(candidateStart, candidateEnd, range.start, range.end);
    });

    return !hasOverlap;
  };

  const fetchBookedRanges = async () => {
    if (!safeRoom.id) return;

    setIsLoadingBookedDates(true);

    try {
      const fromDate = formatDateForApi(today);
      const toDate = formatDateForApi(addDays(today, 180));

      const response = await fetch(
        `${API_BASE_URL}/bookings/room/${safeRoom.id}/booked-ranges?from=${fromDate}&to=${toDate}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Không thể tải lịch đã đặt của phòng');
      }

      setBookedRanges(result.data || []);
    } catch (error) {
      console.error('Lỗi tải lịch đã đặt:', error);
      setBookedRanges([]);
    } finally {
      setIsLoadingBookedDates(false);
    }
  };

  useEffect(() => {
    fetchBookedRanges();
  }, [safeRoom.id]);

  useEffect(() => {
    if (safeRoom.max && guests > safeRoom.max) {
      setGuests(safeRoom.max);
    }
  }, [safeRoom.max, guests]);

  useEffect(() => {
    if (bookingType === 'qua_dem') {
      if (checkInDate && isOvernightCheckInBlocked(checkInDate)) {
        setCheckInDate(null);
        setCheckOutDate(null);
        return;
      }

      if (checkOutDate && !isCheckoutDateAllowed(checkOutDate)) {
        setCheckOutDate(null);
      }
    }

    if (bookingType === 'trong_ngay') {
      if (dayUseDate && isDayUseBlockedDate(dayUseDate)) {
        setDayUseDate(null);
      }
    }
  }, [bookedRanges, bookingType, safeRoom.id]);

  const calculateNights = () => {
    if (!checkInDate || !checkOutDate) return 1;

    const start = normalizeDate(checkInDate);
    const end = normalizeDate(checkOutDate);
    const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));

    return diffDays > 0 ? diffDays : 1;
  };

  let nights = 1;
  let finalPrice = Number(safeRoom.price || 0);
  let displayPriceText = `${Number(safeRoom.price || 0).toLocaleString('vi-VN')} đ`;

  if (bookingType === 'qua_dem') {
    nights = calculateNights();
    finalPrice = Number(safeRoom.price || 0) * nights;
  } else {
    nights = 0;
    finalPrice = Math.round(Number(safeRoom.price || 0) * 0.6);
    displayPriceText = `${finalPrice.toLocaleString('vi-VN')} đ`;
  }

  const handleCheckInChange = (date) => {
    if (!date) {
      setCheckInDate(null);
      setCheckOutDate(null);
      return;
    }

    const selectedDate = normalizeDate(date);

    if (isOvernightCheckInBlocked(selectedDate)) {
      alert('Ngày này đã có lịch lưu trú. Vui lòng chọn ngày nhận phòng khác.');
      return;
    }

    setCheckInDate(selectedDate);

    const nextDay = addDays(selectedDate, 1);

    if (!checkOutDate || normalizeDate(checkOutDate) <= selectedDate) {
      setCheckOutDate(nextDay);
      return;
    }

    const candidateStart = buildDateTime(selectedDate, '14:00');
    const candidateEnd = buildDateTime(checkOutDate, '12:00');

    const hasOverlap = normalizedBookedRanges.some((range) => {
      return hasDateTimeOverlap(candidateStart, candidateEnd, range.start, range.end);
    });

    if (hasOverlap) {
      setCheckOutDate(nextDay);
    }
  };

  const handleCheckOutChange = (date) => {
    if (!date) {
      setCheckOutDate(null);
      return;
    }

    const selectedDate = normalizeDate(date);

    if (!isCheckoutDateAllowed(selectedDate)) {
      alert('Khoảng ngày này bị vướng lịch đặt phòng khác. Vui lòng chọn ngày trả phòng sớm hơn.');
      return;
    }

    setCheckOutDate(selectedDate);
  };

  const handleDayUseDateChange = (date) => {
    if (!date) {
      setDayUseDate(null);
      return;
    }

    const selectedDate = normalizeDate(date);

    if (isDayUseBlockedDate(selectedDate)) {
      alert('Ngày này không thể đặt trong ngày vì phòng đang có lịch lưu trú hoặc trả phòng trong ngày đó.');
      return;
    }

    setDayUseDate(selectedDate);
  };

  const handleBookNow = () => {
    const token = localStorage.getItem('token');

    if (!token) {
      alert('Vui lòng đăng nhập tài khoản để thực hiện đặt phòng!');
      navigate('/login', { state: { from: '/booking-info' } });
      return;
    }

    let finalCheckInISO;
    let finalCheckOutISO;

    if (bookingType === 'qua_dem') {
      if (!checkInDate || !checkOutDate) {
        alert('Vui lòng chọn ngày nhận phòng và ngày trả phòng!');
        return;
      }

      if (isOvernightCheckInBlocked(checkInDate)) {
        alert('Ngày nhận phòng đã có lịch lưu trú. Vui lòng chọn ngày khác.');
        return;
      }

      if (!isCheckoutDateAllowed(checkOutDate)) {
        alert('Khoảng ngày bạn chọn bị vướng lịch đặt phòng khác. Vui lòng chọn lại.');
        return;
      }

      if (normalizeDate(checkInDate) >= normalizeDate(checkOutDate)) {
        alert('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 ngày!');
        return;
      }

      finalCheckInISO = `${formatDateForApi(checkInDate)}T14:00:00`;
      finalCheckOutISO = `${formatDateForApi(checkOutDate)}T12:00:00`;
    } else {
      if (!dayUseDate) {
        alert('Vui lòng chọn ngày lưu trú!');
        return;
      }

      if (isDayUseBlockedDate(dayUseDate)) {
        alert('Ngày này không thể đặt trong ngày vì phòng đang có lịch lưu trú hoặc trả phòng trong ngày đó.');
        return;
      }

      const hourIn = Number(timeIn.split(':')[0]);
      const hourOut = Number(timeOut.split(':')[0]);

      if (hourIn >= hourOut) {
        alert('Giờ trả phòng phải sau giờ nhận phòng!');
        return;
      }

      finalCheckInISO = `${formatDateForApi(dayUseDate)}T${timeIn}:00`;
      finalCheckOutISO = `${formatDateForApi(dayUseDate)}T${timeOut}:00`;
    }

    const bookingDataToSave = {
      idPhong: safeRoom.id,
      maPhong: safeRoom.id,
      roomName: safeRoom.name,
      price: bookingType === 'qua_dem' ? safeRoom.price : finalPrice,
      image: safeRoom.img || 'https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg',
      checkIn: finalCheckInISO,
      checkOut: finalCheckOutISO,
      nights,
      guests,
      bookingType,
    };

    localStorage.setItem('selectedRoom', JSON.stringify(bookingDataToSave));
    navigate('/booking-info');
  };

  const pickerInputStyle = {
    width: '100%',
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    outline: 'none',
    cursor: 'pointer',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    backgroundColor: '#ffffff',
  };

  const labelStyle = {
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#4b5563',
    textTransform: 'uppercase',
  };

  return (
    <div
      style={{
        backgroundColor: '#fff',
        borderRadius: '12px',
        padding: '1.5rem',
        boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
        position: 'sticky',
        top: '100px',
        border: '1px solid #e5e7eb',
      }}
    >
      <style>
        {`
          .imperial-date-picker {
            width: 100%;
          }

          .imperial-date-picker input {
            width: 100%;
          }

          .react-datepicker__day--disabled {
            background-color: transparent !important;
            color: #b8bec8 !important;
            border-radius: 50% !important;
            opacity: 0.55;
            cursor: not-allowed !important;
          }

          .react-datepicker__day.imperial-booked-date {
            background-color: #111827 !important;
            color: #ffffff !important;
            border-radius: 50% !important;
            opacity: 0.95;
            text-decoration: line-through;
            font-weight: 700;
          }

          .react-datepicker__day.imperial-booked-date:hover {
            background-color: #000000 !important;
            color: #ffffff !important;
          }

          .react-datepicker__day--selected,
          .react-datepicker__day--keyboard-selected {
            background-color: #2563eb !important;
            color: #ffffff !important;
            border-radius: 50% !important;
          }

          .react-datepicker {
            border: 1px solid #d1d5db;
            box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
            border-radius: 10px;
            overflow: hidden;
            font-family: inherit;
          }

          .react-datepicker__header {
            background-color: #f9fafb;
            border-bottom: 1px solid #e5e7eb;
          }
        `}
      </style>

      <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'baseline', gap: '4px' }}>
        <h3 style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827', margin: 0 }}>
          {displayPriceText}
        </h3>

        <span style={{ color: '#6b7280', fontSize: '14px' }}>
          {bookingType === 'qua_dem' ? '/ đêm' : '/ ngày (Day-use)'}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          backgroundColor: '#f3f4f6',
          borderRadius: '8px',
          padding: '4px',
          marginBottom: '1.5rem',
        }}
      >
        <button
          type="button"
          onClick={() => setBookingType('qua_dem')}
          style={{
            flex: 1,
            padding: '8px 0',
            borderRadius: '6px',
            border: 'none',
            fontSize: '13px',
            fontWeight: 'bold',
            cursor: 'pointer',
            transition: 'all 0.2s',
            backgroundColor: bookingType === 'qua_dem' ? '#fff' : 'transparent',
            color: bookingType === 'qua_dem' ? '#111827' : '#6b7280',
            boxShadow: bookingType === 'qua_dem' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
          }}
        >
          Qua đêm
        </button>

        <button
          type="button"
          onClick={() => setBookingType('trong_ngay')}
          style={{
            flex: 1,
            padding: '8px 0',
            borderRadius: '6px',
            border: 'none',
            fontSize: '13px',
            fontWeight: 'bold',
            cursor: 'pointer',
            transition: 'all 0.2s',
            backgroundColor: bookingType === 'trong_ngay' ? '#fff' : 'transparent',
            color: bookingType === 'trong_ngay' ? '#111827' : '#6b7280',
            boxShadow: bookingType === 'trong_ngay' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
          }}
        >
          Trong ngày
        </button>
      </div>

      {isLoadingBookedDates && (
        <div
          style={{
            marginBottom: '1rem',
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: '#f9fafb',
            color: '#6b7280',
            fontSize: '13px',
          }}
        >
          Đang tải lịch đã đặt của phòng...
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
        {bookingType === 'qua_dem' && (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={labelStyle}>Nhận phòng (Từ 14:00)</label>

              <DatePicker
                selected={checkInDate}
                onChange={handleCheckInChange}
                minDate={today}
                filterDate={(date) => !isOvernightCheckInBlocked(date)}
                dayClassName={(date) =>
                  isOvernightCheckInBlocked(date) ? 'imperial-booked-date' : undefined
                }
                dateFormat="dd/MM/yyyy"
                placeholderText="Chọn ngày nhận phòng"
                wrapperClassName="imperial-date-picker"
                customInput={<input style={pickerInputStyle} />}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={labelStyle}>Trả phòng (Trước 12:00)</label>

              <DatePicker
                selected={checkOutDate}
                onChange={handleCheckOutChange}
                minDate={checkInDate ? addDays(checkInDate, 1) : tomorrow}
                filterDate={isCheckoutDateAllowed}
                dayClassName={(date) =>
                  checkInDate && !isCheckoutDateAllowed(date) ? 'imperial-booked-date' : undefined
                }
                dateFormat="dd/MM/yyyy"
                placeholderText="Chọn ngày trả phòng"
                wrapperClassName="imperial-date-picker"
                customInput={<input style={pickerInputStyle} />}
                disabled={!checkInDate}
              />
            </div>
          </>
        )}

        {bookingType === 'trong_ngay' && (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={labelStyle}>Ngày lưu trú</label>

              <DatePicker
                selected={dayUseDate}
                onChange={handleDayUseDateChange}
                minDate={today}
                filterDate={(date) => !isDayUseBlockedDate(date)}
                dayClassName={(date) =>
                  isDayUseBlockedDate(date) ? 'imperial-booked-date' : undefined
                }
                dateFormat="dd/MM/yyyy"
                placeholderText="Chọn ngày lưu trú"
                wrapperClassName="imperial-date-picker"
                customInput={<input style={pickerInputStyle} />}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={labelStyle}>Giờ nhận</label>

                <select
                  value={timeIn}
                  onChange={(e) => setTimeIn(e.target.value)}
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="08:00">08:00</option>
                  <option value="09:00">09:00</option>
                  <option value="10:00">10:00</option>
                  <option value="12:00">12:00</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={labelStyle}>Giờ trả</label>

                <select
                  value={timeOut}
                  onChange={(e) => setTimeOut(e.target.value)}
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="14:00">14:00</option>
                  <option value="16:00">16:00</option>
                  <option value="18:00">18:00</option>
                  <option value="20:00">20:00</option>
                </select>
              </div>
            </div>
          </>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label style={labelStyle}>Số lượng khách</label>

          <select
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '8px',
              border: '1px solid #d1d5db',
              outline: 'none',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {[...Array(safeRoom.max || 2)].map((_, i) => (
              <option key={i} value={i + 1}>
                {i + 1} Người lớn
              </option>
            ))}
          </select>
        </div>
      </div>

      {bookedRanges.length > 0 && (
        <div
          style={{
            marginBottom: '1rem',
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: '#f9fafb',
            color: '#4b5563',
            fontSize: '12px',
            lineHeight: 1.5,
          }}
        >
          <strong>Ghi chú:</strong> Ngày màu đen là ngày không thể chọn. Với đặt qua đêm,
          ngày khách cũ trả phòng vẫn có thể nhận phòng sau 14:00. Với đặt trong ngày,
          ngày khách cũ trả phòng sẽ bị khóa.
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          color: '#4b5563',
          fontSize: '14px',
          fontWeight: 'bold',
        }}
      >
        <span>
          {bookingType === 'qua_dem'
            ? `Tổng cộng (${nights} đêm)`
            : 'Tổng (Gói ban ngày)'}
        </span>

        <span style={{ color: '#111827', fontSize: '16px' }}>
          {finalPrice.toLocaleString('vi-VN')} đ
        </span>
      </div>

      <button
        type="button"
        onClick={handleBookNow}
        style={{
          width: '100%',
          padding: '14px',
          backgroundColor: '#111827',
          color: '#fff',
          border: 'none',
          borderRadius: '8px',
          fontSize: '16px',
          fontWeight: 'bold',
          cursor: 'pointer',
          transition: 'background-color 0.2s',
        }}
      >
        Đặt phòng ngay
      </button>

      <p
        style={{
          textAlign: 'center',
          margin: '1rem 0 0 0',
          fontSize: '12px',
          color: '#6b7280',
        }}
      >
        Bạn sẽ không bị trừ tiền ở bước này.
      </p>
    </div>
  );
}
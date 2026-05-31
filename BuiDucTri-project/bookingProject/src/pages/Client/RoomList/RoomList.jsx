import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../../../components/Client/Layout/Navbar/Navbar';
import Footer from '../../../components/Client/Layout/Footer/Footer';
import styles from './RoomList.module.css';

export default function RoomList() {
  const location = useLocation();
  const navigate = useNavigate();

  // Nhận ngày tháng từ thanh Tìm kiếm nhanh (BookingBar) ở Trang chủ truyền sang
  const searchCheckIn = location.state?.checkIn || '';
  const searchCheckOut = location.state?.checkOut || '';

  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Các State bộ lọc tiện ích
  const [filterKing, setFilterKing] = useState(false);
  const [filterTwin, setFilterTwin] = useState(false);
  const [filterBreakfast, setFilterBreakfast] = useState(false);
  const [filterBathtub, setFilterBathtub] = useState(false);
  const [filterBalcony, setFilterBalcony] = useState(false);
  const [priceRange, setPriceRange] = useState(10000000); 

 // KÉO DATA VÀ NHẬN KẾT QUẢ QUÉT TỪ DATABASE
  useEffect(() => {
    const fetchAvailableRooms = async () => {
      setIsLoading(true);
      try {
        // Gửi kèm ngày nhận, ngày trả lên cho Backend xử lý qua Query String
        let url = 'http://localhost:8000/api/rooms/available';
        if (searchCheckIn && searchCheckOut) {
          url += `?checkIn=${searchCheckIn}&checkOut=${searchCheckOut}`;
        }

        const response = await fetch(url);
        const result = await response.json();

        if (result.success) {
          const mappedRooms = result.data.map((r, index) => {
            let bedType = '1 Giường đôi';
            let size = 35;
            if (r.loaiPhong?.tenLoai.includes('Twin')) bedType = '2 Giường đơn';
            if (r.loaiPhong?.tenLoai.includes('Suite')) size = 65;

            return {
              id: r.maPhong,
              name: `${r.maPhong} - ${r.loaiPhong?.tenLoai || 'Phòng Tiêu Chuẩn'}`,
              price: r.loaiPhong?.gia || 0,
              size: size,
              bed: bedType,
              max: r.loaiPhong?.sucChua || 2,
              tags: r.tienIch || [],
              hasBreakfast: true,
              img: r.hinhAnh?.[0] || 'https://images.pexels.com/photos/271618/pexels-photo-271618.jpeg?auto=compress&cs=tinysrgb&w=600',
              isPopular: index < 2
            };
          });
          setRooms(mappedRooms);
        }
      } catch (error) {
        console.error("Lỗi kết nối API phòng trống:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAvailableRooms();
  }, [searchCheckIn, searchCheckOut]);

  // Bộ lọc phụ bằng checkbox bên trái tay
  const filteredRooms = rooms.filter(room => {
    if (room.price > priceRange) return false;
    if (filterKing && !room.bed.includes('đôi')) return false;
    if (filterTwin && !room.bed.includes('đơn')) return false;
    
    const upperTags = room.tags.map(t => t.toUpperCase());
    if (filterBathtub && !upperTags.includes('BỒN TẮM')) return false;
    if (filterBalcony && !upperTags.includes('BAN CÔNG')) return false;
    if (filterBreakfast && !room.hasBreakfast) return false;

    return true;
  });

  // Phân trang
  const [currentPage, setCurrentPage] = useState(1);
  const roomsPerPage = 4;
  const indexOfLastRoom = currentPage * roomsPerPage;
  const indexOfFirstRoom = indexOfLastRoom - roomsPerPage;
  const currentRooms = filteredRooms.slice(indexOfFirstRoom, indexOfLastRoom);
  const totalPages = Math.ceil(filteredRooms.length / roomsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearSearch = () => {
    navigate('/rooms', { replace: true, state: {} });
    setFilterKing(false);
    setFilterTwin(false);
    setFilterBreakfast(false);
    setFilterBathtub(false);
    setFilterBalcony(false);
    setPriceRange(10000000);
  };

  const handleBookRoomDirectly = (room) => {
    const roomData = {
      idPhong: room.id,
      roomName: room.name,
      price: room.price,
      image: room.img,
      // Đọc ngày từ kết quả tìm kiếm, nếu khách xem chế độ bình thường thì gán mặc định hôm nay - mai
      checkIn: searchCheckIn || new Date().toISOString().split('T')[0],
      checkOut: searchCheckOut || new Date(Date.now() + 86400000).toISOString().split('T')[0],
      nights: searchCheckIn && searchCheckOut ? Math.ceil(Math.abs(new Date(searchCheckOut) - new Date(searchCheckIn)) / (1000 * 60 * 60 * 24)) : 1,
      guests: room.max
    };
    
    localStorage.setItem('selectedRoom', JSON.stringify(roomData));
    navigate('/booking-info');
  };

  return (
    <div style={{ backgroundColor: 'var(--background)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <main className={styles.mainArea}>
        <div className={styles.headerSection}>
          {searchCheckIn && searchCheckOut ? (
            <div className={styles.searchContext}>
              <button className={styles.backBtn} onClick={handleClearSearch}>
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
              <div>
                <h1 className={styles.title}>Phòng trống khả dụng</h1>
                <p className={styles.subtitle}>
                  Lịch trình: <strong>{new Date(searchCheckIn).toLocaleDateString('vi-VN')}</strong> đến <strong>{new Date(searchCheckOut).toLocaleDateString('vi-VN')}</strong> (Hệ thống đã tự động loại bỏ các phòng bận lịch).
                </p>
              </div>
            </div>
          ) : (
            <h1 className={styles.title} style={{ fontSize: '28px', marginBottom: '0.5rem' }}>Tất cả các hạng phòng</h1>
          )}
        </div>

        <div className={styles.pageLayout}>
          {/* CỘT TRÁI: SIDEBAR BỘ LỌC */}
          <aside className={styles.filterSidebar}>
            <div className={styles.filterHeader}>
              <span className="material-symbols-outlined">filter_list</span>
              Bộ lọc tìm kiếm
            </div>

            <div className={styles.filterGroup}>
              <div className={styles.filterGroupTitle}>Loại giường</div>
              <label className={styles.checkboxLabel}>
                <input type="checkbox" checked={filterKing} onChange={(e) => setFilterKing(e.target.checked)} /> Giường King (1 lớn)
              </label>
              <label className={styles.checkboxLabel}>
                <input type="checkbox" checked={filterTwin} onChange={(e) => setFilterTwin(e.target.checked)} /> Giường Twin (2 nhỏ)
              </label>
            </div>

            <div className={styles.filterGroup}>
              <div className={styles.filterGroupTitle}>Tiện nghi ưu chuộng</div>
              <label className={styles.checkboxLabel}>
                <input type="checkbox" checked={filterBreakfast} onChange={(e) => setFilterBreakfast(e.target.checked)} /> Bữa sáng miễn phí
              </label>
              <label className={styles.checkboxLabel}>
                <input type="checkbox" checked={filterBathtub} onChange={(e) => setFilterBathtub(e.target.checked)} /> Bồn tắm ngâm sâu
              </label>
              <label className={styles.checkboxLabel}>
                <input type="checkbox" checked={filterBalcony} onChange={(e) => setFilterBalcony(e.target.checked)} /> Ban công / Cửa sổ lớn
              </label>
            </div>

            <div className={styles.filterGroup}>
              <div className={styles.filterGroupTitle}>Mức giá tối đa (VND)</div>
              <input type="range" min="1000000" max="10000000" step="500000" value={priceRange} onChange={(e) => setPriceRange(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--primary)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginTop: '0.5rem', color: 'var(--primary)', fontWeight: 'bold'}}>
                <span>1Tr</span>
                <span>{priceRange.toLocaleString('vi-VN')} đ</span>
              </div>
            </div>
          </aside>

          {/* CỘT PHẢI: KẾT QUẢ PHÒNG */}
          <div className={styles.roomContent}>
            {isLoading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--primary)' }}>Đang quét lịch phòng trống trên cơ sở dữ liệu...</div>
            ) : filteredRooms.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--on-surface-variant)' }}>Không có phòng nào trống khớp với lịch trình hoặc bộ lọc của bạn.</div>
            ) : (
              <>
                <div className={styles.resultsCount}>
                  Hiển thị {indexOfFirstRoom + 1} - {Math.min(indexOfLastRoom, filteredRooms.length)} trên tổng số {filteredRooms.length} phòng thích hợp
                </div>

                <div className={styles.cardsGrid}>
                  {currentRooms.map((room) => (
                    <div key={room.id} className={styles.card}>
                      <div className={styles.imgWrapper}>
                        <img alt={room.name} className={styles.cardImg} src={room.img} style={{ objectFit: 'cover' }} />
                        {room.isPopular && <span className={styles.badgePopular}>Phổ biến</span>}
                      </div>
                      <div className={styles.cardBody}>
                        <div className={styles.cardHeader}>
                          <h3 className={styles.roomName}>{room.name}</h3>
                          <div className={styles.priceBlock}>
                            <span className={styles.price}>{room.price.toLocaleString('vi-VN')} đ</span>
                            <span className={styles.unit}>/đêm</span>
                          </div>
                        </div>
                        <div className={styles.attributes}>
                          <div className={styles.attrItem}><span className="material-symbols-outlined">square_foot</span> {room.size}m²</div>
                          <div className={styles.attrItem}><span className="material-symbols-outlined">bed</span> {room.bed}</div>
                          <div className={styles.attrItem}><span className="material-symbols-outlined">person</span> Max {room.max} người</div>
                        </div>
                        
                        <div className={styles.tagsFlex}>
                          {room.tags.slice(0, 3).map((tag, index) => (
                            <span key={index} className={styles.tagOutline}>{tag}</span>
                          ))}
                          {room.hasBreakfast && <span className={styles.tagSuccess}>Bao gồm bữa sáng</span>}
                        </div>
                        
                        <div style={{ display: 'flex', gap: '8px', marginTop: '1.5rem' }}>
                          <button className={styles.detailBtn} onClick={() => navigate(`/room-detail/${room.id}`, { state: { roomData: room } })} style={{ flex: 1 }}>
                            Xem chi tiết
                          </button>
                          <button onClick={() => handleBookRoomDirectly(room)} style={{ flex: 1, backgroundColor: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                            Đặt ngay
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Phân trang */}
                {totalPages > 1 && (
                  <div className={styles.pagination}>
                    <button className={styles.pageBtn} disabled={currentPage === 1} onClick={() => handlePageChange(currentPage - 1)}>
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>chevron_left</span>
                    </button>
                    {[...Array(totalPages)].map((_, index) => (
                      <button key={index} className={`${styles.pageBtn} ${currentPage === index + 1 ? styles.activePageBtn : ''}`} onClick={() => handlePageChange(index + 1)}>
                        {index + 1}
                      </button>
                    ))}
                    <button className={styles.pageBtn} disabled={currentPage === totalPages} onClick={() => handlePageChange(currentPage + 1)}>
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>chevron_right</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
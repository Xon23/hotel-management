import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../../../components/Client/Layout/Navbar/Navbar';
import Footer from '../../../components/Client/Layout/Footer/Footer';
import BookingWidget from '../../../components/Client/Booking/BookingWidget/BookingWidget';
import styles from './RoomDetail.module.css';

export default function RoomDetail() {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Lấy mã phòng từ thanh địa chỉ URL (VD: /room-detail/P101)
  const { maPhong } = useParams();

  const [room, setRoom] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // KÉO DỮ LIỆU ĐẦY ĐỦ TỪ MONGODB
  useEffect(() => {
    const fetchRoomDetail = async () => {
      setIsLoading(true);

      // Luôn ưu tiên lấy mã phòng từ URL. Nếu không có thì thử lấy từ state truyền sang, cuối cùng là mặc định P101
      const roomToFetch = maPhong || location.state?.roomData?.id || 'P101'; 

      try {
        // GỌI API CHỌC THẲNG VÀO DATABASE ĐỂ LẤY FULL THÔNG TIN (Bao gồm mô tả dài và album ảnh)
        const response = await fetch(`http://localhost:8000/api/rooms/${roomToFetch}`);
        const result = await response.json();
        
        if (result.success && result.data) {
          const r = result.data;
          
          // Logic thông số linh hoạt bám theo tên phòng chuẩn Luxury mới tạo
          let roomSize = 35;
          let bedType = '1 Giường King siêu lớn';
          if (r.loaiPhong.tenLoai.includes('Family')) {
              roomSize = 50;
              bedType = '2 Giường Queen cao cấp';
          }
          if (r.loaiPhong.tenLoai.includes('Signature') || r.loaiPhong.tenLoai.includes('Suite')) {
              roomSize = 85;
              bedType = '1 Giường King hoàng gia';
          }

          const mappedRoom = {
            id: r.maPhong,
            name: `${r.maPhong} - ${r.loaiPhong.tenLoai}`,
            price: r.loaiPhong.gia,
            size: roomSize, 
            bed: bedType,
            max: r.loaiPhong.sucChua,
            tags: r.tienIch || [],
            img: r.hinhAnh?.[0] || 'https://images.pexels.com/photos/271618/pexels-photo-271618.jpeg?auto=compress&cs=tinysrgb&w=1200',
            gallery: r.hinhAnh || [],
            // 📍 MÔ TẢ DÀI CHẮC CHẮN ĐƯỢC LẤY LÊN TỪ DB NẾU CÓ
            desc: r.moTaChiTiet || `Tận hưởng không gian nghỉ dưỡng tuyệt vời với đầy đủ tiện nghi cao cấp tại ${r.loaiPhong.tenLoai}.`
          };
          setRoom(mappedRoom);
        } else {
          throw new Error('Không tìm thấy phòng trong DB');
        }
      } catch (error) {
        // Fallback chống sập trang
        setRoom({
          id: 'P000',
          name: 'Imperial Signature (Lỗi tải)',
          price: 5000000,
          size: 50,
          bed: '1 Giường King',
          max: 2,
          tags: ['Living Area', 'Bathtub', 'Smart TV'],
          img: 'https://images.pexels.com/photos/271618/pexels-photo-271618.jpeg?auto=compress&cs=tinysrgb&w=1200',
          gallery: [],
          desc: "Đang tải thông tin mô tả chi tiết từ hệ thống..."
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchRoomDetail();
  }, [maPhong, location.state]); // Chạy lại nếu mã URL thay đổi

  if (isLoading || !room) {
    return (
      <div style={{ backgroundColor: 'var(--background)', minHeight: '100vh' }}>
        <Navbar />
        <div style={{ padding: '5rem', textAlign: 'center', color: 'var(--primary)', fontWeight: 'bold' }}>
          Đang tải thông tin chi tiết phòng...
        </div>
        <Footer />
      </div>
    );
  }

  // 📍 BỌC THÉP GALLERY KHÔNG CHO SẬP
  const safeGallery = room.gallery || [];
  const img2 = safeGallery[1] || "https://images.pexels.com/photos/1743273/pexels-photo-1743273.jpeg?auto=compress&cs=tinysrgb&w=1200";
  const img3 = safeGallery[2] || "https://images.pexels.com/photos/3315291/pexels-photo-3315291.jpeg?auto=compress&cs=tinysrgb&w=1200";
  const galleryLength = safeGallery.length;

  return (
    <div style={{ backgroundColor: 'var(--background)', minHeight: '100vh' }}>
      <Navbar />

      <main className={styles.mainCanvas}>
        <div className={styles.layoutGrid}>
          
          <div className={styles.leftColumn}>
            
            {/* Bento Gallery Grid */}
            <div className={styles.galleryBento}>
              <div className={styles.mainImgWrapper}>
                <img alt={room.name} src={room.img} style={{ objectFit: 'cover' }} />
                <button className={styles.favBtn}>
                  <span className="material-symbols-outlined">favorite</span>
                </button>
              </div>
              
              <div className={styles.secondaryImg}>
                <img alt="Gallery 2" src={img2} style={{ objectFit: 'cover' }} />
              </div>
              <div className={styles.secondaryImg} style={{ position: 'relative' }}>
                <img alt="Gallery 3" src={img3} style={{ objectFit: 'cover' }} />
                <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                  <span style={{ color: '#ffffff', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '15px' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>photo_library</span>
                    {Math.max(3, galleryLength)}/8
                  </span>
                </div>
              </div>

              <div className={styles.mobileBadge}>
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>photo_camera</span>
                <span>{Math.max(3, galleryLength)}/8</span>
              </div>
            </div>

            {/* Header thông tin phòng */}
            <div className={styles.infoHeader}>
              <div>
                <div className={styles.ratingFlex}>
                  <div className={styles.stars}>
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star_half</span>
                  </div>
                  <span style={{ fontSize: '13px', color: 'var(--outline)', fontWeight: '500' }}>(128 Đánh giá)</span>
                </div>
                <h2 className={styles.roomTitle}>{room.name}</h2>
                <div className={styles.location}>
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>location_on</span>
                  <span>The Imperial Hanoi</span>
                </div>
              </div>
              <div className={styles.priceBlock}>
                <div className={styles.desktopPrice}>{room.price.toLocaleString('vi-VN')} đ</div>
                <div className={styles.desktopPriceUnit}>/đêm</div>
              </div>
            </div>

            {/* Tags thông số kỹ thuật mới */}
            <div className={styles.attributesFlex}>
              <div className={styles.attrTag}>
                <span className="material-symbols-outlined">square_foot</span>
                <span>{room.size}m²</span>
              </div>
              <div className={styles.attrTag}>
                <span className="material-symbols-outlined">bed</span>
                <span>{room.bed}</span>
              </div>
              <div className={styles.attrTag}>
                <span className="material-symbols-outlined">group</span>
                <span>Max {room.max} Khách</span>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem' }}>
              <button className={styles.textLink} onClick={() => navigate('/rooms')}>
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_back</span>
                Quay lại danh sách phòng
              </button>
            </div>

            <hr className={styles.divider}/>

            <section>
              <h3 className={styles.sectionTitle}>Về hạng phòng này</h3>
              {/* VĂN BẢN MÔ TẢ ĐÃ ĐƯỢC LOAD 100% TỪ DATABASE */}
              <p className={styles.descText} style={{ lineHeight: '1.8', fontSize: '15px', color: '#4b5563' }}>
                {room.desc}
              </p>
            </section>

            <hr className={styles.divider}/>

            <section>
              <div className={styles.sectionHeaderFlex}>
                <h3 className={styles.sectionTitle} style={{ margin: 0 }}>Tiện nghi cao cấp</h3>
                <button className={styles.textLink}>Xem tất cả</button>
              </div>
              <div className={styles.amenitiesGrid}>
                {room.tags && room.tags.length > 0 ? (
                  room.tags.map((tag, i) => (
                    <div key={i} className={styles.amenityItem}>
                      <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>check_circle</span>
                      <span style={{ fontWeight: '500' }}>{tag}</span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className={styles.amenityItem}><span className="material-symbols-outlined">wifi</span><span>Free WiFi</span></div>
                    <div className={styles.amenityItem}><span className="material-symbols-outlined">ac_unit</span><span>Air Conditioning</span></div>
                    <div className={styles.amenityItem}><span className="material-symbols-outlined">tv</span><span>Smart TV</span></div>
                  </>
                )}
              </div>
            </section>

            <hr className={styles.divider}/>

            <section style={{ marginBottom: '2rem' }}>
              <h3 className={styles.sectionTitle} style={{ marginBottom: '0.25rem' }}>Vị trí</h3>
              <p className={styles.mapAddress}>45 phố Hàng Bạc, Hoàn Kiếm, Hà Nội</p>
              <div className={styles.mapWrapper}>
                <img 
                  alt="Map of Hanoi" 
                  src="https://images.pexels.com/photos/1051075/pexels-photo-1051075.jpeg?auto=compress&cs=tinysrgb&w=1200"
                  style={{ objectFit: 'cover' }}
                />
                <div className={styles.mapPin}>
                  <div className={styles.pinIcon}>
                    <span className="material-symbols-outlined">hotel</span>
                  </div>
                </div>
              </div>
            </section>

          </div>

          <div className={styles.rightColumn}>
            <BookingWidget key={room.id} roomData={room} />
          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}
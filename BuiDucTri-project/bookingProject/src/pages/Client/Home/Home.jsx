import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// Import các Component Layout & Section của bạn
import Navbar from '../../../components/Client/Layout/Navbar/Navbar';
import Hero from '../../../components/Client/HomeSection/Hero/Hero';
import BookingBar from '../../../components/Client/Booking/BookingBar/BookingBar';
import About from '../../../components/Client/HomeSection/About/About';
import Events from '../../../components/Client/HomeSection/Events/Events';
import Footer from '../../../components/Client/Layout/Footer/Footer';

export default function Home() {
  const navigate = useNavigate();
  
  // STATE DỮ LIỆU PHÒNG NỔI BẬT TỪ MONGODB
  const [featuredRooms, setFeaturedRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // KÉO 3 PHÒNG TRỐNG TỪ DATABASE ĐỂ LÀM "PHÒNG NỔI BẬT"
  useEffect(() => {
    const fetchFeaturedRooms = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/rooms/available');
        const result = await response.json();

        if (result.success && result.data.length > 0) {
          // Lấy đúng 3 phòng đầu tiên
          const topRooms = result.data.slice(0, 3).map(r => ({
            id: r.maPhong,
            name: `${r.maPhong} - ${r.loaiPhong?.tenLoai || 'Hạng phòng cao cấp'}`,
            price: r.loaiPhong?.gia || 0,
            image: r.hinhAnh?.[0] || 'https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg?auto=compress&cs=tinysrgb&w=600',
            size: r.loaiPhong?.tenLoai.includes('Suite') ? 65 : 35,
            bed: r.loaiPhong?.tenLoai.includes('Twin') ? '2 Giường đơn' : '1 Giường đôi',
            max: r.loaiPhong?.sucChua || 2
          }));
          setFeaturedRooms(topRooms);
        }
      } catch (error) {
        console.log("Không thể tải phòng nổi bật, dùng giao diện tĩnh tạm thời.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchFeaturedRooms();
  }, []);

  return (
    <div className="app-container" style={{ backgroundColor: 'var(--background, #f9fafb)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      
      <main style={{ flex: 1 }}>
        <Hero />
        
        {/* Thanh tìm kiếm đặt phòng nhanh */}
        <div style={{ position: 'relative', zIndex: 10, marginTop: '-40px' }}>
          <BookingBar />
        </div>
        
        {/* Khối Giới Thiệu Khách Sạn */}
        <About />

        {/* --- KHỐI MỚI: PHÒNG NỔI BẬT (REAL DATABASE) --- */}
        {!isLoading && featuredRooms.length > 0 && (
          <section style={{ padding: '5rem 5%', maxWidth: '1280px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
              <h2 style={{ fontSize: '32px', color: 'var(--on-surface, #111827)', marginBottom: '1rem', fontFamily: 'serif' }}>Hạng Phòng Nổi Bật</h2>
              <p style={{ color: 'var(--on-surface-variant, #4b5563)', maxWidth: '600px', margin: '0 auto', lineHeight: '1.6' }}>
                Trải nghiệm không gian lưu trú sang trọng và tiện nghi bậc nhất. Những căn phòng được yêu thích nhất tại The Imperial Hanoi đang chờ đón bạn.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
              {featuredRooms.map((room) => (
                <div key={room.id} style={{ backgroundColor: '#fff', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', transition: 'transform 0.3s ease', cursor: 'pointer' }}
                     onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-8px)'}
                     onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                     onClick={() => navigate(`/room-detail/${room.id}`)}
                >
                  <div style={{ position: 'relative', height: '240px' }}>
                    <img src={room.image} alt={room.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', top: '16px', right: '16px', backgroundColor: 'var(--primary, #d4af37)', color: '#fff', padding: '6px 12px', borderRadius: '4px', fontWeight: 'bold', fontSize: '14px' }}>
                      {room.price.toLocaleString('vi-VN')} đ/đêm
                    </div>
                  </div>
                  
                  <div style={{ padding: '1.5rem' }}>
                    <h3 style={{ fontSize: '20px', color: '#111827', margin: '0 0 1rem 0' }}>{room.name}</h3>
                    
                    <div style={{ display: 'flex', gap: '1rem', color: '#6b7280', fontSize: '14px', marginBottom: '1.5rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>square_foot</span> {room.size}m²
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>bed</span> {room.bed}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>group</span> Max {room.max}
                      </span>
                    </div>

                    <button 
                      style={{ width: '100%', padding: '12px', backgroundColor: 'transparent', border: '1px solid var(--primary, #d4af37)', color: 'var(--primary, #d4af37)', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' }}
                      onMouseOver={(e) => { e.target.style.backgroundColor = 'var(--primary, #d4af37)'; e.target.style.color = '#fff'; }}
                      onMouseOut={(e) => { e.target.style.backgroundColor = 'transparent'; e.target.style.color = 'var(--primary, #d4af37)'; }}
                      onClick={(e) => {
                        e.stopPropagation(); // Ngăn click nhầm vào thẻ card
                        navigate(`/room-detail/${room.id}`);
                      }}
                    >
                      Xem chi tiết phòng
                    </button>
                  </div>
                </div>
              ))}
            </div>
            
            <div style={{ textAlign: 'center', marginTop: '3rem' }}>
              <button 
                onClick={() => navigate('/rooms')}
                style={{ padding: '12px 32px', backgroundColor: '#111827', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '16px', cursor: 'pointer' }}
              >
                Xem tất cả các phòng
              </button>
            </div>
          </section>
        )}

        {/* Khối Sự kiện & Tiện ích */}
        <Events />
        
      </main>

      <Footer />
    </div>
  );
}
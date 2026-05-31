import { useState, useEffect } from 'react';
import Navbar from '../../../components/Client/Layout/Navbar/Navbar';
import Footer from '../../../components/Client/Layout/Footer/Footer';
import styles from './Facilities.module.css';

export default function Facilities() {
  
  const [facilitiesData, setFacilitiesData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // DỮ LIỆU DỰ PHÒNG (Sẽ hiển thị nếu Database rỗng hoặc mất mạng)
  const fallbackData = [
    {
      id: 1,
      title: "Hồ Bơi Vô Cực Trên Cao",
      desc: "Đắm mình trong làn nước xanh mát tại hồ bơi vô cực nằm trên tầng thượng của khách sạn. Tận hưởng tầm nhìn toàn cảnh thủ đô Hà Nội tuyệt đẹp trong khi nhâm nhi một ly cocktail nhiệt đới từ quầy bar bên hồ bơi.",
      icon: "pool",
      time: "Mở cửa: 06:00 - 22:00",
      image: "https://images.pexels.com/photos/221453/pexels-photo-221453.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1"
    },
    {
      id: 2,
      title: "The Imperial Spa & Wellness",
      desc: "Đánh thức mọi giác quan tại không gian Spa đẳng cấp. Đội ngũ chuyên gia trị liệu của chúng tôi sẽ mang đến cho bạn những liệu trình massage thư giãn sâu, kết hợp phương pháp cổ truyền Á Đông và tinh dầu thiên nhiên cao cấp.",
      icon: "spa",
      time: "Mở cửa: 09:00 - 23:00",
      image: "https://images.pexels.com/photos/3997989/pexels-photo-3997989.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1"
    },
    {
      id: 3,
      title: "Trung Tâm Thể Hình 24/7",
      desc: "Duy trì thói quen rèn luyện sức khỏe ngay cả khi đi du lịch. Phòng gym được trang bị hệ thống máy móc tân tiến nhất từ Technogym, kèm theo khu vực tập yoga chuyên biệt và huấn luyện viên cá nhân theo yêu cầu.",
      icon: "fitness_center",
      time: "Mở cửa: 24/7 (Cả ngày)",
      image: "https://images.pexels.com/photos/1954524/pexels-photo-1954524.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1"
    },
    {
      id: 4,
      title: "Phòng Hội Nghị Sang Trọng",
      desc: "Không gian lý tưởng cho các sự kiện doanh nghiệp, hội thảo hay tiệc cưới. Hệ thống âm thanh, ánh sáng hiện đại cùng sự hỗ trợ chuyên nghiệp từ đội ngũ sự kiện sẽ đảm bảo mọi khoảnh khắc của bạn diễn ra hoàn hảo nhất.",
      icon: "meeting_room",
      time: "Theo yêu cầu đặt trước",
      image: "https://images.pexels.com/photos/1181406/pexels-photo-1181406.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1"
    }
  ];

  // KÉO DỮ LIỆU REAL TỪ DATABASE
  useEffect(() => {
    const fetchFacilities = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/services');
        const result = await response.json();
        
        if (result.success && result.data && result.data.length > 0) {
          // Ánh xạ dữ liệu từ DB sang UI
          const mappedData = result.data.map((srv) => {
            // Tự động phân tích Icon và Giờ dựa vào Mã Dịch Vụ
            let iconCode = 'room_service';
            let timeStr = 'Phục vụ theo yêu cầu';

            if (srv.maDichVu.includes('SPA')) {
              iconCode = 'spa';
              timeStr = 'Mở cửa: 09:00 - 23:00';
            } else if (srv.maDichVu.includes('AMTHUC')) {
              iconCode = 'restaurant';
              timeStr = 'Mở cửa: 06:00 - 22:00';
            } else if (srv.maDichVu.includes('VANCHUYEN')) {
              iconCode = 'airport_shuttle';
              timeStr = 'Sẵn sàng 24/7';
            }

            return {
              id: srv._id,
              title: srv.tenDichVu,
              desc: srv.moTa || 'Trải nghiệm dịch vụ đẳng cấp 5 sao tại The Imperial Hanoi.',
              icon: iconCode,
              time: timeStr,
              // Nếu dịch vụ không có ảnh, dùng ảnh mặc định của khách sạn
              image: srv.hinhAnh || 'https://images.pexels.com/photos/189296/pexels-photo-189296.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
            };
          });
          
          setFacilitiesData(mappedData);
        } else {
          // Nếu DB rỗng, nạp dữ liệu dự phòng
          setFacilitiesData(fallbackData);
        }
      } catch (error) {
        // Nếu lỗi mạng, nạp dữ liệu dự phòng để không sập trang
        console.error("Lỗi tải tiện ích, sử dụng dữ liệu mặc định.");
        setFacilitiesData(fallbackData);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFacilities();
  }, []);

  return (
    <div className={styles.pageWrapper}>
      <Navbar />

      <main>
        {/* Banner Hero */}
        <section className={styles.heroSection}>
          <div 
            className={styles.heroBg} 
            style={{ backgroundImage: "url('https://images.pexels.com/photos/189296/pexels-photo-189296.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1')" }}
          ></div>
          <div className={styles.heroContent}>
            <h1 className={styles.heroTitle}>Tiện Ích & Dịch Vụ</h1>
            <p className={styles.heroDesc}>
              Khám phá hệ thống tiện ích đẳng cấp 5 sao tại The Imperial Hanoi. Từ thư giãn, rèn luyện sức khỏe cho đến các sự kiện quan trọng, chúng tôi luôn sẵn sàng đáp ứng mọi nhu cầu của bạn.
            </p>
          </div>
        </section>

        {/* Trạng thái tải dữ liệu */}
        {isLoading ? (
          <div style={{ padding: '5rem', textAlign: 'center', color: 'var(--primary)' }}>
            Đang tải danh sách tiện ích...
          </div>
        ) : (
          /* Danh sách Tiện ích đan xen */
          <section className={styles.facilitiesContainer}>
            {facilitiesData.map((fac, index) => (
              <div 
                key={fac.id} 
                // Dòng này giúp layout so le: Số chẵn thì ảnh bên trái, số lẻ thì ảnh bên phải
                className={`${styles.facRow} ${index % 2 !== 0 ? styles.reverse : ''}`}
              >
                <div className={styles.imgWrap}>
                  <img src={fac.image} alt={fac.title} className={styles.facImg} />
                </div>
                
                <div className={styles.textWrap}>
                  <div className={styles.facIcon}>
                    <span className="material-symbols-outlined" style={{ fontSize: '28px' }}>
                      {fac.icon}
                    </span>
                  </div>
                  <h2 className={styles.facTitle}>{fac.title}</h2>
                  <p className={styles.facDesc}>{fac.desc}</p>
                  <div className={styles.facMeta}>
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>schedule</span>
                    {fac.time}
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
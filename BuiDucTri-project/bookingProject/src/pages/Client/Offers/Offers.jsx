import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../../components/Client/Layout/Navbar/Navbar';
import Footer from '../../../components/Client/Layout/Footer/Footer';
import styles from './Offers.module.css';

export default function Offers() {
  const navigate = useNavigate();

  const [offersData, setOffersData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Dữ liệu dự phòng (Fallback) nếu Database rỗng hoặc lỗi mạng
  const fallbackData = [
    {
      id: 1,
      badge: "Giảm 20%",
      title: "Ưu Đãi Đặt Sớm (Early Bird)",
      desc: "Lên kế hoạch trước cho chuyến đi hoàn hảo. Giảm ngay 20% trên tổng giá phòng khi bạn đặt trước ít nhất 30 ngày so với ngày nhận phòng.",
      validity: "Áp dụng đến 31/12/2026",
      code: "EARLY26",
      image: "https://images.pexels.com/photos/3144515/pexels-photo-3144515.jpeg?auto=compress&cs=tinysrgb&w=600"
    },
    {
      id: 2,
      badge: "Gói Nghỉ Dưỡng",
      title: "Kỳ Nghỉ Lãng Mạn",
      desc: "Tận hưởng không gian lãng mạn dành cho 2 người. Gói bao gồm 1 đêm nghỉ tại Suite, bữa tối dưới ánh nến tại nhà hàng và 60 phút massage tại Spa.",
      validity: "Chỉ áp dụng cuối tuần",
      code: "ROMANCE",
      image: "https://images.pexels.com/photos/1024359/pexels-photo-1024359.jpeg?auto=compress&cs=tinysrgb&w=600"
    },
    {
      id: 3,
      badge: "Tiết Kiệm",
      title: "Lưu Trú 3 Đêm, Tính Tiền 2",
      desc: "Tặng ngay 1 đêm nghỉ miễn phí khi bạn đặt gói lưu trú 3 đêm liên tiếp tại bất kỳ hạng phòng nào của The Imperial Hanoi. Thêm thời gian khám phá thủ đô!",
      validity: "Áp dụng đến 30/06/2026",
      code: "STAY3PAY2",
      image: "https://images.pexels.com/photos/2034335/pexels-photo-2034335.jpeg?auto=compress&cs=tinysrgb&w=600"
    }
  ];

  // Danh sách ảnh đẹp để gán ngẫu nhiên cho các khuyến mãi từ Database (vì lúc tạo mã ta không up ảnh)
  const defaultImages = [
    "https://images.pexels.com/photos/3144515/pexels-photo-3144515.jpeg?auto=compress&cs=tinysrgb&w=600",
    "https://images.pexels.com/photos/1024359/pexels-photo-1024359.jpeg?auto=compress&cs=tinysrgb&w=600",
    "https://images.pexels.com/photos/2034335/pexels-photo-2034335.jpeg?auto=compress&cs=tinysrgb&w=600",
    "https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=600"
  ];

  // KÉO DỮ LIỆU KHUYẾN MÃI TỪ DATABASE
  useEffect(() => {
    const fetchPromotions = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/promotions');
        const result = await response.json();

        if (result.success && result.data && result.data.length > 0) {
          const now = new Date();

          // Lọc ra các chương trình đang chạy và ánh xạ dữ liệu
          const mappedOffers = result.data
            .filter(p => p.trangThai === 'DANG_CHAY' && new Date(p.ngayKetThuc) >= now)
            .map((p, index) => {
              const badgeText = p.loaiGiamGia === 'PHAN_TRAM' 
                ? `Giảm ${p.giaTriGiam}%` 
                : `Giảm ${p.giaTriGiam.toLocaleString('vi-VN')} đ`;

              return {
                id: p._id,
                badge: badgeText,
                title: p.tenKhuyenMai,
                desc: p.moTa || `Nhập mã ưu đãi ${p.maKhuyenMai} tại bước thanh toán để được áp dụng giảm giá trực tiếp cho hóa đơn đặt phòng của bạn.`,
                validity: `Áp dụng đến ${new Date(p.ngayKetThuc).toLocaleDateString('vi-VN')}`,
                code: p.maKhuyenMai,
                image: defaultImages[index % defaultImages.length] // Xoay vòng ảnh đẹp
              };
            });

          if (mappedOffers.length > 0) {
            setOffersData(mappedOffers);
          } else {
            setOffersData(fallbackData); // Nếu có data nhưng toàn mã hết hạn thì dùng fallback
          }
        } else {
          setOffersData(fallbackData); // Nếu DB rỗng
        }
      } catch (error) {
        console.log("Lỗi tải khuyến mãi, dùng dữ liệu dự phòng.");
        setOffersData(fallbackData); // Lỗi mạng cũng dùng fallback
      } finally {
        setIsLoading(false);
      }
    };

    fetchPromotions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={styles.pageWrapper}>
      <Navbar />

      <main>
        {/* Banner Hero */}
        <section className={styles.heroSection}>
          <div 
            className={styles.heroBg} 
            style={{ backgroundImage: "url('https://images.pexels.com/photos/6082464/pexels-photo-6082464.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1')" }}
          ></div>
          <div className={styles.heroContent}>
            <h1 className={styles.heroTitle}>Khuyến Mãi & Ưu Đãi Độc Quyền</h1>
            <p className={styles.heroDesc}>
              Nâng tầm trải nghiệm lưu trú của bạn với những ưu đãi đặc biệt chỉ có tại The Imperial Hanoi. Đừng bỏ lỡ cơ hội tận hưởng dịch vụ 5 sao với mức giá tốt nhất.
            </p>
          </div>
        </section>

        {/* Trạng thái Loading */}
        {isLoading ? (
           <div style={{ padding: '5rem', textAlign: 'center', color: 'var(--primary)', fontWeight: 'bold' }}>
             Đang tải các chương trình ưu đãi mới nhất...
           </div>
        ) : (
          /* Lưới danh sách Ưu đãi */
          <section className={styles.offersGrid}>
            {offersData.map((offer) => (
              <div key={offer.id} className={styles.offerCard}>
                <div className={styles.imgWrap}>
                  <div className={styles.badge}>{offer.badge}</div>
                  <img src={offer.image} alt={offer.title} className={styles.offerImg} />
                </div>
                
                <div className={styles.cardContent}>
                  <h2 className={styles.offerTitle}>{offer.title}</h2>
                  <p className={styles.offerDesc}>{offer.desc}</p>
                  <div className={styles.offerMeta}>
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>event_available</span>
                    {offer.validity}
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <div className={styles.promoCode}>Mã: {offer.code}</div>
                  <button className={styles.btnBook} onClick={() => navigate('/rooms')}>
                    Đặt ngay
                  </button>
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
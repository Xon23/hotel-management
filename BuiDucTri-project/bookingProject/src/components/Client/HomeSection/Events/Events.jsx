import styles from './Events.module.css';

export default function Events() {
  // Gom toàn bộ nội dung tĩnh vào một mảng dữ liệu
  const eventsData = [
    {
      id: 1,
      image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&q=80&w=600",
      tag: "Ẩm thực - Tháng 11",
      title: "Đêm tiệc Rượu Vang Pháp",
      description: "Thưởng thức thực đơn 5 món đẳng cấp do bếp trưởng Michelin chuẩn bị, kết hợp cùng các dòng vang hảo hạng từ Bordeaux."
    },
    {
      id: 2,
      image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=600",
      tag: "Thư giãn - Gói ưu đãi",
      title: "Gói Spa Mùa Thu",
      description: "Tận hưởng trọn vẹn 90 phút massage trị liệu bằng đá nóng với tinh dầu sen hoàng cung. Tặng kèm trà thảo mộc organic."
    },
    {
      id: 3,
      image: "https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&q=80&w=600",
      tag: "Sự kiện - Đặt trước",
      title: "Triển lãm Cưới Mùa Xuân",
      description: "Lên kế hoạch cho ngày trọng đại của bạn tại không gian tổ chức tiệc cưới hoàng gia sang trọng nhất Hà Nội."
    }
  ];

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h2 className={styles.title}>Sự kiện & Ưu đãi nổi bật</h2>
      </div>
      
      <div className={styles.grid}>
        {/* Dùng hàm map() để duyệt qua mảng và tự động in ra các Card */}
        {eventsData.map((event) => (
          <article className={styles.card} key={event.id}>
            <img src={event.image} alt={event.title} className={styles.cardImage} />
            <div className={styles.cardBody}>
              <span className={styles.tag}>{event.tag}</span>
              <h3 className={styles.cardTitle}>{event.title}</h3>
              <p className={styles.cardText}>{event.description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
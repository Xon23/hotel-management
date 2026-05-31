import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.brand}>
        <span className={styles.title}>The Imperial Hanoi</span>
        <span className={styles.copyright}>© 2023 The Imperial Hanoi Hotel. All rights reserved.</span>
      </div>
      
      <div className={styles.links}>
        <a href="#" className={styles.linkItem}>Privacy Policy</a>
        <a href="#" className={styles.linkItem}>Terms of Service</a>
        <a href="#" className={styles.linkItem}>Cookie Policy</a>
        <a href="#" className={styles.linkItem}>Sitemap</a>
        <a href="#" className={styles.linkItem}>Accessibility</a>
      </div>
    </footer>
  );
}
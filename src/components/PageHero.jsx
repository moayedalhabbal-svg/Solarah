import Photo from './Photo.jsx'
import styles from './PageHero.module.css'

/** The top of a page: a title on a photo that fades into the page. */
export default function PageHero({ photo, icon: Icon, label, title, text, children }) {
  return (
    <header className={styles.hero}>
      <Photo name={photo} className={styles.photo} eager />
      <div className={styles.shade} />
      <div className={styles.text}>
        {label && <p className="pill">{Icon && <Icon size={14} aria-hidden="true" />} {label}</p>}
        <h1 className={styles.title}>{title}</h1>
        {text && <p className={styles.intro}>{text}</p>}
        {children}
      </div>
    </header>
  )
}

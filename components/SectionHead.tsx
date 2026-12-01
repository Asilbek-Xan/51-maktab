/** Bo'lim sarlavhasi: mono yorliq + katta sarlavha + yashil chiziq */
export default function SectionHead({ eyebrow, title, text, center = false, className = '' }: {
  eyebrow?: string; title: React.ReactNode; text?: React.ReactNode; center?: boolean; className?: string;
}) {
  return (
    <div className={`${center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} ${className}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className={`title-bar ${center ? 'title-bar-center' : ''} mt-3 text-3xl font-bold tracking-tight sm:text-[2.6rem] sm:leading-[1.12]`}>{title}</h2>
      {text && <p className="mt-5 text-[17px] leading-relaxed text-muted">{text}</p>}
    </div>
  );
}

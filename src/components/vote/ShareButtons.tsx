"use client";

type Props = {
  shareUrl: string;
  title: string;
  whatsAppLabel: string;
  shareLabel: string;
};

export function ShareButtons({ shareUrl, title, whatsAppLabel, shareLabel }: Props) {
  const text = `${title} — Women Who Move Africa`;
  const wa = `https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`;
  const twitter = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <span className="sr-only">{shareLabel}</span>
      <a href={wa} className="btn btn-hibiscus" target="_blank" rel="noopener noreferrer">
        {whatsAppLabel}
      </a>
      <a href={twitter} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">
        X
      </a>
      <button type="button" className="btn btn-secondary" onClick={copyLink}>
        Copy link
      </button>
    </div>
  );
}
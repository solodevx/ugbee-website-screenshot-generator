import markUrl from '../assets/ugbee-mark.svg'
import wordRaw from '../assets/ugbee-wordmark.svg?raw'

export function Mark({ size = 36, className = '' }) {
  return <img src={markUrl} width={size} height={size} alt="" className={className} />
}

export function Wordmark({ height = 22 }) {
  return (
    <span
      className="word"
      aria-label="ugbeé"
      role="img"
      style={{ display: 'inline-block', height, width: height * (368 / 138) }}
      dangerouslySetInnerHTML={{ __html: wordRaw.replace('<svg ', `<svg height="${height}" width="${height * (368 / 138)}" `) }}
    />
  )
}

export function Brand() {
  return (
    <a href="#top" className="brand" aria-label="ugbeé home">
      <Mark className="mark" />
      <Wordmark />
    </a>
  )
}

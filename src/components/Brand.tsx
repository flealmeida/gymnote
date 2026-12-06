export function Brand({ home = false }: { home?: boolean }) {
  const content = <><img className="brand-symbol" src={`${import.meta.env.BASE_URL}brand-icon.png`} width="44" height="31" alt="" /><img className="brand-wordmark" src={`${import.meta.env.BASE_URL}brand-wordmark.png`} width="135" height="33" alt="Gym Note" /></>;
  return home ? <a className="brand brand-with-logo" href="#/" aria-label="Gym Note home">{content}</a> : <div className="brand brand-with-logo">{content}</div>;
}

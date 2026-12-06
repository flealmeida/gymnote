export function Brand({ home = false }: { home?: boolean }) {
  const content = <><img className="brand-symbol" src={`${import.meta.env.BASE_URL}brand-icon.svg?v=2`} width="46" height="32" alt="" /><img className="brand-wordmark" src={`${import.meta.env.BASE_URL}brand-wordmark.svg?v=2`} width="135" height="25" alt="Gym Note" /></>;
  return home ? <a className="brand brand-with-logo" href="#/" aria-label="Gym Note home">{content}</a> : <div className="brand brand-with-logo">{content}</div>;
}

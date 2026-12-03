// The nav and the footer of every page (index.html, blog.html).
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { T, useLang } from '@/lib/lang';
import { useSite } from '@/lib/site';
import { ADMIN_URL } from '@/lib/api';

export function Nav({ home }: { home: boolean }) {
  const { lang, setLang } = useLang();
  const blog = useSite().data?.settings.features.blog !== false;
  // on the home page the links are its sections; elsewhere they lead back to them
  const Sec = ({ id, children }: { id: string; children: ReactNode }) => (home ? <a href={`#${id}`}>{children}</a> : <Link to={`/#${id}`}>{children}</Link>);
  const brand = <><img src="/img/gaea-mark.png" alt="Gaea Realty" /><b>CINDY YANG</b></>;
  return (
    <nav><div className="wrap">
      {home ? <a className="brand" href="#top">{brand}</a> : <Link className="brand" to="/">{brand}</Link>}
      <div className="links">
        <Sec id="top"><T en="Home Value" zh="房屋估值" /></Sec>
        <Sec id="record"><T en="Track Record" zh="成交战绩" /></Sec>
        {home && <a href="#videos"><T en="Video" zh="视频" /></a>}
        {home && <a href="#listings"><T en="Listings" zh="在售房源" /></a>}
        {home && <a href="#testimony"><T en="Testimony" zh="客户评价" /></a>}
        <Sec id="about"><T en="About" zh="关于 Cindy" /></Sec>
        {blog && <Link to="/blog"><T en="Blog" zh="博客" /></Link>}
      </div>
      <div className="lang">
        <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
        <button className={lang === 'zh' ? 'on' : ''} onClick={() => setLang('zh')}>中文</button>
      </div>
    </div></nav>
  );
}

export function Footer({ home }: { home: boolean }) {
  const s = useSite().data?.settings;
  const email = s?.contact_email || 'cindy@gaearealty.com';
  const blog = s?.features.blog !== false;
  return (
    <footer><div className="wrap">
      <a href="https://www.gaearealty.com" target="_blank" rel="noopener"><img src="/img/gaea-logo-light.png" alt="Gaea Realty" /></a>
      <div>
        {home ? (blog && <><Link to="/blog">Blog</Link> &nbsp;·&nbsp; </>) : <><Link to="/">Home</Link> &nbsp;·&nbsp; </>}
        <a href={`mailto:${email}`}>{email}</a> &nbsp;·&nbsp; <a href={ADMIN_URL}>Admin</a>
      </div>
      <div className="note">© {new Date().getFullYear()} Gaea Realty.{home ? ' Cindy Yang, licensed Realtor.' : ''}</div>
    </div></footer>
  );
}

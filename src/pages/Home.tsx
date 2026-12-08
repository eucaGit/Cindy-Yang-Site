// The home page (index.html): home value chat → track record → videos →
// listings → testimony → about → growth story → "Talk to me as…" → Gaea.
// The words are the old page's; the content comes from G-Force (doc/cindy-site.md).
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Chat, { useChat } from '@/components/Chat';
import Count from '@/components/Count';
import { Footer, Nav } from '@/components/Chrome';
import { langPath, T, useLang } from '@/lib/lang';
import { useReveal, useSite } from '@/lib/site';
import { asset, money, when } from '@/lib/format';
import type { Review, Sale, Stats, Video } from '@/lib/api';
import {
  resolveVideoCategory,
  VIDEO_CATEGORIES,
  videoCategoryLabel,
  type VideoCategory,
} from '@/lib/categories';
import { applyHeadMeta, buildAlternates, buildHomeJsonLd } from '@/lib/seo';

// The old page's numbers, until the site's own arrive.
const STATS: Stats = { homes_closed: 169, total_volume_m: 304, largest_m: 11.56, reviews: 52, seller_past_year: '32 · $56.2M', seller_5yr: '80 · $122M', avg_price: '$1.8M' };
const HERO_BG = 'https://images.homes.com/listings/116/4216591082-857101821/37-de-bell-dr-atherton-ca-primaryphoto.jpg';
const bg = (u: string) => (u ? { backgroundImage: `url('${asset(u)}')` } : undefined);
// "32 · $56.2M" -> ["32", "$56.2M"]
const split = (s: string) => { const [a, ...b] = String(s || '').split(' · '); return [a, b.join(' · ')]; };

export default function Home() {
  const { data } = useSite();
  const { lang, zh, L } = useLang();
  const chat = useChat();
  const loc = useLocation();
  useReveal();
  const s = data?.settings;
  const stats = { ...STATS, ...(s?.stats || {}) };
  const on = (k: string) => s?.features[k] !== false;

  useEffect(() => {
    const alt = buildAlternates('/', lang, true, true);
    applyHeadMeta({
      title: zh
        ? 'Cindy Yang · Gaea 家易地产 · 硅谷买卖房专家'
        : 'Cindy Yang · Gaea Realty · Silicon Valley Real Estate',
      description: zh
        ? 'Cindy Yang — 硅谷 Gaea 家易地产联合创始人，累计成交近 3 亿美元。专注 Palo Alto、Los Altos、Cupertino、Sunnyvale、San Jose 等 10 城买卖房与估值。'
        : 'Cindy Yang — Silicon Valley real estate investor, co-founder of Gaea Realty, and women-empowerment advocate. 169+ homes closed across Santa Clara County.',
      canonical: alt.canonical,
      alternates: alt.alternates,
      noindex: alt.noindex,
      jsonLd: buildHomeJsonLd(lang),
    });
  }, [lang, zh]);

  // arriving from another page at /#section: go there once the content is in
  useEffect(() => {
    if (!data || !loc.hash) return;
    document.getElementById(decodeURIComponent(loc.hash.slice(1)))?.scrollIntoView();
  }, [data, loc.hash]);

  const [heroSrc, setHeroSrc] = useState('');
  useEffect(() => { if (s) setHeroSrc(asset(s.hero_photo) || '/img/cindy-hero.jpg'); }, [s]);

  const [past1, past1Amt] = split(stats.seller_past_year);
  const [past5, past5Amt] = split(stats.seller_5yr);

  return (
    <>
      <Nav home />

      {/* 01 · HERO: What's my home worth? (chat) */}
      <header className="hero" id="top" style={bg(HERO_BG)}><div className="wrap hero-grid">
        <div>
          <div className="eyebrow reveal"><b>01</b> &nbsp;<T en="Get Value · Gaea Realty" zh="房屋估值 · Gaea 家易地产" /></div>
          <h1 className="reveal" style={{ marginTop: 22 }}>
            <span data-l="en">What’s my home worth?<small>Talk to Cindy Yang. Type your address and your home’s condition — or just tell me about anything.</small></span>
            <span data-l="zh">我的房子值多少？<small>和 Cindy Yang 聊聊。输入地址和房屋状况，或者，想聊什么都可以。</small></span>
          </h1>
          {on('valuation_chat') && <Chat email={s?.contact_email || 'cindy@gaearealty.com'} />}
        </div>
        <div className="photo reveal">
          <img src={heroSrc || '/img/cindy-hero.jpg'} alt="Cindy Yang" onError={() => setHeroSrc('/cindy.png')} />
          <span className="ph-logo"><img src="/img/gaea-mark-light.png" alt="" /><b>CINDY YANG · GAEA REALTY</b></span>
        </div>
      </div></header>

      {/* 02 · TRACK RECORD + PORTFOLIO */}
      <section id="record" style={{ paddingTop: 40, borderTop: 0 }}><div className="wrap">
        <div className="stats reveal">
          <div className="stat"><div className="v"><Count to={stats.homes_closed} />+</div><div className="k"><T en="Homes closed" zh="成交套数" /></div></div>
          <div className="stat"><div className="v">$<Count to={stats.total_volume_m} />M+</div><div className="k"><T en="Total sales volume" zh="累计成交金额" /></div></div>
          <div className="stat"><div className="v">$<Count to={stats.largest_m} dec={2} />M</div><div className="k"><T en="Largest single transaction" zh="单笔最高成交" /></div></div>
          <div className="stat"><div className="v"><Count to={stats.reviews} /></div><div className="k"><T en="Five-star reviews · Zillow + Google" zh="五星评价 · Zillow + Google" /></div></div>
        </div>
        <div className="pill-row">
          {past1 && <div className="pill glass"><b>{past1}</b><T en={`seller transactions in the past year · ${past1Amt}`} zh={`过去一年卖方成交 · ${past1Amt}`} /></div>}
          {past5 && <div className="pill glass"><b>{past5}</b><T en={`seller-side deals in 5 years · ${past5Amt}`} zh={`五年卖方成交 · ${past5Amt}`} /></div>}
          {stats.avg_price && <div className="pill glass"><b>{stats.avg_price}</b><T en="average price · range $665K – $11.6M" zh="平均成交价 · 区间 $665K – $11.6M" /></div>}
        </div>

        {data && data.sales[0] && <Feature s={data.sales[0]} chat={on('valuation_chat')} />}

        <div style={{ marginTop: 84 }}>
          <div className="eyebrow"><b>02</b> &nbsp;Track Record</div>
          <h2 style={{ marginTop: 16 }}><T en={<>A strong portfolio.<br />Every home sold, a promise kept.</>} zh={<>一份扎实的战绩。<br />每一套成交，都是一次兑现。</>} /></h2>
          <p className="lead" style={{ marginTop: 18 }}><T en="With my whole heart, I bring trustworthy results. For sellers, trust is not a slogan — it is the sold sign." zh="我用全部诚意，带来值得信赖的结果。对卖家而言，信任不是口号，而是成交的那一刻。" /></p>
        </div>
        <Portfolio sales={data?.sales || []} />
        <p className="note" style={{ marginTop: 16 }}><T en="Closed sales from Cindy’s public Zillow and Homes.com profiles (MLS-sourced public record), sorted by price. Sale dates older than a few months are shown to the month or year as published. Totals above are from Homes.com." zh="成交记录来自 Cindy 的 Zillow 与 Homes.com 公开主页（源自 MLS 的公开成交记录），按成交价从高到低排列。较早的成交日期按来源页面精确到月或年。上方总计数据来自 Homes.com。" /></p>
      </div></section>

      {/* 03 · VIDEOS */}
      {on('video') && data && data.videos.length > 0 && (
        <section id="videos" className="dark"><div className="wrap">
          <div className="eyebrow"><b>03</b> &nbsp;<T en="Video · Home Tours & Insights" zh="视频专区 · 独家房源与成长分享" /></div>
          <h2 style={{ marginTop: 16 }}><T en="See how we present a home." zh="看看我们如何呈现一个家。" /></h2>
          <p className="lead" style={{ marginTop: 18 }}><T en="Exclusive listings, seller playbooks, and reflections on growth — presented bilingually." zh="独家代理房源、卖房秘籍与成长感悟 —— 中英文双语呈现。" /></p>
          <VideoGallery videos={data.videos} />
          <a className="btn ghost" style={{ marginTop: 28 }} href={s?.channel || 'https://www.youtube.com/@gaearealty'} target="_blank" rel="noopener"><T en="More on YouTube" zh="在 YouTube 查看更多" /></a>
        </div></section>
      )}

      {/* 04 · CURRENT LISTINGS */}
      <section id="listings"><div className="wrap">
        <div className="eyebrow"><b>04</b> &nbsp;Listings</div>
        <h2 style={{ marginTop: 16 }}><T en="On the market now." zh="正在出售。" /></h2>
        <div className="grid">
          {(data?.listings || []).map(h => (
            <div className="home glass" key={h.id}>
              <div className="ph" style={bg(h.photo)}>{h.photo ? '' : 'GAEA'}</div>
              <div className="bd">
                {h.status && <span className="tag">{h.status}</span>}
                <div className="p">{h.price}</div><div>{h.addr}</div><div className="meta">{h.meta}</div>
                <div className="d">{L(h.desc_en, h.desc_zh || h.desc_en)}</div>
                {on('valuation_chat') && <button className="btn ghost" onClick={() => chat.seed(`I’m interested in ${h.addr}.`, `我对 ${h.addr} 感兴趣。`)}>{L('Ask about this home', '咨询这套房')}</button>}
              </div>
            </div>
          ))}
        </div>
      </div></section>

      {/* 05 · TESTIMONY */}
      <section id="testimony" className="dark"><div className="wrap">
        <div className="eyebrow"><b>05</b> &nbsp;Testimony</div>
        <h2 style={{ marginTop: 16 }}><T en={<>5.0 stars.<br />In their words.</>} zh={<>5.0 星。<br />来自客户的原话。</>} /></h2>
        <p className="lead" style={{ marginTop: 18 }}><T en="52 five-star reviews — 36 on Zillow, 16 on Google." zh="52 条五星评价 —— Zillow 36 条，Google 16 条。" /></p>
        <Reviews reviews={data?.reviews || []} />
        <p className="note"><T en="Verbatim from Cindy’s public Zillow and Google Business profiles. Reviews posted on both sites are shown once." zh="原文摘自 Cindy 的 Zillow 与 Google 商家公开页面；两处重复发布的评价只显示一次。" /></p>
      </div></section>

      {/* 06 · ABOUT (verbatim bio, CN + EN) */}
      <section id="about"><div className="wrap">
        <div className="eyebrow"><b>06</b> &nbsp;<T en="About Cindy" zh="关于 Cindy" /></div>
        <p style={{ marginTop: 18, fontSize: 20, fontWeight: 500 }}><T en="Cindy Yang | Real Estate Investor · Company Founder · Champion of Women’s Empowerment" zh="Cindy Yang｜地产投资人 · 企业创始人 · 女性赋能践行者" /></p>
        <h2 style={{ marginTop: 14 }}><T en={<>Build a career with expertise.<br />Expand boundaries with action.</>} zh={<>以专业建立事业，<br />以行动拓展边界。</>} /></h2>
        <p className="lead" style={{ marginTop: 22, maxWidth: 900 }}><T en="From the Texas A&M military academy to Silicon Valley real estate, from hands-on investing to restaurant entrepreneurship, Cindy has turned 16 years of studying, living and investing in the United States into judgment, execution, and the ability to create opportunity." zh="从 Texas A&M 军校到硅谷地产，从投资实战到餐饮创业，Cindy 将16年在美求学，生活与投资经历，转化为判断力，执行力与创造机会的能力。" /></p>
        <div className="bio">
          <div className="col">
            <h3><T en="Education & Leadership | Building a foundation through rigorous training" zh="教育与领导力｜在严格训练中建立底色" /></h3>
            <p><T en="A graduate of Texas A&M University with a bachelor’s degree in Economics and Finance. She served as an honor officer in the Corps of Cadets, was a scholarship recipient, and was one of only three Asian women in her class. Her years of military-school life and study shaped her self-discipline, sense of responsibility, and the resilience to push things through under pressure." zh="毕业于 Texas A&M University，拥有经济与金融本科学历。曾为 Corps of Cadets荣誉军官，奖学金获得者，也是同届仅有的三位亚裔女性之一。军校生活学习经历塑造了她的自律、担当，以及面对压力时推动事情落地的韧性。" /></p>
            <h3><T en="Real Estate & Investing | Building judgment through practice, and trust through results" zh="地产与投资｜用实战积累判断，用结果建立信任" /></h3>
            <p><T en="As co-founder of GAEA Realty (家易地产) in Silicon Valley and a seasoned real estate investor, she has closed nearly $300 million in total transaction volume, with a single transaction exceeding $10 million. She personally leads residential addition, remodel and rebuild projects in Silicon Valley, gaining experience through both transactions and construction, and turning investment judgment into concrete action." zh="作为硅谷 GAEA 家易地产联合创始人、资深地产投资人，累计成交金额近3亿美元，单笔成交金额超过1,000万美元。亲自操盘硅谷住宅加建、改建与重建项目，在交易与建设实践中积累经验，将投资判断落实为具体行动。" /></p>
          </div>
          <div className="mid reveal"><img src="/cindy.png" alt="Cindy Yang" /></div>
          <div className="col">
            <h3><T en="Entrepreneurship & Women’s Empowerment | Turning personal growth into opportunity for more people" zh="创业与女性赋能｜把个人成长转化为更多人的机会" /></h3>
            <p><T en="As founder of the restaurant brand SOHO Asian Fusion, she connects entrepreneurship with women’s employment, dedicated to creating jobs for women and supporting their career growth and financial independence. As a delegate to the 2027 UN Women’s Conference, she will continue to focus on women’s development, making empowerment real in everyday work and life." zh="作为餐饮品牌 SOHO Asian Fusion 创始人，她将创业与女性就业相连接，致力于为女性创造工作机会，支持职业成长与经济独立。作为2027年联合国妇女代表大会参会代表，她将继续关注女性发展，让赋能落在真实的工作与生活中。" /></p>
          </div>
        </div>
        <div className="creed"><T en="Integrity first. Action first. Long-term thinking." zh="诚信为本，行动为先，长期主义。" /></div>
        <p className="lead" style={{ marginTop: 14 }}><T en="In a finite life, go further, see a bigger world, and open up possibilities for more women." zh="在有限的人生里，走更远的路，看更大的世界，也为更多女性打开可能。" /></p>
      </div></section>

      {/* 07 · GROWTH STORY → blog */}
      <section id="story"><div className="wrap">
        <div className="eyebrow"><b>07</b> &nbsp;<T en="My Growth Journey" zh="成长历程" /></div>
        <h2 style={{ marginTop: 16 }}><T en="From cadet to founder." zh="从军校学员，到创业者。" /></h2>
        <div className="story">
          <Link to={langPath('/blog/from-cadet-to-founder', lang)} className="reveal"><img src="/img/growth-journey.webp" alt="Cindy Yang — My Growth Journey, from cadet to graduate" loading="lazy" /></Link>
          <div className="stack">
            <Link to={langPath('/blog/from-cadet-to-founder', lang)} className="reveal"><img src="/img/corps-of-cadets.webp" alt="Cindy Yang — Texas A&M University Corps of Cadets" loading="lazy" /></Link>
            <Link className="post-card glass reveal" to={langPath('/blog/from-cadet-to-founder', lang)}>
              <div className="eyebrow" style={{ fontSize: 11 }}><b>Blog</b></div>
              <h3><T en="How a military-school student became a Silicon Valley founder" zh="一个军校生，如何走进硅谷地产与创业" /></h3>
              <p><T en="Discipline, perseverance, growth — read the story →" zh="自律、坚持、成长 —— 阅读全文 →" /></p>
            </Link>
          </div>
        </div>
        {on('blog') && (
          <div className="posts">
            {(data?.posts || []).filter(p => p.slug !== 'from-cadet-to-founder').slice(0, 3).map(p => (
              <Link key={p.slug} className="post-card glass" to={langPath(`/blog/${encodeURIComponent(p.slug)}`, lang)}>
                {p.cover && <div className="cv" style={bg(p.cover)} />}
                <div className="in"><div className="note">{p.date}</div><h3>{L(p.title_en, p.title_zh || p.title_en)}</h3><p>{L(p.excerpt_en, p.excerpt_zh || p.excerpt_en)}</p></div>
              </Link>
            ))}
          </div>
        )}
      </div></section>

      <Roles chat={on('valuation_chat')} />

      {/* 09 · GAEA */}
      <section id="gaea" className="veil dark" style={bg(HERO_BG)}><div className="wrap gaea-band">
        <img className="logo-lg" src="/img/gaea-logo-light.png" alt="Gaea Realty 家易地产" />
        <div>
          <div className="eyebrow"><b>09</b> &nbsp;Gaea Realty</div>
          <h2 style={{ marginTop: 16 }}><T en={<>Gaea — the ground<br />everything grows from.</>} zh="Gaea —— 万物生长的大地。" /></h2>
          <p className="lead" style={{ marginTop: 20 }}><T en="Gaea Realty (家易地产) is a Silicon Valley brokerage built on integrity, action and long-term relationships. Cindy is a co-founder." zh="Gaea 家易地产是一家立足硅谷、以诚信、行动与长期关系为本的经纪公司。Cindy 为联合创始人之一。" /></p>
          <a className="btn ghost" style={{ marginTop: 26 }} href="https://www.gaearealty.com" target="_blank" rel="noopener">gaearealty.com</a>
        </div>
      </div></section>

      <Footer home />

      {on('valuation_chat') && <button className="fab" onClick={chat.focusQ}>✦ <T en="What’s my home worth?" zh="我的房子值多少？" /></button>}
    </>
  );
}

type Lf = <V>(en: V, zh: V) => V;
const sideOf = (v: string, L: Lf) => ({ seller: L('Listing side', '卖方代理'), buyer: L('Buyer side', '买方代理'), 'co-list': L('Co-listing', '联合挂牌') } as Record<string, string>)[v] || v;
const specOf = (x: Sale, L: Lf) => [x.bd && `${x.bd} ${L('bd', '房')}`, x.ba && `${x.ba} ${L('ba', '卫')}`, x.sqft && `${x.sqft} ${L('sqft', '尺')}`].filter(Boolean).join(' · ');

function Feature({ s: x, chat: hasChat }: { s: Sale; chat: boolean }) {
  const { L, zh } = useLang();
  const chat = useChat();
  return (
    <div className="feature reveal" id="feature" style={bg(x.photo)}>
      <div className="tx">
        <span className="badge">{L('LARGEST SALE', '单笔最高成交')}</span>
        <div className="p">{money(x.price)}</div><div className="a">{x.addr}</div>
        <div className="meta">{specOf(x, L)}</div><div className="meta">{L('Sold', '成交于')} {when(x.date, zh)} · {sideOf(x.side, L)}</div>
        {hasChat && <div style={{ marginTop: 14 }}><a className="btn" href="#top" onClick={() => chat.seed('I’d like to talk about selling my home.', '我想聊聊卖房。')}>{L('Get your home’s value', '获取你的房屋估值')}</a></div>}
      </div>
    </div>
  );
}

function Portfolio({ sales }: { sales: Sale[] }) {
  const { L, zh } = useLang();
  const [f, setF] = useState<'all' | 'seller' | 'buyer'>('all');
  const [all, setAll] = useState(false);
  const S = sales.slice(1).filter(x => f === 'all' || (f === 'seller' ? x.side === 'seller' || x.side === 'co-list' : x.side === 'buyer'));
  const show = all ? S : S.slice(0, 24);
  const n = S.length + (f === 'all' && sales.length ? 1 : 0);
  const tab = (k: typeof f, en: string, zhs: string) => (
    <button className={`tab${f === k ? ' on' : ''}`} onClick={() => { setF(k); setAll(false); }}><T en={en} zh={zhs} /></button>
  );
  return (
    <>
      <div className="pf-head">
        <div className="tabs">{tab('all', 'All sales', '全部成交')}{tab('seller', 'Sold for sellers', '为卖家售出')}{tab('buyer', 'Bought for buyers', '为买家购入')}</div>
        <span className="note">{L(`${n} closed sales`, `共 ${n} 笔成交`)}</span>
      </div>
      <div className="pf" id="pf">
        {show.map(x => (
          <div className="pc glass" key={x.id}>
            <div className={`im${x.photo ? '' : ' none'}`} style={bg(x.photo)}><span className="badge">SOLD</span></div>
            <div className="bd">
              <div className="p">{money(x.price)}</div><div className="a">{x.addr.replace(/, CA \d{5}$/, '')}</div><div className="meta">{specOf(x, L)}</div>
              <div className="r"><span>{when(x.date, zh)}</span><span>{sideOf(x.side, L)}</span></div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 22, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        {S.length > 24 && (
          <button className="btn ghost" onClick={() => { setAll(!all); if (all) document.getElementById('pf')?.scrollIntoView({ block: 'start' }); }}>
            {all ? L('Show fewer', '收起') : L(`Show all ${S.length}`, `查看全部 ${S.length} 笔`)}
          </button>
        )}
      </div>
    </>
  );
}

function VideoGallery({ videos }: { videos: Video[] }) {
  const { zh } = useLang();
  const [cat, setCat] = useState<'all' | VideoCategory>('all');
  const countOf = (k: 'all' | VideoCategory) =>
    k === 'all' ? videos.length : videos.filter(v => resolveVideoCategory(v) === k).length;
  const shown = cat === 'all' ? videos : videos.filter(v => resolveVideoCategory(v) === cat);

  return (
    <>
      <div className="tabs" style={{ marginTop: 30 }}>
        <button className={`tab${cat === 'all' ? ' on' : ''}`} onClick={() => setCat('all')}>
          {zh ? `全部 (${countOf('all')})` : `All (${countOf('all')})`}
        </button>
        {VIDEO_CATEGORIES.map(c => (
          <button key={c.key} className={`tab${cat === c.key ? ' on' : ''}`} onClick={() => setCat(c.key)}>
            {zh ? `${c.zh} · ${c.en} (${countOf(c.key)})` : `${c.en} · ${c.zh} (${countOf(c.key)})`}
          </button>
        ))}
      </div>
      {shown.length > 0 ? (
        <div className="vids">
          {shown.map(v => <VideoCard key={v.id} video={v} />)}
        </div>
      ) : (
        <div className="vids-empty glass">
          <b>{zh ? '精彩视频即将上线' : 'New videos coming soon'}</b>
          <p>{zh ? '本栏目内容正在持续更新，敬请期待。' : 'New bilingual videos for this category are on the way.'}</p>
        </div>
      )}
    </>
  );
}

function VideoCard({ video: v }: { video: Video }) {
  const { zh } = useLang();
  const [play, setPlay] = useState(false);
  const cat = videoCategoryLabel(resolveVideoCategory(v));
  const enTitle = (v.title_en || '').trim();
  const zhTitle = (v.title_zh || '').trim();
  const mainTitle = zh ? (zhTitle || enTitle) : (enTitle || zhTitle);
  const altTitle = zh
    ? (enTitle && enTitle !== mainTitle ? enTitle : '')
    : (zhTitle && zhTitle !== mainTitle ? zhTitle : '');
  const sub = zh ? (v.sub_zh || v.sub_en || '') : (v.sub_en || v.sub_zh || '');

  return (
    <div className="vid glass">
      <div className="fr" style={play ? undefined : { backgroundImage: `url('https://i.ytimg.com/vi/${v.youtube}/hqdefault.jpg')` }} onClick={() => setPlay(true)}>
        {play
          ? <iframe src={`https://www.youtube-nocookie.com/embed/${v.youtube}?autoplay=1&rel=0`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen title={mainTitle || 'Video'} />
          : <i />}
      </div>
      <div className="cap">
        <span className="cat-label">{zh ? `${cat.zh} · ${cat.en}` : `${cat.en} · ${cat.zh}`}</span>
        <div className="cap-main">{mainTitle}</div>
        {altTitle && <div className="cap-alt">{altTitle}</div>}
        {sub && <span className="cap-sub">{sub}</span>}
      </div>
    </div>
  );
}

function Reviews({ reviews }: { reviews: Review[] }) {
  const { L } = useLang();
  const [k, setK] = useState<'s' | 'b' | 'all'>('s');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const R = reviews.filter(r => k === 'all' || r.k === k || (k === 'b' && r.k === 'c'));
  const tab = (v: typeof k, en: string, zh: string) => <button className={`tab${k === v ? ' on' : ''}`} onClick={() => setK(v)}><T en={en} zh={zh} /></button>;
  return (
    <>
      <div className="tabs" style={{ marginTop: 28 }}>{tab('s', 'Sellers', '卖家')}{tab('b', 'Buyers', '买家')}{tab('all', 'All', '全部')}</div>
      <div className="rv">
        {R.map(r => {
          const long = r.t.length > 520;
          const isOpen = open.has(r.id);
          return (
            <figure className="glass" key={r.id}>
              <div className="stars">★★★★★</div>
              <blockquote className={long && !isOpen ? 'clamp' : ''}>
                {r.t.split(/\n\n/).map((p, i) => <span key={i}>{i > 0 && <><br /><br /></>}{p}</span>)}
              </blockquote>
              {long && (
                <button className="more" onClick={() => setOpen(o => { const n = new Set(o); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })}>
                  {isOpen ? L('Show less', '收起') : L('Read full review', '展开全文')}
                </button>
              )}
              <figcaption><b>{r.n}</b> · {r.w} · {r.d} · {r.src === 'Z' ? 'Zillow' : 'Google'}</figcaption>
            </figure>
          );
        })}
      </div>
    </>
  );
}

// Stand-in photos for the three role panes (the old page's to-do: Cindy's own).
const STOCK = { adv: '1522071820081-009f0129c71c', ent: '1517248135467-4c7edcad34c4', mom: '1511895426328-dc8714191300' };
const stock = (id: string) => ({ backgroundImage: `url(https://images.unsplash.com/photo-${id}?w=1100&q=75&auto=format&fit=crop)` });

function Roles({ chat: hasChat }: { chat: boolean }) {
  const chat = useChat();
  const [t, setT] = useState<'adv' | 'ent' | 'mom'>('adv');
  const tab = (v: typeof t, en: string, zh: string) => <button className={`tab${t === v ? ' on' : ''}`} onClick={() => setT(v)}><T en={en} zh={zh} /></button>;
  const ask = (en: string, zh: string) => hasChat && <button className="btn" onClick={() => chat.seed(en, zh)}><T en="Ask Cindy" zh="向 Cindy 提问" /></button>;
  return (
    <section id="roles"><div className="wrap">
      <div className="eyebrow"><b>08</b> &nbsp;<T en="Who I am" zh="我是谁" /></div>
      <h2 style={{ marginTop: 16 }}><T en="Talk to me — as…" zh="请与我交流 —— 以这些身份：" /></h2>
      <div className="tabs" style={{ marginTop: 30 }}>{tab('adv', 'an Advocate', '倡导者')}{tab('ent', 'an Entrepreneur', '创业者')}{tab('mom', 'a Mother', '母亲')}</div>
      <div className={`pane glass${t === 'adv' ? ' on' : ''}`}>
        <div><h3><T en="Empowering women to build independence." zh="让女性拥有自己的事业与独立。" /></h3><div className="slot" style={stock(STOCK.adv)}><div>Sample<small><T en="Cindy at a women’s event" zh="Cindy 在女性活动现场" /></small></div></div></div>
        <div><p><T en="A delegate to the 2027 UN Women’s Conference, Cindy keeps one question at the center: how does growth become opportunity for others? Ask her about careers, confidence, returning to work, or building something of your own." zh="作为 2027 年联合国妇女代表大会参会代表，Cindy 始终关心：个人成长，如何变成他人的机会？职业、自信、重返职场、开始自己的事业 —— 都可以聊。" /></p>
          {ask('I’d like to talk about women’s career and empowerment.', '我想聊聊女性职业发展与赋能。')}</div>
      </div>
      <div className={`pane glass${t === 'ent' ? ' on' : ''}`}>
        <div><h3><T en="From SOHO Asian Fusion to Silicon Valley property." zh="从 SOHO Asian Fusion 到硅谷地产。" /></h3><div className="slot" style={stock(STOCK.ent)}><div>Sample<small><T en="SOHO Asian Fusion / the team" zh="SOHO Asian Fusion / 团队" /></small></div></div></div>
        <div><p><T en="Founder of restaurant brand SOHO Asian Fusion and co-founder of Gaea Realty. She builds teams, creates jobs — especially for women — and has personally run residential addition, remodel and rebuild projects in the Valley." zh="餐饮品牌 SOHO Asian Fusion 创始人、Gaea 家易地产联合创始人。她组建团队、创造就业（尤其为女性），并亲自操盘硅谷住宅加建、改建与重建项目。" /></p>
          {ask('I’m an entrepreneur thinking about real estate investing.', '我是创业者，想了解地产投资。')}</div>
      </div>
      <div className={`pane glass${t === 'mom' ? ' on' : ''}`}>
        <div><h3><T en="Choosing a home is choosing a life for your family." zh="选一个家，就是为家人选择一种生活。" /></h3><div className="slot" style={stock(STOCK.mom)}><div>Sample<small><T en="Cindy with family" zh="Cindy 与家人" /></small></div></div></div>
        <div><p><T en="Schools, commute, community, space to grow. Cindy answers as a parent first, then as an agent — with the patience and honesty her clients mention again and again." zh="学区、通勤、社区、成长空间。Cindy 先以母亲的角度、再以经纪人的角度回答 —— 客户一再提到的耐心与坦诚。" /></p>
          {ask('We’re a family thinking about our next home.', '我们是一家人，在考虑下一个家。')}</div>
      </div>
    </div></section>
  );
}

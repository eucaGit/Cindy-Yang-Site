// "What's my home worth?" (index.html's chat): the same scripted steps and
// words. The end changed (doc/cindy-site.md C2): "Send to Cindy" posts the lead
// to G-Force, where it becomes Cindy's client, instead of opening an email.
// Other sections fill the box through useChat().seed (the old seed()).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { sendLead } from '@/lib/api';
import { T, useLang } from '@/lib/lang';
import Turnstile, { TURNSTILE_KEY } from './Turnstile';

interface ChatApi { seed: (en: string, zh: string) => void; focusQ: () => void; register: (r: Registered) => void }
interface Registered { setQ: (t: string) => void; focus: () => void; scroll: () => void }
const Ctx = createContext<ChatApi | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { L } = useLang();
  const reg = useRef<Registered | null>(null);
  const focusQ = useCallback(() => {
    reg.current?.scroll();
    setTimeout(() => reg.current?.focus(), 500);
  }, []);
  const api = useMemo<ChatApi>(() => ({
    register: r => { reg.current = r; },
    focusQ,
    seed: (en, zh) => { reg.current?.setQ(L(en, zh)); focusQ(); },
  }), [L, focusQ]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useChat(): ChatApi {
  const c = useContext(Ctx);
  if (!c) throw new Error('useChat outside ChatProvider');
  return c;
}

type Who = 'c' | 'u';
interface Msg { who: Who; text: string; send?: number }
interface Lead { address?: string; condition?: string; timeline?: string; topic?: string; contact?: string }
type Step = 'start' | 'other' | 'cond' | 'when' | 'contact' | 'done';

const looksAddr = (t: string) => /\d{2,6}\s+[A-Za-z0-9 .'-]+\b(st|street|ave|avenue|dr|drive|rd|road|ln|lane|ct|court|way|blvd|pl|place|cir|ter|loop|trl|sq)\b/i.test(t) || /,\s*(ca|california)\b|\b9\d{4}\b/i.test(t);
// an email, or a whole number of 10–15 digits (a US number, or a Chinese mobile such as 138-0013-8000),
// the same rule as the backend's contactOf (agentsite/leads.js)
const looksContact = (t: string) => t.includes('@')
  || (t.match(/(?<!\d)\+?\(?\d[\d\s().-]{6,24}\d(?!\d)/g) || []).some(m => { const n = m.replace(/\D/g, '').length; return n >= 10 && n <= 15; });
const addTopic = (l: Lead, t: string) => (l.topic ? `${l.topic}\n${t}` : t);

export default function Chat({ email }: { email: string }) {
  const { L, lang } = useLang();
  const chat = useChat();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [chips, setChips] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const step = useRef<Step>('start');
  const lead = useRef<Lead>({});
  const sends = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const honey = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chat.register({
      setQ,
      focus: () => input.current?.focus(),
      scroll: () => box.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    });
  }, [chat]);
  useEffect(() => { if (thread.current) thread.current.scrollTop = 1e6; }, [msgs]);

  const say = (who: Who, text: string, send?: number) => setMsgs(m => [...m, { who, text, send }]);

  const greet = useCallback(() => {
    step.current = 'start';
    lead.current = {};
    setMsgs([{ who: 'c', text: L('Hi, I’m Cindy. Tell me your home’s address and condition — or just tell me about anything on your mind.', '你好，我是 Cindy。告诉我你房子的地址和状况，或者，想聊什么都可以。') }]);
    setChips(L(['What’s my home worth?', 'Thinking of selling in 2027', 'Should I remodel before selling?', 'Something else'], ['我的房子值多少？', '打算 2027 年卖房', '卖房前要不要装修？', '聊点别的']));
  }, [L]);
  // a fresh chat follows the language switch (the old greetIfFresh)
  const fresh = msgs.length <= 1;
  useEffect(() => { if (fresh) greet(); }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  function finish() {
    step.current = 'done';
    sends.current += 1;
    say('c', L('Thank you! Tap below to send this to me — I reply personally, usually the same day.', '谢谢！点下面的按钮把这些发给我 —— 我会亲自回复，通常当天。'), sends.current);
  }

  function reply(t: string) {
    const l = lead.current;
    if (looksContact(t)) { l.contact = l.contact ? `${l.contact}\n${t}` : t; finish(); return; }
    const s = step.current;
    if (s === 'start' || s === 'other') {
      if (looksAddr(t)) {
        l.address = t; step.current = 'cond';
        say('c', L(`Got it — ${t}. How would you describe the condition? Original, updated, fully remodeled, or needs work?`, `收到 —— ${t}。房子目前是什么状况？原始状态、部分更新、全面翻新，还是需要修缮？`));
        setChips(L(['Original condition', 'Partly updated', 'Fully remodeled', 'Needs work'], ['原始状态', '部分更新', '全面翻新', '需要修缮']));
        return;
      }
      if (/worth|value|估值|值多少|sell|卖/i.test(t)) {
        step.current = 'start';
        say('c', L('Happy to help. What’s the property address? Add beds/baths or anything special if you like.', '很乐意帮你。房子的地址是？也可以顺便告诉我几房几卫、有什么特别之处。'));
        return;
      }
      l.topic = addTopic(l, t); step.current = 'contact';
      say('c', L('Thank you for sharing — I’ll read this personally. What’s the best phone or email to reach you?', '谢谢你告诉我，我会亲自看。方便留一个电话或邮箱吗？'));
      return;
    }
    if (s === 'cond') {
      l.condition = t; step.current = 'when';
      say('c', L('Thanks. When are you thinking of selling?', '明白了。你大概计划什么时候出售？'));
      setChips(L(['Now', 'In 3–6 months', 'Next year', 'Just curious'], ['现在', '3–6 个月内', '明年', '只是了解一下']));
      return;
    }
    if (s === 'when') {
      l.timeline = t; step.current = 'contact';
      say('c', L('Perfect. I’ll pull real comparable sales and come back with a value range and a plan. What’s the best phone or email to reach you?', '好的。我会根据真实可比成交，给你一个价格区间和出售方案。留一个电话或邮箱吧？'));
      return;
    }
    if (s === 'contact') {
      l.topic = addTopic(l, t);
      say('c', L('Could you leave a phone number or email so I can reply?', '可以留一个电话或邮箱吗？这样我才能回复你。'));
      return;
    }
    if (s === 'done') { l.topic = addTopic(l, t); finish(); }
  }

  function send(text = q) {
    const t = text.trim();
    if (!t) { input.current?.focus(); return; }
    setQ('');
    say('u', t);
    setChips([]);
    setTimeout(() => reply(t), 450);
  }

  // the conversation so far, for the lead (the old mailto body's "Conversation")
  const log = msgs.map(m => ({ who: m.who, text: m.text }));

  return (
    <div className="chatbox glass reveal" id="chat" ref={box}>
      <div className="thread" ref={thread}>
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.who}`}>
            {m.who === 'c' && <b>CINDY</b>}{m.text}
            {m.send && <SendLead key={m.send} lead={lead.current} log={log} email={email} honey={honey} />}
          </div>
        ))}
      </div>
      <div className="chatin">
        <textarea
          ref={input} rows={1} value={q} onChange={e => setQ(e.target.value)}
          placeholder={L('Just type… e.g. 1234 Main St, Sunnyvale — 4 bd, remodeled kitchen', '直接输入… 例如：1234 Main St, Sunnyvale，4 房，厨房翻新过')}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
        />
        <button className="btn" aria-label="Send" onClick={() => send()}><T en="Send" zh="发送" /></button>
      </div>
      {/* a field people never see: a bot fills it (the backend drops those leads) */}
      <input ref={honey} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
      <div className="chips">
        {chips.map(c => <button key={c} className="chip" onClick={() => send(c)}>{c}</button>)}
      </div>
    </div>
  );
}

// "Send to Cindy": the lead goes to G-Force. If that fails, the old email link is the way out.
function SendLead({ lead, log, email, honey }: { lead: Lead; log: { who: Who; text: string }[]; email: string; honey: RefObject<HTMLInputElement | null> }) {
  const { L } = useLang();
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const [round, setRound] = useState(0);
  const token = useRef('');
  const [hasToken, setHasToken] = useState(false);
  // what was said when the button appeared: later messages get their own button
  const snapshot = useRef({ lead: { ...lead }, log });

  async function go() {
    setState('sending');
    const { lead: l, log: lg } = snapshot.current;
    try {
      await sendLead({
        contact: l.contact || '', address: l.address, condition: l.condition, timeline: l.timeline, topic: l.topic,
        log: lg, page: location.pathname, consent: true, website: honey.current?.value || undefined,
        turnstile_token: token.current || undefined,
      });
      setState('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setState('error');
      token.current = '';
      setHasToken(false);
      setRound(r => r + 1);
    }
  }

  if (state === 'sent') {
    return <><br /><span className="note">{L('Sent ✓ I’ll reply personally, usually the same day.', '已发送 ✓ 我会亲自回复，通常当天。')}</span></>;
  }
  const l = snapshot.current.lead;
  const subj = l.address ? `Home value request — ${l.address}` : 'Message for Cindy';
  const body = [l.address && `Address: ${l.address}`, l.condition && `Condition: ${l.condition}`, l.timeline && `Timeline: ${l.timeline}`,
    l.topic && `Message: ${l.topic}`, l.contact && `Contact: ${l.contact}`, '', '— Conversation —',
    ...snapshot.current.log.map(m => `${m.who === 'c' ? 'Cindy: ' : 'Visitor: '}${m.text}`)].filter(x => typeof x === 'string').join('\n');
  return (
    <>
      <br />
      <button className="btn gold sm" style={{ marginTop: 10 }} disabled={state === 'sending' || (Boolean(TURNSTILE_KEY) && !hasToken)} onClick={go}>
        {state === 'sending' ? L('Sending…', '发送中…') : L('Send to Cindy ✉', '发送给 Cindy ✉')}
      </button>
      <Turnstile round={round} onToken={t => { token.current = t; setHasToken(Boolean(t)); }} />
      <span className="note" style={{ display: 'block', marginTop: 8, whiteSpace: 'normal' }}>
        {L('By sending, you agree that Cindy Yang and Gaea Realty may contact you by call, email or text about real estate. Reply STOP at any time to opt out. Message and data rates may apply.',
          '发送即表示你同意 Cindy Yang 与 Gaea 家易地产通过电话、邮件或短信就房地产事宜与你联系。随时回复 STOP 即可退订。可能产生短信和流量费用。')}
      </span>
      {state === 'error' && (
        <span className="note" style={{ display: 'block', marginTop: 8, whiteSpace: 'normal', color: '#a33' }}>
          {error} {L('You can also ', '你也可以')}<a href={`mailto:${email}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`} style={{ color: 'var(--gaea)' }}>{L('email Cindy', '直接发邮件给 Cindy')}</a>.
        </span>
      )}
    </>
  );
}

import React from 'react';

/**
 * Bilora köməkçisinin ortaq vizual dili: şüşə kürə (iris), salamlaşma, səs dalğası.
 * AI test yaradıcısı və Bilgin paneli eyni görünüşü paylaşır.
 */

/** Kürənin əhvalı: rəng ailəsini dəyişir (mavi sakit, yaşıl sevinc, narıncı maraq, bənövşəyi düşüncə, firuzəyi kamera, qırmızı xəbərdarlıq) */
export type OrbMood = 'calm' | 'happy' | 'curious' | 'think' | 'watch' | 'alert';

export const AssistantOrb: React.FC<{ size?: number; className?: string; listening?: boolean; mood?: OrbMood }> = ({ size = 140, className = '', listening, mood = 'calm' }) => (
  <span aria-hidden="true" data-mood={mood} className={`aorb ${listening ? 'aorb-listen' : ''} ${className}`} style={{ width: size, height: size }}>
    <span className="aorb-iris" />
    <span className="aorb-iris aorb-iris-2" />
    <span className="aorb-core" />
  </span>
);

/** «Salam, Ad! / Necə kömək edə bilərəm?» — açıq çəkili mətn, vurğulanan sözlər qalın */
export const AssistantGreeting: React.FC<{ name?: string; label?: string; question?: React.ReactNode }> = ({ name, label = 'AI köməkçi', question }) => {
  const first = (name || '').trim().split(/\s+/)[0];
  return (
    <div className="flex flex-col items-center text-center gap-2">
      <span className="text-[12.5px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
      <h2 className="m-0 text-[clamp(22px,2.6vw,30px)] leading-[1.18] tracking-[-0.02em] font-light text-slate-500 dark:text-slate-400">
        Salam{first ? ', ' : ''}
        {first && <b className="font-bold text-slate-900 dark:text-white">{first}!</b>}
        {!first && '!'}
        <br />
        {question ?? (
          <>
            Necə <b className="font-bold text-slate-900 dark:text-white">kömək edə</b> bilərəm?
          </>
        )}
      </h2>
    </div>
  );
};

export const VoiceWave: React.FC<{ active?: boolean }> = ({ active = true }) => (
  <span aria-hidden="true" className={`avwave ${active ? 'is-on' : ''}`}>
    {Array.from({ length: 13 }).map((_, i) => (
      <i key={i} style={{ animationDelay: `${(i % 7) * 90}ms`, height: `${[30, 55, 40, 80, 50, 95, 65, 95, 50, 80, 40, 55, 30][i]}%` }} />
    ))}
  </span>
);

/** Yumşaq qradiyent fon (Bilora mavisi + yüngül lila), açıq və qaranlıq rejim */
export const ASSISTANT_BG =
  'radial-gradient(90% 55% at 0% 0%, rgba(235,169,192,.36) 0%, transparent 60%), radial-gradient(90% 60% at 100% 0%, rgba(159,211,242,.45) 0%, transparent 62%), linear-gradient(180deg, #F3F2F9 0%, #F4F5FA 45%, #F7F8FB 100%)';
export const ASSISTANT_BG_DARK =
  'radial-gradient(90% 55% at 0% 0%, rgba(235,169,192,.14) 0%, transparent 60%), radial-gradient(90% 60% at 100% 0%, rgba(159,211,242,.16) 0%, transparent 62%), linear-gradient(180deg, #141A30 0%, #0E1020 100%)';

export const ASSISTANT_CSS = `
@property --o1{syntax:'<color>';inherits:true;initial-value:#3E7BFA}
@property --o2{syntax:'<color>';inherits:true;initial-value:#9FD3F2}
@property --o3{syntax:'<color>';inherits:true;initial-value:#EBA9C0}
@property --ot{syntax:'<color>';inherits:true;initial-value:rgba(190,220,250,.45)}
@property --og{syntax:'<color>';inherits:true;initial-value:rgba(62,123,250,.5)}
.aorb{--o1:#3E7BFA;--o2:#9FD3F2;--o3:#EBA9C0;--ot:rgba(190,220,250,.45);--og:rgba(62,123,250,.5);
  position:relative;display:inline-block;border-radius:50%;flex-shrink:0;
  background:radial-gradient(circle at 50% 58%,rgba(255,255,255,.95) 0%,rgba(255,255,255,.7) 40%,var(--ot) 68%,rgba(255,255,255,.35) 100%);
  box-shadow:inset 0 -14px 30px color-mix(in srgb,var(--o1) 22%,transparent),inset 0 12px 22px rgba(255,255,255,.95),0 0 0 1px rgba(255,255,255,.6),0 34px 60px -24px var(--og);
  transition:--o1 .9s ease,--o2 .9s ease,--o3 .9s ease,--ot .9s ease,--og .9s ease;
  animation:aorbBreath 4.2s ease-in-out infinite}
.aorb[data-mood="happy"]{--o1:#3E7BFA;--o2:#9FD3F2;--o3:#B6E3D4;--ot:rgba(159,211,242,.5);--og:rgba(62,123,250,.5)}
.aorb[data-mood="curious"]{--o1:#E58BAA;--o2:#F6C9D8;--o3:#9FD3F2;--ot:rgba(246,201,216,.5);--og:rgba(229,139,170,.5)}
.aorb[data-mood="think"]{--o1:#2F6BEA;--o2:#EBA9C0;--o3:#9FD3F2;--ot:rgba(235,169,192,.45);--og:rgba(47,107,234,.5)}
.aorb[data-mood="watch"]{--o1:#2F8FD8;--o2:#9FD3F2;--o3:#C9E6FA;--ot:rgba(159,211,242,.5);--og:rgba(47,143,216,.5)}
.aorb[data-mood="alert"]{--o1:#DC2626;--o2:#FCA5A5;--o3:#FB923C;--ot:rgba(252,165,165,.55);--og:rgba(220,38,38,.55)}
.aorb::after{content:"";position:absolute;inset:8% 22% 55% 14%;border-radius:50%;background:radial-gradient(ellipse at 40% 40%,rgba(255,255,255,.95),transparent 70%);filter:blur(2px)}
.aorb-iris{position:absolute;inset:16%;border-radius:50%;
  background:repeating-conic-gradient(from 0deg,var(--o1) 0deg 1.6deg,var(--o2) 1.6deg 3.4deg,var(--o3) 3.4deg 4.6deg,rgba(255,255,255,0) 4.6deg 6.4deg);
  -webkit-mask:radial-gradient(circle,transparent 0 13%,#000 22%,#000 46%,transparent 68%);mask:radial-gradient(circle,transparent 0 13%,#000 22%,#000 46%,transparent 68%);
  filter:blur(.5px);opacity:.85;animation:aorbSpin 38s linear infinite}
.aorb-iris-2{inset:22%;opacity:.55;filter:blur(1.4px);animation-duration:24s;animation-direction:reverse}
.aorb-core{position:absolute;inset:41%;border-radius:50%;background:radial-gradient(circle,#fff 0%,rgba(255,255,255,.7) 45%,transparent 75%);filter:blur(1px)}
.aorb-listen{animation:aorbListen 1.4s ease-in-out infinite}
.aorb-listen .aorb-iris{animation-duration:9s}
@keyframes aorbSpin{to{transform:rotate(360deg)}}
@keyframes aorbBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}
@keyframes aorbListen{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
.avwave{display:inline-flex;align-items:center;gap:4px;height:30px}
.avwave i{display:block;width:3px;border-radius:3px;background:linear-gradient(180deg,#9FD3F2,#3E7BFA);transform-origin:center;transform:scaleY(.35)}
.avwave.is-on i{animation:avWave 1s ease-in-out infinite}
@keyframes avWave{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}
.aripple{position:absolute;inset:0;border-radius:50%;border:1px solid rgba(62,123,250,.25);animation:aRipple 2.4s ease-out infinite}
.aripple.r2{animation-delay:.8s}.aripple.r3{animation-delay:1.6s}
@keyframes aRipple{from{transform:scale(1);opacity:.9}to{transform:scale(2.6);opacity:0}}
.asheet{animation:aSheet 260ms cubic-bezier(.23,1,.32,1)}
@keyframes aSheet{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
.achips{-webkit-mask:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);mask:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);scrollbar-width:none}
.achips::-webkit-scrollbar{display:none}
.aglass{background:rgba(255,255,255,.78);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.dark .aglass{background:rgba(20,26,48,.82)}
.dark .aorb{background:radial-gradient(circle at 50% 58%,color-mix(in srgb,var(--o2) 40%,transparent) 0%,rgba(30,52,96,.6) 55%,rgba(13,21,38,.4) 100%);box-shadow:inset 0 -14px 30px color-mix(in srgb,var(--o2) 30%,transparent),inset 0 10px 20px rgba(255,255,255,.12),0 0 0 1px rgba(148,184,238,.2),0 34px 60px -24px var(--og)}
html body textarea.a-plain.a-plain.a-plain,html body input.a-plain.a-plain.a-plain,html body .a-plain{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;min-height:0!important}
.a-dark-btn{background:#0D1526!important;color:#fff!important}
.dark .a-dark-btn{background:#fff!important;color:#0D1526!important}
.a-send{background:linear-gradient(135deg,#6FA8FF 0%,#3E7BFA 100%)!important;color:#fff!important}
@media (prefers-reduced-motion:reduce){.aorb,.aorb-iris,.avwave.is-on i,.aripple,.asheet{animation:none}}
`;

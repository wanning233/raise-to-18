import type { StageId } from '../types/game';

export type ChildMood = 'happy' | 'normal' | 'sad';

export type AvatarStage = StageId | 'graduate';

interface CuteChildAvatarProps {
  stage: AvatarStage;
  mood?: ChildMood;
  size?: number;
  className?: string;
}

const STAGE_BG: Record<AvatarStage, { from: string; to: string; ring: string }> = {
  pregnancy: { from: '#FFE4EC', to: '#FFF3D6', ring: '#FBCFE8' },
  infant: { from: '#FEF3C7', to: '#E0F2FE', ring: '#FDE68A' },
  kindergarten: { from: '#E0F2FE', to: '#DCFCE7', ring: '#BAE6FD' },
  primary: { from: '#E0E7FF', to: '#FCE7F3', ring: '#C7D2FE' },
  middle: { from: '#EDE9FE', to: '#E0F2FE', ring: '#DDD6FE' },
  high_college: { from: '#CCFBF1', to: '#E0E7FF', ring: '#99F6E4' },
  graduate: { from: '#FEF3C7', to: '#E0E7FF', ring: '#FCD34D' },
};

function FaceExpression({
  mood,
  eyeY,
  mouthY,
  cheekY,
  eyeSpread = 13,
}: {
  mood: ChildMood;
  eyeY: number;
  mouthY: number;
  cheekY: number;
  eyeSpread?: number;
}) {
  return (
    <g>
      {/* Rosy cheeks */}
      <ellipse cx={60 - eyeSpread - 5} cy={cheekY} rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.65" />
      <ellipse cx={60 + eyeSpread + 5} cy={cheekY} rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.65" />

      {/* Eyes */}
      {mood === 'happy' ? (
        <g stroke="#292524" strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d={`M ${60 - eyeSpread - 5} ${eyeY + 1} Q ${60 - eyeSpread} ${eyeY - 5} ${60 - eyeSpread + 5} ${eyeY + 1}`} />
          <path d={`M ${60 + eyeSpread - 5} ${eyeY + 1} Q ${60 + eyeSpread} ${eyeY - 5} ${60 + eyeSpread + 5} ${eyeY + 1}`} />
        </g>
      ) : mood === 'sad' ? (
        <g>
          <g className="animate-child-blink">
            <circle cx={60 - eyeSpread} cy={eyeY} r="3.6" fill="#292524" />
            <circle cx={60 - eyeSpread + 1.2} cy={eyeY - 1.2} r="1.2" fill="#FFFFFF" />
            <circle cx={60 + eyeSpread} cy={eyeY} r="3.6" fill="#292524" />
            <circle cx={60 + eyeSpread + 1.2} cy={eyeY - 1.2} r="1.2" fill="#FFFFFF" />
          </g>
          <path
            d={`M ${60 - eyeSpread - 5} ${eyeY - 6} L ${60 - eyeSpread + 4} ${eyeY - 8.5}`}
            stroke="#57534E"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d={`M ${60 + eyeSpread - 4} ${eyeY - 8.5} L ${60 + eyeSpread + 5} ${eyeY - 6}`}
            stroke="#57534E"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g className="animate-child-blink">
          <circle cx={60 - eyeSpread} cy={eyeY} r="4" fill="#292524" />
          <circle cx={60 - eyeSpread + 1.4} cy={eyeY - 1.4} r="1.5" fill="#FFFFFF" />
          <circle cx={60 + eyeSpread} cy={eyeY} r="4" fill="#292524" />
          <circle cx={60 + eyeSpread + 1.4} cy={eyeY - 1.4} r="1.5" fill="#FFFFFF" />
        </g>
      )}

      {/* Mouth */}
      {mood === 'happy' ? (
        <path
          d={`M ${60 - 7} ${mouthY - 1} Q 60 ${mouthY + 8} ${60 + 7} ${mouthY - 1} Z`}
          fill="#FB7185"
          stroke="#292524"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      ) : mood === 'sad' ? (
        <path
          d={`M ${60 - 5.5} ${mouthY + 3.5} Q 60 ${mouthY - 1.5} ${60 + 5.5} ${mouthY + 3.5}`}
          stroke="#292524"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <path
          d={`M ${60 - 5.5} ${mouthY} Q 60 ${mouthY + 5} ${60 + 5.5} ${mouthY}`}
          stroke="#292524"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </g>
  );
}

export function CuteChildAvatar({
  stage,
  mood = 'normal',
  size = 96,
  className = '',
}: CuteChildAvatarProps) {
  const palette = STAGE_BG[stage];
  const gradId = `child-bg-${stage}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
      role="img"
      aria-label={`成长形象-${stage}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.from} />
          <stop offset="100%" stopColor={palette.to} />
        </linearGradient>
      </defs>

      {/* Soft circular badge background */}
      <circle cx="60" cy="60" r="56" fill={`url(#${gradId})`} stroke={palette.ring} strokeWidth="3" />

      {/* Sparkles for happy mood */}
      {mood === 'happy' && (
        <g fill="#F59E0B" opacity="0.85">
          <path d="M22 28 L24 23 L26 28 L31 30 L26 32 L24 37 L22 32 L17 30 Z" />
          <path d="M95 24 L96.5 20.5 L98 24 L101.5 25.5 L98 27 L96.5 30.5 L95 27 L91.5 25.5 Z" />
        </g>
      )}

      {/* Sweat drop for sad/tired mood */}
      {mood === 'sad' && (
        <path
          d="M92 34 C92 34 97 41 97 44.5 A5 5 0 1 1 87 44.5 C87 41 92 34 92 34 Z"
          fill="#60A5FA"
          opacity="0.85"
        />
      )}

      <g className="animate-child-float">
        {/* ================= STAGE 1: PREGNANCY (Cozy womb bubble baby) ================= */}
        {stage === 'pregnancy' && (
          <g>
            {/* Glowing amniotic bubble */}
            <circle
              cx="60"
              cy="61"
              r="36"
              fill="#FFF5F7"
              stroke="#F9A8D4"
              strokeWidth="2.5"
              strokeDasharray="5 3"
            />
            <circle cx="42" cy="40" r="5" fill="#FFFFFF" opacity="0.8" />
            {/* Tiny swaddled baby bean */}
            <ellipse cx="60" cy="77" rx="18" ry="14" fill="#FDE68A" stroke="#F59E0B" strokeWidth="1.5" />
            <circle cx="60" cy="57" r="19" fill="#FFE0C8" />
            {/* Tiny baby curl on top */}
            <path
              d="M57 38 C56 32 64 31 63 38"
              stroke="#57534E"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
            <FaceExpression mood={mood} eyeY={57} cheekY={62} mouthY={64} eyeSpread={8} />
            {/* Floating tiny heart */}
            <path
              d="M84 34 C84 31 88 29 90 32 C92 29 96 31 96 34 C96 38 90 42 90 42 C90 42 84 38 84 34 Z"
              fill="#FB7185"
            />
          </g>
        )}

        {/* ================= STAGE 2: INFANT 0-3 (Chubby baby + bib + milk bottle) ================= */}
        {stage === 'infant' && (
          <g>
            {/* Romper body */}
            <path d="M35 104 C35 83 45 76 60 76 C75 76 85 83 85 104 Z" fill="#93C5FD" />
            {/* Cute yellow bib */}
            <path d="M46 77 C46 92 74 92 74 77 Z" fill="#FDE68A" stroke="#F59E0B" strokeWidth="1.4" />
            <circle cx="60" cy="84" r="3" fill="#FB923C" />
            {/* Ears */}
            <circle cx="34" cy="58" r="6" fill="#FFD6BA" />
            <circle cx="86" cy="58" r="6" fill="#FFD6BA" />
            {/* Chubby round head */}
            <circle cx="60" cy="56" r="26" fill="#FFE0C8" />
            {/* Cute baby tuft hair */}
            <path
              d="M52 31 C54 21 63 21 62 30 C67 24 72 28 67 33"
              fill="#44403C"
              stroke="#44403C"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <FaceExpression mood={mood} eyeY={56} cheekY={63} mouthY={65} eyeSpread={11} />
            {/* Cute mini milk bottle on right */}
            <g transform="translate(83, 74) rotate(14)">
              <rect x="0" y="6" width="11" height="17" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
              <rect x="1.5" y="12" width="8" height="9.5" rx="2" fill="#FEF9C3" />
              <rect x="1" y="3" width="9" height="4" rx="1.5" fill="#60A5FA" />
              <path d="M4 3 C4 0 7 0 7 3" fill="#FDBA74" />
            </g>
          </g>
        )}

        {/* ================= STAGE 3: KINDERGARTEN 3-6 (Yellow cap + backpack straps) ================= */}
        {stage === 'kindergarten' && (
          <g>
            {/* Shirt & backpack straps */}
            <path d="M35 106 C36 84 46 77 60 77 C74 77 84 84 85 106 Z" fill="#34D399" />
            <path d="M43 80 L45 105" stroke="#F97316" strokeWidth="5" strokeLinecap="round" />
            <path d="M77 80 L75 105" stroke="#F97316" strokeWidth="5" strokeLinecap="round" />
            {/* Ears */}
            <circle cx="35" cy="59" r="5.5" fill="#FFD6BA" />
            <circle cx="85" cy="59" r="5.5" fill="#FFD6BA" />
            {/* Head */}
            <circle cx="60" cy="57" r="24" fill="#FFE0C8" />
            {/* Hair bangs */}
            <path
              d="M36 53 C36 33 84 33 84 53 C78 44 69 44 64 49 C58 43 45 43 36 53 Z"
              fill="#3F3F46"
            />
            {/* Cute kindergarten yellow cap */}
            <path d="M35 44 C37 25 83 25 85 44 Z" fill="#FACC15" stroke="#EAB308" strokeWidth="1.5" />
            <path d="M32 44 Q60 39 88 44 Q60 49 32 44 Z" fill="#F59E0B" />
            <circle cx="60" cy="27" r="3.5" fill="#FB923C" />
            <FaceExpression mood={mood} eyeY={58} cheekY={64} mouthY={67} eyeSpread={11} />
          </g>
        )}

        {/* ================= STAGE 4: PRIMARY 6-12 (White shirt + Red Scarf!) ================= */}
        {stage === 'primary' && (
          <g>
            {/* School shirt */}
            <path d="M34 108 C36 85 46 78 60 78 C74 78 84 85 86 108 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            {/* Red scarf (红领巾) */}
            <path d="M47 78 L60 93 L73 78 Z" fill="#EF4444" />
            <path d="M56 89 L53 103 L60 97 L67 103 L64 89 Z" fill="#DC2626" />
            <circle cx="60" cy="89" r="3" fill="#B91C1C" />
            {/* Neck */}
            <rect x="55" y="72" width="10" height="8" rx="3" fill="#FFD6BA" />
            {/* Ears */}
            <circle cx="37" cy="56" r="5" fill="#FFD6BA" />
            <circle cx="83" cy="56" r="5" fill="#FFD6BA" />
            {/* Head */}
            <circle cx="60" cy="54" r="23" fill="#FFE0C8" />
            {/* Lively hair */}
            <path
              d="M36 53 C34 30 50 24 62 25 C76 26 86 35 84 53 C79 42 70 39 62 43 C54 37 43 41 36 53 Z"
              fill="#27272A"
            />
            <FaceExpression mood={mood} eyeY={55} cheekY={61} mouthY={64} eyeSpread={10.5} />
          </g>
        )}

        {/* ================= STAGE 5: MIDDLE SCHOOL 12-15 (Sporty hoodie + headphones) ================= */}
        {stage === 'middle' && (
          <g>
            {/* Sporty hoodie */}
            <path d="M33 109 C35 84 46 77 60 77 C74 77 85 84 87 109 Z" fill="#6366F1" />
            <path d="M47 79 Q60 88 73 79" stroke="#E0E7FF" strokeWidth="3" fill="none" strokeLinecap="round" />
            <line x1="54" y1="84" x2="54" y2="96" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="66" y1="84" x2="66" y2="96" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            {/* Neck */}
            <rect x="55" y="70" width="10" height="9" rx="3" fill="#FFD6BA" />
            {/* Headphones over ears */}
            <path d="M36 53 C36 24 84 24 84 53" stroke="#312E81" strokeWidth="4" fill="none" />
            <rect x="31" y="47" width="8" height="16" rx="4" fill="#4F46E5" />
            <rect x="81" y="47" width="8" height="16" rx="4" fill="#4F46E5" />
            {/* Slightly taller oval teen face */}
            <ellipse cx="60" cy="53" rx="21" ry="22.5" fill="#FFE0C8" />
            {/* Stylish teen bangs */}
            <path
              d="M38 50 C37 29 53 25 63 26 C77 27 83 37 82 50 C76 39 67 37 59 42 C52 36 44 39 38 50 Z"
              fill="#18181B"
            />
            <FaceExpression mood={mood} eyeY={54} cheekY={60} mouthY={63.5} eyeSpread={10} />
          </g>
        )}

        {/* ================= STAGE 6: HIGH SCHOOL 15-18 (Preppy knit vest + tie) ================= */}
        {stage === 'high_college' && (
          <g>
            {/* Preppy sweater vest & collar */}
            <path d="M33 110 C35 84 46 77 60 77 C74 77 85 84 87 110 Z" fill="#0F766E" />
            <path d="M51 77 L60 91 L69 77 Z" fill="#FFFFFF" />
            <path d="M58 82 L62 82 L63 97 L60 101 L57 97 Z" fill="#F59E0B" />
            {/* Neck */}
            <rect x="55" y="70" width="10" height="9" rx="3" fill="#FFD6BA" />
            {/* Ears */}
            <circle cx="39" cy="54" r="4.5" fill="#FFD6BA" />
            <circle cx="81" cy="54" r="4.5" fill="#FFD6BA" />
            {/* Youthful face */}
            <ellipse cx="60" cy="52" rx="20.5" ry="22" fill="#FFE0C8" />
            {/* Neat hair */}
            <path
              d="M38 51 C36 28 52 24 62 25 C76 26 84 36 82 51 C77 39 69 36 60 39 C51 35 43 39 38 51 Z"
              fill="#1E293B"
            />
            <FaceExpression mood={mood} eyeY={53} cheekY={59} mouthY={63} eyeSpread={9.5} />
            {/* Stylish thin glasses */}
            <g stroke="#334155" strokeWidth="1.5" fill="none" opacity="0.85">
              <circle cx="50.5" cy="53" r="6.5" />
              <circle cx="69.5" cy="53" r="6.5" />
              <line x1="57" y1="53" x2="63" y2="53" />
            </g>
          </g>
        )}

        {/* ================= STAGE 7: 18YO GRADUATE (Graduation Gown + Cap!) ================= */}
        {stage === 'graduate' && (
          <g>
            {/* Graduation gown */}
            <path d="M31 111 C34 84 46 77 60 77 C74 77 86 84 89 111 Z" fill="#1E1B4B" />
            <path d="M50 77 L60 95 L70 77 Z" fill="#FFFFFF" />
            <path d="M47 78 L58 98 L54 103 L42 83 Z" fill="#F59E0B" />
            <path d="M73 78 L62 98 L66 103 L78 83 Z" fill="#F59E0B" />
            {/* Neck */}
            <rect x="55" y="70" width="10" height="9" rx="3" fill="#FFD6BA" />
            {/* Ears */}
            <circle cx="39" cy="55" r="4.5" fill="#FFD6BA" />
            <circle cx="81" cy="55" r="4.5" fill="#FFD6BA" />
            {/* Face */}
            <ellipse cx="60" cy="54" rx="20.5" ry="21.5" fill="#FFE0C8" />
            {/* Hair */}
            <path
              d="M39 51 C38 35 82 35 81 51 C76 42 66 39 59 42 C51 39 44 42 39 51 Z"
              fill="#1E293B"
            />
            {/* Mortarboard Graduation Cap */}
            <polygon points="60,18 92,30 60,41 28,30" fill="#1E1B4B" stroke="#312E81" strokeWidth="1.5" />
            <path d="M42 34 L42 42 Q60 47 78 42 L78 34" fill="#312E81" />
            {/* Golden tassel */}
            <line x1="84" y1="31" x2="88" y2="48" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="88" cy="49" r="3" fill="#FBBF24" />
            <FaceExpression mood="happy" eyeY={55} cheekY={61} mouthY={64.5} eyeSpread={9.5} />
          </g>
        )}
      </g>
    </svg>
  );
}

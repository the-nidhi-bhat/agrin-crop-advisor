// Botanical silhouettes shared by the crop index and the photo form.
const specimens: Record<string, React.ReactNode> = {
  tomato: <>
    <path fill="#e46743" d="M32 19C8 8 1 42 19 52Q32 59 45 52C63 42 56 8 32 19Z"/>
    <path fill="#456335" d="M31 20L19 15 25 22 17 27 30 25 35 31 35 24 47 22 36 19 39 10 34 9Z"/>
    <path d="M16 31Q12 38 18 43" stroke="#ffb18a" strokeWidth="3"/>
  </>,
  chili: <>
    <path fill="#c8462d" d="M38 17C57 19 57 38 39 46Q25 55 7 52C32 43 24 25 38 17Z"/>
    <path fill="#426736" d="M33 20L41 13 46 14Q47 4 57 6L57 9Q48 9 50 17L51 28 44 21 39 24Z"/>
    <path d="M36 29Q34 38 27 43" stroke="#ff9a69" strokeWidth="3"/>
  </>,
  cotton: <>
    <path d="M31 56L33 34" stroke="#526539" strokeWidth="4"/>
    <path fill="#778548" d="M32 48Q14 47 9 30L31 35 56 27Q53 44 32 48"/>
    <path fill="#fffdf1" stroke="#a69778" d="M19 36C4 34 8 13 21 17C24 4 43 6 43 19C60 14 58 39 45 37C38 48 22 46 19 36Z"/>
    <path d="M22 19Q28 21 26 30M43 21Q38 22 38 28" stroke="#c0ae8f"/>
  </>,
  onion: <>
    <path d="M31 24L27 7M33 24L38 9" stroke="#6c8742" strokeWidth="4"/>
    <path fill="#ab587a" d="M32 14C30 24 10 22 11 40C12 60 51 60 53 40C54 23 35 25 32 14Z"/>
    <path stroke="#efbad1" d="M29 25Q10 43 29 52M34 25Q50 43 35 52M32 25V51"/>
  </>,
  maize: <>
    <ellipse fill="#efb528" cx="34" cy="29" rx="13" ry="24" transform="rotate(18 34 29)"/>
    <path stroke="#b07514" d="M38 9L26 44M44 13L34 44M28 14L46 20M24 21L46 28M22 28L42 35"/>
    <path fill="#55813b" d="M19 58Q10 39 16 19Q28 31 26 45Q36 35 56 30Q44 57 19 58Z"/>
  </>,
  soybean: <>
    <path fill="#93ac45" d="M9 50C8 24 30 20 50 10C61 29 43 53 9 50Z"/>
    {[20,32,43].map((x,i)=><circle key={x} cx={x} cy={41-i*9} r="6" fill="#c8db72" stroke="#728b33"/>)}
  </>,
  groundnut: <>
    <path fill="#d49c55" stroke="#976532" d="M10 38Q13 29 24 27Q29 26 31 18C39 1 64 15 52 31Q49 36 40 37Q35 38 32 47C24 64 2 55 10 38Z"/>
    <path stroke="#ffe1af" d="M14 36L26 50M20 32L30 42M37 15L49 29M32 21L43 33M13 47L25 34M37 30L48 18"/>
  </>,
  sugarcane: <>
    {[0,12].map(x=><g key={x} transform={'translate('+x+' 0) rotate(13 26 30)'}>
      <rect x="18" y="13" width="10" height="45" rx="3" fill="#a39553"/>
      <path stroke="#ece29e" strokeWidth="3" d="M18 24H28M18 40H28"/>
    </g>)}
    <path fill="#4e793b" d="M34 16Q22 1 10 6L31 19 29 4 37 17Q45 5 59 8L39 21"/>
  </>,
};

export function Specimen({ id }: { id: string }) {
  return (
    <svg className="specimen" viewBox="0 0 64 64" width="56" height="56" fill="none" strokeLinecap="round" aria-hidden="true">
      {specimens[id] ?? (
        <g transform={id === 'paddy' ? 'rotate(-23 32 32)' : 'rotate(20 32 32)'}>
          <path stroke="#748242" strokeWidth="3" d="M32 58V12"/>
          {[16,25,34,43].map(y => (
            <path key={y} transform={'translate(32 '+y+')'} fill={id === 'paddy' ? '#91a145' : '#dba232'}
              d="M0 4Q-11 4 -11 -8Q-2 -7 0 4M0 4Q11 4 11 -8Q2 -7 0 4"/>
          ))}
          <path fill="#dba232" d="M32 16Q25 10 32 2Q39 10 32 16"/>
        </g>
      )}
    </svg>
  );
}

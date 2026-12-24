type LogoProps = {
  tone?: 'default' | 'light';
};

const Logo = ({ tone = 'default' }: LogoProps) => {
  const wordmarkClass = tone === 'light' ? 'text-white' : 'text-fw-dark-blue dark:text-white';
  const regionClass = tone === 'light' ? 'text-emerald-300' : 'text-fw-green';

  return (
    <div className="flex items-center gap-3" aria-label="FreeWings">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white shadow-lg shadow-slate-200/20 p-1.5 transition-transform hover:scale-105">
        <img 
          src="/logo-transparent.png" 
          alt="FreeWings Logo" 
          className="h-full w-full object-contain" 
        />
      </div>
      <div className="leading-none">
        <p className={`text-lg font-black tracking-tight ${wordmarkClass}`}>FreeWings</p>
        <p className={`mt-0.5 text-[9px] font-black uppercase tracking-[0.32em] ${regionClass}`}>Morocco</p>
      </div>
    </div>
  );
};

export default Logo;

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

const options = [
  { value: 'light', label: 'Switch to light mode', icon: Sun },
  { value: 'system', label: 'Use system theme', icon: Monitor },
  { value: 'dark', label: 'Switch to dark mode', icon: Moon },
];

export const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="hidden sm:flex items-center gap-1 rounded-2xl bg-slate-100/80 p-1 dark:bg-slate-800/80">
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          onClick={() => setTheme(value)}
          className={`h-9 w-9 rounded-xl flex items-center justify-center transition-all ${
            theme === value
              ? 'bg-white text-fw-green shadow-sm dark:bg-slate-700'
              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
};

export default ThemeToggle;

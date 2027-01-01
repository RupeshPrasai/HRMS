import 'flag-icons/css/flag-icons.min.css';
import { countryName } from '@/lib/standardHolidays';

/** A country's flag. Images, because Windows does not draw flag emoji. */
export default function Flag({ code, className = '' }: { code: string; className?: string }) {
  return <span role="img" aria-label={`${countryName(code)} flag`} className={`fi fi-${code.toLowerCase()} shrink-0 rounded-[2px] shadow-sm ${className}`} />;
}

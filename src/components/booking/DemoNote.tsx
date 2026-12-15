import { CLINIC } from '@/data';
import { Icon } from '@/components/ui/Icon';

/** Nobody should take a demo booking for a real one: shown on the booking form and the confirmation. */
export function DemoNote({ className = '' }: { className?: string }) {
  return (
    <p role="note" className={`flex items-start gap-2 rounded-lg border border-dashed border-warn/60 bg-gold-soft px-4 py-3 text-[0.88rem] font-medium text-warn ${className}`}>
      <Icon name="info" size={18} className="mt-0.5 flex-none" />
      <span>
        Demo website: bookings made here are samples and do not reach the centre. For a real appointment, call {CLINIC.phoneDisplay}.
      </span>
    </p>
  );
}

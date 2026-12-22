import { Checkbox } from '@/components/ui/checkbox';
import { SMS_CONSENT_LABEL } from './smsConsent';

interface SmsConsentFieldProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** Optional, never pre-checked, and separate from submitting the form. */
export const SmsConsentField = ({ id, checked, onChange, disabled }: SmsConsentFieldProps) => (
  <div className="flex items-start gap-3 rounded-md border p-3 text-left">
    <Checkbox
      id={id}
      checked={checked}
      onCheckedChange={(value) => onChange(value === true)}
      disabled={disabled}
      aria-describedby={`${id}-details`}
      className="mt-0.5"
    />
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm leading-snug cursor-pointer">
        {SMS_CONSENT_LABEL} (optional)
      </label>
      <p id={`${id}-details`} className="text-xs text-muted-foreground">
        Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP
        for help. Consent is not a condition of purchase. See our{' '}
        <a href="/terms-of-service/" target="_blank" rel="noopener" className="underline">
          Terms of Service
        </a>{' '}
        and{' '}
        <a href="/privacy-policy/" target="_blank" rel="noopener" className="underline">
          Privacy Policy
        </a>
        .
      </p>
    </div>
  </div>
);

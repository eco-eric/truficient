import { Checkbox } from '@/components/ui/checkbox';
import { InlineText } from '@/components/InlineText';
import { SMS_CONSENT_DETAILS, SMS_CONSENT_LABEL } from './smsConsent';

interface SmsConsentFieldProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** Optional, never pre-checked, and separate from submitting the form. Only its words can change (page-texts/contact.md). */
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
        <InlineText>{SMS_CONSENT_DETAILS}</InlineText>
      </p>
    </div>
  </div>
);

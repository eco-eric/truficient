import { useEffect, useRef, useState } from 'react';
import { CheckCircle, Loader2 } from 'lucide-react';
import text from 'virtual:page-text/contact';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { pageParts } from '@/lib/pageText';
import type { ScreenedForm } from './useFormScreening';

const part = pageParts(text);

interface VendorFormProps {
  /** What the visitor already typed, so they don't type it twice. */
  form: ScreenedForm;
  onSend: (form: ScreenedForm & { company: string }) => Promise<unknown>;
  /** Sends the original form as a lead. */
  onCustomer: () => void;
  sendingAsCustomer: boolean;
}

/** Shown in place of a form when the message looks like a sales pitch. Its words are in page-texts/contact.md. */
export const VendorForm = ({ form, onSend, onCustomer, sendingAsCustomer }: VendorFormProps) => {
  const [data, setData] = useState({ ...form, company: '' });
  const [state, setState] = useState<'open' | 'sending' | 'sent' | 'failed'>('open');
  const heading = useRef<HTMLHeadingElement>(null);
  const busy = state === 'sending' || sendingAsCustomer;

  // It replaces the form, so bring it into view and tell screen readers.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'center' });
  }, []);

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
    try {
      await onSend(data);
      setState('sent');
    } catch (err) {
      console.error('Vendor form error:', err);
      setState('failed');
    }
  };

  if (state === 'sent') {
    return (
      <div className="text-center py-8" role="status">
        <CheckCircle className="h-16 w-16 text-emerald-500 mx-auto mb-4" />
        <p className="text-muted-foreground">{part('Vendor thank you')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-left">
      <div className="space-y-2">
        <h3 ref={heading} tabIndex={-1} className="text-xl font-bold text-card-foreground outline-none">
          {part('Vendor heading')}
        </h3>
        <p className="text-muted-foreground">{part('Vendor introduction')}</p>
      </div>

      <div className="rounded-md border p-4 space-y-3">
        <p className="text-sm">{part('Vendor customer question')}</p>
        <Button type="button" className="w-full h-auto min-h-10 whitespace-normal" onClick={onCustomer} disabled={busy}>
          {sendingAsCustomer && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {part('Vendor customer button')}
        </Button>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="vendor-company">Company *</Label>
          <Input id="vendor-company" name="company" value={data.company} onChange={set} autoComplete="organization" maxLength={200} required disabled={busy} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vendor-email">Email *</Label>
          <Input id="vendor-email" name="email" type="email" value={data.email} onChange={set} autoComplete="email" maxLength={255} required disabled={busy} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vendor-message">What are you offering? *</Label>
          <Textarea id="vendor-message" name="message" rows={5} value={data.message} onChange={set} maxLength={2000} required disabled={busy} />
        </div>
        {state === 'failed' && (
          <p role="alert" className="text-sm text-destructive">That didn't go through. Please try again.</p>
        )}
        <Button type="submit" variant="outline" className="w-full" disabled={busy}>
          {state === 'sending' && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Send vendor form
        </Button>
      </form>
    </div>
  );
};

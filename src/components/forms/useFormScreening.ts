import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

const SITE_DOMAIN = import.meta.env.VITE_SITE_DOMAIN || 'truficient.com';
/** After this the form is sent as usual: a customer never waits on the check for long. */
const CHECK_TIMEOUT_MS = 7000;

export interface ScreenedForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  serviceType: string;
  /** What the visitor wrote, without lines the form adds. */
  message: string;
}

const screenForm = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke('screen-form', { body: { domain: SITE_DOMAIN, ...body } });
  if (error) throw error;
  return data;
};

/** The ticket for a message that looks like a sales pitch, or null for everything else, errors and slow answers included. */
async function pitchTicket(form: ScreenedForm): Promise<string | null> {
  try {
    const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), CHECK_TIMEOUT_MS));
    const answer = await Promise.race([
      screenForm({ action: 'check', ...form, sourcePage: window.location.pathname }),
      late,
    ]);
    return answer?.pitch === true && typeof answer.ticket === 'string' ? answer.ticket : null;
  } catch (err) {
    console.error('Form check failed (sending the form as usual):', err);
    return null;
  }
}

/**
 * Asks Trade OS whether a form looks like someone selling to us before it is
 * sent as a lead. While `pitch` is set, show <VendorForm> instead of the form.
 */
export function useFormScreening() {
  const [pitch, setPitch] = useState<{ ticket: string; form: ScreenedForm } | null>(null);

  return {
    pitch,
    /** True when the form was held back and the visitor is being asked. */
    looksLikePitch: async (form: ScreenedForm): Promise<boolean> => {
      if (!form.message.trim()) return false;
      const ticket = await pitchTicket(form);
      if (ticket) setPitch({ ticket, form });
      return ticket !== null;
    },
    /** The visitor says they're a customer, and the form went out as a lead: drop the kept copy. */
    clearPitch: () => {
      if (!pitch) return;
      screenForm({ action: 'customer', ticket: pitch.ticket }).catch((err) =>
        console.error('Could not clear the vendor copy (non-critical):', err));
      setPitch(null);
    },
    sendVendorForm: (form: ScreenedForm & { company: string }) =>
      screenForm({ action: 'vendor', ticket: pitch?.ticket, ...form }),
  };
}

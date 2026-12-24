import text from 'virtual:page-text/contact';
import { pageParts } from '@/lib/pageText';

const part = pageParts(text);

/** Exact wording the customer agrees to, on every form. Carriers compare it with the texting registration. */
export const SMS_CONSENT_LABEL = part('Text message box');

/** The small print under the box, with links to the terms and the privacy policy. */
export const SMS_CONSENT_DETAILS = part('Text message small print');

/** Line saved with the submission, so the office can see whether texting is allowed. */
export const smsConsentNote = (agreed: boolean): string =>
  agreed ? `Text messages: Yes. "${SMS_CONSENT_LABEL}"` : 'Text messages: No, did not opt in';

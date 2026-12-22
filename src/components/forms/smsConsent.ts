/** Exact wording the customer agrees to. Carriers compare it with the texting registration. */
export const SMS_CONSENT_LABEL =
  'I agree to receive text messages from Truficient Energy Solutions about my request, estimates, appointments and service.';

/** Line saved with the submission, so the office can see whether texting is allowed. */
export const smsConsentNote = (agreed: boolean): string =>
  agreed ? `Text messages: Yes. "${SMS_CONSENT_LABEL}"` : 'Text messages: No, did not opt in';

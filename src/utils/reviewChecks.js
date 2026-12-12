// Automatic hints for a moderator reviewing a listing.
//
// These only HIGHLIGHT things for a human to look at; they never decide.
// The BRD (FR-062) asks moderators to check content quality and policy, and the
// most common policy problem on property portals is contact details typed into
// the text, which lets people skip the platform's enquiry flow (and its spam
// and privacy protections). So we flag phone numbers, emails and links.

import { REQUIRED_SPECS } from '../config/labels.js';

// Indian mobile numbers: optional +91/0, then 10 digits starting 6–9, allowing
// spaces or dashes between groups ("98400 12345", "+91-98400-12345").
const PHONE = /(?:\+?91[\s-]?|0)?[6-9]\d(?:[\s-]?\d){8}\b/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const URL = /\b(?:https?:\/\/|www\.)\S+/i;

export function contactDetailFlags(text = '') {
  const flags = [];
  if (PHONE.test(text)) flags.push('a phone number');
  if (EMAIL.test(text)) flags.push('an email address');
  if (URL.test(text)) flags.push('a web link');
  return flags;
}

// One list of { ok, label } lines for the checklist on the review screen.
export function reviewChecklist(property) {
  const p = property ?? {};
  const specs = p.specs ?? {};
  const required = REQUIRED_SPECS[p.category] ?? [];
  const missingSpecs = required.filter((f) => specs[f] == null);
  const images = p.images?.length ?? 0;
  const descriptionLength = (p.description ?? '').trim().length;
  const contact = [...new Set([...contactDetailFlags(p.title), ...contactDetailFlags(p.description)])];

  return [
    { ok: missingSpecs.length === 0, label: missingSpecs.length ? `Missing details: ${missingSpecs.join(', ')}` : 'All required details filled in' },
    { ok: images >= 3, label: images >= 3 ? `${images} photos` : `Only ${images} photo${images === 1 ? '' : 's'}: check they show the property` },
    { ok: descriptionLength >= 50, label: descriptionLength >= 50 ? 'Description has some detail' : 'Description is very short' },
    {
      ok: contact.length === 0,
      label: contact.length ? `Title or description contains ${contact.join(' and ')}` : 'No contact details in the text',
    },
  ];
}

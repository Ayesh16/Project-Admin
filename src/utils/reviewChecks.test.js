import { describe, expect, it } from 'vitest';
import { contactDetailFlags, reviewChecklist } from './reviewChecks.js';

describe('contactDetailFlags', () => {
  it.each([
    ['Call 9840012345 now', ['a phone number']],
    ['Call +91 98400 12345', ['a phone number']],
    ['call 098400-12345', ['a phone number']],
    ['Mail owner@example.com', ['an email address']],
    ['See www.example.com/flat', ['a web link']],
    ['https://example.com and me@x.in', ['an email address', 'a web link']],
  ])('flags %s', (text, flags) => {
    expect(contactDetailFlags(text)).toEqual(flags);
  });

  it.each([
    'Spacious 3 BHK, 1450 sq ft, 2 km from the bus stand',
    'Price ₹85,00,000, pincode 641011',
    'Built in 2019, 12345 sq ft plot',
    '',
  ])('does not flag ordinary text: %s', (text) => {
    expect(contactDetailFlags(text)).toEqual([]);
  });
});

describe('reviewChecklist', () => {
  const good = {
    category: 'apartment',
    specs: { bedrooms: 2, bathrooms: 2, builtUpArea: 1100 },
    images: [{}, {}, {}],
    description: 'A bright two bedroom flat close to schools, the market and the bus stand.',
    title: '2 BHK in Peelamedu',
  };

  it('is all green for a complete listing', () => {
    expect(reviewChecklist(good).every((c) => c.ok)).toBe(true);
  });

  it('names what is wrong', () => {
    const labels = reviewChecklist({
      ...good,
      specs: { bedrooms: 2 },
      images: [{}],
      description: 'Nice. Call 9840012345',
    })
      .filter((c) => !c.ok)
      .map((c) => c.label);
    expect(labels).toEqual([
      'Missing details: bathrooms, builtUpArea',
      'Only 1 photo: check they show the property',
      'Description is very short',
      'Title or description contains a phone number',
    ]);
  });

  it('copes with an empty listing', () => {
    expect(reviewChecklist(undefined)).toHaveLength(4);
  });
});

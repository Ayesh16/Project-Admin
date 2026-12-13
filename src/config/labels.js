// Display labels for API values, and the rules the admin screens mirror.
// Keep in step with estatehub-server/src/config (roles.js, property.js,
// services/listingWorkflow.js). The server enforces every rule; the copies
// here only decide which buttons to offer.

export const PERMISSIONS = {
  ADMIN_PORTAL: 'admin:portal',
  MODERATION_REVIEW: 'moderation:review',
  REPORT_REVIEW: 'report:review',
  USER_VIEW: 'user:view',
  USER_MANAGE: 'user:manage',
  AUDIT_VIEW: 'audit:view',
  ADMIN_MANAGE: 'admin:manage',
};

export const ROLE_LABELS = {
  buyer: 'Buyer',
  owner: 'Owner',
  agent: 'Agent',
  moderator: 'Moderator',
  support: 'Support',
  ops_admin: 'Operations admin',
  super_admin: 'Super admin',
  system: 'automatic', // audit entries made by a scheduled job, not a person
};
export const STAFF_ROLES = ['moderator', 'support', 'ops_admin', 'super_admin'];

export const USER_STATUS_LABELS = { active: 'Active', suspended: 'Suspended', closed: 'Closed' };

export const PROPERTY_STATUS_LABELS = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under review',
  changes_requested: 'Changes requested',
  approved: 'Live',
  rejected: 'Rejected',
  paused: 'Paused',
  expired: 'Expired',
  sold: 'Sold',
  removed: 'Removed',
  withdrawn: 'Withdrawn', // the lister closed their account
};

export const CATEGORY_LABELS = {
  apartment: 'Apartment',
  independent_house: 'Independent house',
  villa: 'Villa',
  plot: 'Plot / land',
  commercial: 'Commercial',
};

export const FACING_LABELS = {
  north: 'North', south: 'South', east: 'East', west: 'West',
  north_east: 'North-east', north_west: 'North-west', south_east: 'South-east', south_west: 'South-west',
};
export const FURNISHING_LABELS = { unfurnished: 'Unfurnished', semi_furnished: 'Semi-furnished', furnished: 'Furnished' };

export const AMENITY_LABELS = {
  lift: 'Lift', power_backup: 'Power backup', car_parking: 'Car parking', security: '24×7 security', cctv: 'CCTV',
  gated_community: 'Gated community', swimming_pool: 'Swimming pool', gym: 'Gym', clubhouse: 'Clubhouse',
  children_play_area: "Children's play area", garden: 'Garden', rainwater_harvesting: 'Rainwater harvesting',
  borewell: 'Borewell', corporation_water: 'Corporation water',
};

export const REQUIRED_SPECS = {
  apartment: ['bedrooms', 'bathrooms', 'builtUpArea'],
  independent_house: ['bedrooms', 'bathrooms', 'builtUpArea', 'plotArea'],
  villa: ['bedrooms', 'bathrooms', 'builtUpArea', 'plotArea'],
  plot: ['plotArea'],
  commercial: ['builtUpArea'],
};

// Moderator decisions (POST /admin/properties/:id/decision). `from` mirrors the
// workflow's state machine; `reason` mirrors REASON_REQUIRED (FR-064).
export const DECISIONS = {
  start_review: { label: 'Start review', from: ['submitted'], reason: false, tone: 'neutral', help: 'Tell other moderators you are on it.' },
  approve: { label: 'Approve', from: ['submitted', 'under_review'], reason: false, tone: 'good', help: 'Publish the listing for 90 days.' },
  request_changes: { label: 'Request changes', from: ['submitted', 'under_review'], reason: true, tone: 'warn', help: 'The lister can fix it and resubmit. Say exactly what to change.' },
  reject: { label: 'Reject', from: ['submitted', 'under_review'], reason: true, tone: 'bad', help: 'Final: the listing cannot be resubmitted.' },
  pause: { label: 'Pause', from: ['approved'], reason: true, tone: 'warn', help: 'Hide a live listing. Only staff can resume it.' },
  remove: {
    label: 'Remove',
    from: ['draft', 'submitted', 'under_review', 'changes_requested', 'approved', 'rejected', 'paused', 'expired', 'sold'],
    reason: true,
    tone: 'bad',
    help: 'Take it down for good, e.g. fraud or prohibited content.',
  },
};

// Audit actions in plain words: "Meena approved EH000012".
export const ACTION_LABELS = {
  'property.start_review': 'started reviewing',
  'property.approve': 'approved',
  'property.request_changes': 'requested changes to',
  'property.reject': 'rejected',
  'property.pause': 'paused',
  'property.remove': 'removed',
  'property.expire': 'expired',
  'property.withdraw': 'withdrew',
  'user.close': 'closed their account',
  'user.suspend': 'suspended',
  'user.reactivate': 'reactivated',
  'report.actioned': 'took action on reports about',
  'report.dismissed': 'dismissed reports about',
};

// Reports and complaints (keep the keys in step with estatehub-server/src/config/report.js).
export const REPORT_REASON_LABELS = {
  fraud: 'Fraud or scam',
  wrong_details: 'Wrong details',
  not_available: 'Sold / not available',
  duplicate: 'Duplicate',
  wrong_photos: 'Photos not of this property',
  offensive: 'Offensive content',
  spam: 'Spam',
  abusive: 'Abusive messages',
  other: 'Something else',
};
export const REPORT_STATUS_LABELS = { open: 'Open', actioned: 'Action taken', dismissed: 'Dismissed' };
export const REPORT_OUTCOMES = {
  actioned: {
    label: 'Action taken',
    tone: 'warn',
    help: 'You paused or removed the listing, or the account is being dealt with. Reporters are told action was taken (not what).',
  },
  dismissed: {
    label: 'Dismiss',
    tone: 'neutral',
    help: 'Nothing breaks the rules. Reporters are told so, and may report again with more information.',
  },
};

export const label = (labels, key) => labels[key] ?? key;

import { Link, useLocation, useParams } from 'react-router';
import { useProperty, usePropertyHistory } from '../../hooks/useAdmin.js';
import { ErrorState, Loading } from '../../components/States.jsx';
import { PropertyStatus } from '../../components/StatusPill.jsx';
import AuditLine from '../../components/AuditLine.jsx';
import DecisionPanel from './DecisionPanel.jsx';
import {
  AMENITY_LABELS,
  CATEGORY_LABELS,
  FACING_LABELS,
  FURNISHING_LABELS,
  ROLE_LABELS,
  label,
} from '../../config/labels.js';
import { formatArea, formatDate, formatDateTime, formatPrice, formatPriceShort, waitingTime } from '../../utils/format.js';
import { reviewChecklist } from '../../utils/reviewChecks.js';

// One listing, everything a moderator needs on one screen: the full content
// (including the private address line, which buyers never see), automatic
// hints, earlier decisions, and the decision panel.
export default function ReviewPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const { data: property, isPending, error, refetch } = useProperty(id);

  if (isPending) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={error.status === 404 ? undefined : refetch} />;

  const fromQueue = Boolean(state?.fromQueue) || ['submitted', 'under_review'].includes(property.status);
  const { location: loc = {}, specs = {}, moderation = {} } = property;

  const specRows = [
    ['Bedrooms', specs.bedrooms],
    ['Bathrooms', specs.bathrooms],
    ['Built-up area', formatArea(specs.builtUpArea)],
    ['Plot area', formatArea(specs.plotArea)],
    ['Floor', specs.floor != null ? `${specs.floor}${specs.totalFloors ? ` of ${specs.totalFloors}` : ''}` : null],
    ['Facing', specs.facing && label(FACING_LABELS, specs.facing)],
    ['Furnishing', specs.furnishing && label(FURNISHING_LABELS, specs.furnishing)],
    ['Age', specs.ageYears != null ? `${specs.ageYears} years` : null],
  ].filter(([, value]) => value != null && value !== '');

  return (
    <>
      <p>
        <Link to={fromQueue ? '/moderation' : '/properties'}>← {fromQueue ? 'Moderation queue' : 'All listings'}</Link>
      </p>
      <header className="page-head">
        <div>
          <h1>{property.title}</h1>
          <p className="muted">
            {property.reference} · {label(CATEGORY_LABELS, property.category)} · <PropertyStatus status={property.status} />
            {moderation.submittedAt && ['submitted', 'under_review'].includes(property.status) && (
              <> · waiting {waitingTime(moderation.submittedAt)}</>
            )}
          </p>
        </div>
        <p className="price">{formatPriceShort(property.price)}</p>
      </header>

      <div className="review">
        <div className="review__main">
          <section className="card" aria-labelledby="photos-h">
            <h2 id="photos-h">Photos ({property.images.length})</h2>
            {property.images.length ? (
              <ul className="photos">
                {property.images.map((img, i) => (
                  <li key={img.id}>
                    {/* Full size in a new tab: thumbnails hide watermarks, phone numbers and stock-photo artefacts. */}
                    <a href={img.url} target="_blank" rel="noreferrer">
                      <img src={img.thumbnailUrl} alt={`Photo ${i + 1}${i === 0 ? ' (cover)' : ''}`} loading="lazy" />
                    </a>
                    {i === 0 && <span className="photos__cover">Cover</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No photos.</p>
            )}
          </section>

          <section className="card" aria-labelledby="details-h">
            <h2 id="details-h">Details</h2>
            <dl className="details">
              <Row name="Price">{formatPrice(property.price)}</Row>
              <Row name="Address">
                {loc.addressLine && (
                  <>
                    {loc.addressLine} <span className="pill pill--private">private</span>
                    <br />
                  </>
                )}
                {[loc.locality, loc.city, loc.district, loc.state].filter(Boolean).join(', ')}
                {loc.pincode && ` – ${loc.pincode}`}
              </Row>
              {specRows.map(([name, value]) => (
                <Row key={name} name={name}>
                  {value}
                </Row>
              ))}
              <Row name="Amenities">
                {property.amenities?.length ? property.amenities.map((a) => label(AMENITY_LABELS, a)).join(', ') : '—'}
              </Row>
            </dl>
            <h3>Description</h3>
            <p className="description">{property.description || <span className="muted">No description.</span>}</p>
          </section>

          <section className="card" aria-labelledby="lister-h">
            <h2 id="lister-h">Lister and dates</h2>
            <dl className="details">
              <Row name="Listed by">
                {property.listedBy?.name ?? '—'} ({label(ROLE_LABELS, property.listerRole)})
              </Row>
              <Row name="Created">{formatDate(property.createdAt)}</Row>
              {moderation.submittedAt && <Row name="Submitted">{formatDateTime(moderation.submittedAt)}</Row>}
              {property.publishedAt && <Row name="First published">{formatDate(property.publishedAt)}</Row>}
              {property.expiresAt && <Row name="Expires">{formatDate(property.expiresAt)}</Row>}
            </dl>
          </section>
        </div>

        <aside className="review__side">
          <section className="card panel" aria-labelledby="checks-h">
            <h2 id="checks-h">Checks</h2>
            <ul className="checks">
              {reviewChecklist(property).map((c) => (
                <li key={c.label} className={c.ok ? 'is-ok' : 'is-flag'}>
                  <span aria-hidden="true">{c.ok ? '✓' : '!'}</span> {c.label}
                </li>
              ))}
            </ul>
            <p className="muted small">Hints only. You decide.</p>
          </section>

          <DecisionPanel property={property} fromQueue={fromQueue} />

          <History id={property.id} />
        </aside>
      </div>
    </>
  );
}

// One term/value pair. HTML allows a <div> around each dt/dd group, which is
// what lets CSS lay them out as rows.
function Row({ name, children }) {
  return (
    <div className="details__row">
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function History({ id }) {
  const { data: entries, isPending, error } = usePropertyHistory(id);
  return (
    <section className="card panel" aria-labelledby="history-h">
      <h2 id="history-h">History</h2>
      {isPending ? (
        <Loading />
      ) : error ? (
        <p className="muted">History could not be loaded.</p>
      ) : entries.length ? (
        <ul className="list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <AuditLine entry={entry} showTarget={false} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No staff decisions yet.</p>
      )}
    </section>
  );
}

import { useState } from 'react';
import { Link } from 'react-router';
import { useAllProperties } from '../hooks/useAdmin.js';
import { useFilters } from '../hooks/useFilters.js';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import Pagination from '../components/Pagination.jsx';
import { PropertyStatus } from '../components/StatusPill.jsx';
import { CATEGORY_LABELS, PROPERTY_STATUS_LABELS, ROLE_LABELS, label } from '../config/labels.js';
import { formatDate, formatPriceShort } from '../utils/format.js';

// Every listing in any status. The queue only shows work waiting for review;
// this page is how a moderator finds a LIVE listing that was reported, to
// pause or remove it (FR-063). Search by reference (EH000012) or title words.
export default function PropertiesPage() {
  const [filters, setFilters] = useFilters({ status: '', q: '', city: '' });
  const [draft, setDraft] = useState({ q: filters.q, city: filters.city });
  const { data, isPending, error, refetch, isPlaceholderData } = useAllProperties({
    status: filters.status,
    q: filters.q,
    city: filters.city,
    page: filters.page,
  });

  // Typing does not search on every key press; Enter / the button does.
  const search = (e) => {
    e.preventDefault();
    setFilters({ q: draft.q.trim(), city: draft.city.trim() });
  };

  return (
    <>
      <header className="page-head">
        <h1>All listings</h1>
      </header>

      <form className="toolbar" onSubmit={search} role="search">
        <label className="sr-only" htmlFor="q">
          Reference or title
        </label>
        <input id="q" placeholder="EH000012 or title words" value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} />
        <label className="sr-only" htmlFor="city">
          City
        </label>
        <input id="city" placeholder="City" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
        <label className="sr-only" htmlFor="status">
          Status
        </label>
        <select id="status" value={filters.status} onChange={(e) => setFilters({ status: e.target.value })}>
          <option value="">Any status</option>
          {Object.entries(PROPERTY_STATUS_LABELS).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
        <button className="btn btn--primary">Search</button>
      </form>

      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.properties.length ? (
        <EmptyState title="No listings found">Try a different search or status.</EmptyState>
      ) : (
        <>
          <p className="muted small">{data.meta.total} listings</p>
          <div className={`table-wrap ${isPlaceholderData ? 'is-stale' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Listing</th>
                  <th scope="col">Listed by</th>
                  <th scope="col">Price</th>
                  <th scope="col">Status</th>
                  <th scope="col">Updated</th>
                </tr>
              </thead>
              <tbody>
                {data.properties.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/properties/${p.id}`} className="strong">
                        {p.title}
                      </Link>
                      <div className="muted small">
                        {p.reference} · {label(CATEGORY_LABELS, p.category)}
                        {p.location?.city && ` · ${p.location.city}`}
                      </div>
                    </td>
                    <td>
                      {p.listedBy?.name}
                      <div className="muted small">{label(ROLE_LABELS, p.listedBy?.role)}</div>
                    </td>
                    <td>{formatPriceShort(p.price)}</td>
                    <td>
                      <PropertyStatus status={p.status} />
                    </td>
                    <td>{formatDate(p.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={filters.page} totalPages={data.meta.totalPages} onChange={(page) => setFilters({ page })} />
        </>
      )}
    </>
  );
}

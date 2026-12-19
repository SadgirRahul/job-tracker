import { STATUSES } from '../utils/applicationValidation'
import FormField from './FormField'

export default function ApplicationFilters({ filters, onChange, showStatus }) {
  const field = (name) => ({
    name,
    value: filters[name],
    onChange: (event) => onChange({ ...filters, [name]: event.target.value }),
  })

  return (
    <div className="filters" role="search">
      <FormField label="Search" type="search" placeholder="Company or role" {...field('search')} />
      {showStatus && (
        <FormField label="Show" as="select" {...field('status')}>
          <option value="">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </FormField>
      )}
      <FormField label="Sort by" as="select" {...field('sort')}>
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
      </FormField>
    </div>
  )
}

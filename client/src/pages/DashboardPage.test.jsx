import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { fakeApi } from '../test/fakeApi'
import DashboardPage from './DashboardPage'

const acme = {
  _id: '1',
  company: 'Acme',
  role: 'Frontend Intern',
  status: 'Interview',
  appliedDate: '2026-12-01T00:00:00.000Z',
  followUpDate: '2026-12-20T00:00:00.000Z',
}

// The API's reply for these counts. Statuses left out are zero.
function stats(counts, followUps = []) {
  const byStatus = { Applied: 0, OA: 0, Interview: 0, Offer: 0, Rejected: 0, ...counts }
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0)
  return { total, byStatus, followUps }
}

// Without a reply, the request fails as if the server were down.
function renderPage(reply) {
  fakeApi(reply ? { 'get /applications/stats': [200, reply] } : {})
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
}

// The <dd> that follows a <dt>.
const findValue = async (term) => (await screen.findByText(term)).nextElementSibling
const findRows = async (name) => within(await screen.findByRole('region', { name })).getAllByRole('listitem')

describe('loading the dashboard', () => {
  it('shows a loading message until the numbers arrive', async () => {
    renderPage(stats({ Applied: 1 }))

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(await screen.findByText('Total applications')).toBeInTheDocument()
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
  })

  it('can be retried after an error', async () => {
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')

    fakeApi({ 'get /applications/stats': [200, stats({ Applied: 1 })] })
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await findValue('Total applications')).toHaveTextContent(/^1$/)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('the numbers', () => {
  it('shows the total, the response rate and the count for each status', async () => {
    renderPage(stats({ Applied: 3, OA: 2, Interview: 2, Offer: 1 }))

    expect(await findValue('Total applications')).toHaveTextContent(/^8$/)
    expect(await findValue('Response rate')).toHaveTextContent(/^63%$/) // 5 of 8 is 62.5%
    const rows = await findRows('By status')
    expect(rows.map((row) => row.textContent)).toEqual(['Applied3', 'OA2', 'Interview2', 'Offer1', 'Rejected0'])
  })

  it.each([
    ['0%', 'every application is still at Applied', { Applied: 2 }],
    ['100%', 'none are still at Applied', { OA: 1, Rejected: 1 }],
  ])('shows a response rate of %s when %s', async (rate, _, counts) => {
    renderPage(stats(counts))

    expect((await findValue('Response rate')).textContent).toBe(rate)
  })

  it('draws each bar relative to the largest count', async () => {
    renderPage(stats({ Applied: 2, OA: 4, Interview: 1 }))

    const bars = (await findRows('By status')).map((row) => row.querySelector('.bar'))
    expect(bars.map((bar) => bar.style.width)).toEqual(['50%', '100%', '25%', '0%', '0%'])
  })

  it('shows a friendly message when there are no applications', async () => {
    renderPage(stats({}))

    expect(await screen.findByText(/^No applications yet/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add your first one on the board' })).toHaveAttribute('href', '/')
    expect(screen.queryByText('Response rate')).not.toBeInTheDocument()
    expect(document.body).not.toHaveTextContent('NaN')
  })
})

describe('follow-ups', () => {
  afterEach(() => vi.useRealTimers())

  // Just after and just before midnight, "today" in UTC is a different day for most users.
  it.each([
    ['just after midnight', [0, 5]],
    ['just before midnight', [23, 55]],
  ])('marks each one as overdue, due today or upcoming, %s', async (_, time) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 19, ...time)) // 19 December in the user's own time zone
    renderPage(
      stats({ Interview: 3 }, [
        { ...acme, _id: '1', company: 'Yesterday Ltd', followUpDate: '2026-12-18T00:00:00.000Z' },
        { ...acme, _id: '2', company: 'Today Ltd', followUpDate: '2026-12-19T00:00:00.000Z' },
        { ...acme, _id: '3', company: 'Tomorrow Ltd', followUpDate: '2026-12-20T00:00:00.000Z' },
      ]),
    )

    const rows = await findRows('Follow-ups')
    expect(rows).toHaveLength(3)
    expect(rows[0]).toHaveTextContent(/Overdue.*Yesterday Ltd/)
    expect(rows[1]).toHaveTextContent(/Due today.*Today Ltd/)
    expect(rows[2]).toHaveTextContent(/Upcoming.*Tomorrow Ltd/)
  })

  it('shows the details of each one', async () => {
    renderPage(stats({ Interview: 1 }, [acme]))

    const row = within((await findRows('Follow-ups'))[0])
    expect(row.getByRole('heading', { name: 'Frontend Intern' })).toBeInTheDocument()
    expect(row.getByText('Acme')).toBeInTheDocument()
    expect(row.getByText('Interview')).toBeInTheDocument()
    expect(row.getByText('Follow up 20 Dec 2026')).toBeInTheDocument()
  })

  it('says so when there are none', async () => {
    renderPage(stats({ Applied: 1 }))

    expect(await screen.findByText('No follow-ups planned.')).toBeInTheDocument()
  })
})

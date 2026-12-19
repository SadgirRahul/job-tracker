import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { fakeApi } from '../test/fakeApi'
import { todayForInput } from '../utils/dates'
import ApplicationsPage from './ApplicationsPage'

const acme = {
  _id: '1',
  company: 'Acme',
  role: 'Frontend Intern',
  status: 'Interview',
  appliedDate: '2026-12-01T00:00:00.000Z',
  followUpDate: '2026-12-20T00:00:00.000Z',
  jobLink: 'https://acme.com/jobs/1',
  notes: 'Ask about the team',
}

const button = (name) => screen.getByRole('button', { name })
const lastParams = (adapter) => adapter.mock.lastCall[0].params

async function openForm() {
  await userEvent.click(button('Add application'))
  return within(screen.getByRole('form', { name: 'Add application' }))
}

describe('the list', () => {
  it('shows the details of each application', async () => {
    fakeApi({ 'get /applications': [200, [acme]] })
    render(<ApplicationsPage />)

    const card = within(await screen.findByRole('listitem'))
    expect(card.getByRole('heading', { name: 'Frontend Intern' })).toBeInTheDocument()
    expect(card.getByText('Acme')).toBeInTheDocument()
    expect(card.getByText('Interview')).toBeInTheDocument()
    expect(card.getByText('Applied 1 Dec 2026')).toBeInTheDocument()
    expect(card.getByText('Follow up 20 Dec 2026')).toBeInTheDocument()
    expect(card.getByRole('link', { name: 'Job posting' })).toHaveAttribute('href', acme.jobLink)
  })

  it('can be retried after an error', async () => {
    fakeApi({})
    render(<ApplicationsPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')

    fakeApi({ 'get /applications': [200, [acme]] })
    await userEvent.click(button('Try again'))

    expect(await screen.findByText('Acme')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('filtering', () => {
  it('sends the status and sort order to the API', async () => {
    const adapter = fakeApi({ 'get /applications': [200, []] })
    render(<ApplicationsPage />)
    expect(await screen.findByText(/No applications yet/)).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Show'), 'Offer')
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'Oldest first')

    expect(await screen.findByText(/No applications match/)).toBeInTheDocument()
    await waitFor(() => expect(lastParams(adapter)).toEqual({ search: '', status: 'Offer', sort: 'oldest' }))
  })

  it('searches once the user stops typing, not on every letter', async () => {
    const adapter = fakeApi({ 'get /applications': [200, []] })
    render(<ApplicationsPage />)

    await userEvent.type(screen.getByLabelText('Search'), 'acme')

    await waitFor(() => expect(lastParams(adapter).search).toBe('acme'))
    expect(adapter).toHaveBeenCalledTimes(2) // the first load, then one search
  })
})

describe('adding an application', () => {
  it('saves it, closes the form and reloads the list', async () => {
    const replies = { 'get /applications': [200, []], 'post /applications': [201, acme] }
    const adapter = fakeApi(replies)
    render(<ApplicationsPage />)

    const form = await openForm()
    await userEvent.type(form.getByLabelText('Company'), 'Acme')
    await userEvent.type(form.getByLabelText('Role'), 'Frontend Intern')
    await userEvent.selectOptions(form.getByLabelText('Status'), 'Interview')
    replies['get /applications'] = [200, [acme]]
    await userEvent.click(form.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Added Frontend Intern at Acme.')).toBeInTheDocument()
    expect(await screen.findByRole('listitem')).toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()

    const post = adapter.mock.calls.map(([config]) => config).find((config) => config.method === 'post')
    expect(JSON.parse(post.data)).toMatchObject({
      company: 'Acme',
      role: 'Frontend Intern',
      status: 'Interview',
      appliedDate: todayForInput(),
    })
  })

  it('checks the form before sending anything', async () => {
    const adapter = fakeApi({ 'get /applications': [200, []] })
    render(<ApplicationsPage />)

    const form = await openForm()
    await userEvent.type(form.getByLabelText(/Job link/), 'acme.com/jobs')
    await userEvent.clear(form.getByLabelText('Applied date'))
    await userEvent.click(form.getByRole('button', { name: 'Save' }))

    expect(form.getByText('Company is required')).toBeInTheDocument()
    expect(form.getByText('Role is required')).toBeInTheDocument()
    expect(form.getByText('Applied date is required')).toBeInTheDocument()
    expect(form.getByText(/Job link must be/)).toBeInTheDocument()
    expect(adapter.mock.calls.every(([config]) => config.method === 'get')).toBe(true)
  })

  it('keeps the form open with the typed values if saving fails', async () => {
    fakeApi({ 'get /applications': [200, []] })
    render(<ApplicationsPage />)

    const form = await openForm()
    await userEvent.type(form.getByLabelText('Company'), 'Acme')
    await userEvent.type(form.getByLabelText('Role'), 'Intern')
    await userEvent.click(form.getByRole('button', { name: 'Save' }))

    expect(await form.findByRole('alert')).toHaveTextContent('Cannot reach the server')
    expect(form.getByLabelText('Company')).toHaveValue('Acme')
  })
})

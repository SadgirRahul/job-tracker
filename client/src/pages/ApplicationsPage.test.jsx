import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { fakeApi } from '../test/fakeApi'
import { todayForInput } from '../utils/dates'
import ApplicationsPage from './ApplicationsPage'

const acme = {
  _id: '1',
  company: 'Acme',
  role: 'Frontend Intern',
  status: 'Applied',
  appliedDate: '2026-12-01T00:00:00.000Z',
  followUpDate: '2026-12-20T00:00:00.000Z',
  jobLink: 'https://acme.com/jobs/1',
  notes: 'Ask about the team',
}

const button = (name) => screen.getByRole('button', { name })
const column = (status) => within(screen.getByRole('region', { name: status }))
const requests = (adapter, method) => adapter.mock.calls.map(([config]) => config).filter((c) => c.method === method)
const lastParams = (adapter) => adapter.mock.lastCall[0].params

async function openDialog(buttonName, title) {
  await userEvent.click(await screen.findByRole('button', { name: buttonName }))
  return within(screen.getByRole('dialog', { name: title }))
}

const openAdd = () => openDialog('Add application', 'Add application')
const openEdit = () => openDialog('Edit Frontend Intern at Acme', 'Edit application')
const openDelete = () => openDialog('Delete Frontend Intern at Acme', 'Delete application?')

describe('the board', () => {
  it('puts each application in the column for its status', async () => {
    fakeApi({ 'get /applications': [200, [acme, { ...acme, _id: '2', company: 'Globex', status: 'Offer' }]] })
    render(<ApplicationsPage />)

    expect(await screen.findByText('Acme')).toBeInTheDocument()
    expect(column('Applied').getByText('Acme')).toBeInTheDocument()
    expect(column('Applied').queryByText('Globex')).not.toBeInTheDocument()
    expect(column('Offer').getByText('Globex')).toBeInTheDocument()
  })

  it('saves the new status when a card is dropped on another column', async () => {
    const adapter = fakeApi({ 'get /applications': [200, [acme]], 'patch /applications/1': [200, acme] })
    render(<ApplicationsPage />)
    const card = await screen.findByRole('article')

    // jsdom has no real drag and drop, so this stands in for the browser's dataTransfer.
    const data = {}
    const dataTransfer = { setData: (type, value) => (data[type] = value), getData: (type) => data[type] }
    const interview = screen.getByRole('region', { name: 'Interview' })
    fireEvent(card, createEvent.dragStart(card, { dataTransfer }))
    fireEvent(interview, createEvent.drop(interview, { dataTransfer }))

    expect(column('Interview').getByText('Acme')).toBeInTheDocument()
    expect(await screen.findByText('Moved Frontend Intern at Acme to Interview.')).toBeInTheDocument()
    expect(JSON.parse(requests(adapter, 'patch')[0].data)).toEqual({ status: 'Interview' })
  })

  it('puts the card back if the move cannot be saved', async () => {
    fakeApi({ 'get /applications': [200, [acme]] })
    render(<ApplicationsPage />)

    await userEvent.selectOptions(await screen.findByLabelText('Status of Frontend Intern at Acme'), 'Offer')

    expect(await screen.findByText(/Could not move Frontend Intern at Acme/)).toBeInTheDocument()
    expect(column('Applied').getByText('Acme')).toBeInTheDocument()
  })

  it('can be retried after a loading error', async () => {
    fakeApi({})
    render(<ApplicationsPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')

    fakeApi({ 'get /applications': [200, [acme]] })
    await userEvent.click(button('Try again'))

    expect(await screen.findByText('Acme')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('the list', () => {
  it('shows the details of each application', async () => {
    fakeApi({ 'get /applications': [200, [acme]] })
    render(<ApplicationsPage />)
    await userEvent.click(button('List'))

    const card = within(await screen.findByRole('listitem'))
    expect(card.getByRole('heading', { name: 'Frontend Intern' })).toBeInTheDocument()
    expect(card.getByText('Applied 1 Dec 2026')).toBeInTheDocument()
    expect(card.getByText('Follow up 20 Dec 2026')).toBeInTheDocument()
    expect(card.getByRole('link', { name: 'Job posting' })).toHaveAttribute('href', acme.jobLink)
  })

  it('sends the status and sort order to the API', async () => {
    const adapter = fakeApi({ 'get /applications': [200, []] })
    render(<ApplicationsPage />)
    await userEvent.click(button('List'))

    await userEvent.selectOptions(screen.getByLabelText('Show'), 'Offer')
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'Oldest first')

    expect(await screen.findByText(/No applications match/)).toBeInTheDocument()
    await waitFor(() => expect(lastParams(adapter)).toEqual({ search: '', status: 'Offer', sort: 'oldest' }))

    // The board shows every status, so it must not keep the list's status filter.
    await userEvent.click(button('Board'))
    await waitFor(() => expect(lastParams(adapter).status).toBe(''))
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
  it('saves it, closes the form and reloads', async () => {
    const replies = { 'get /applications': [200, []], 'post /applications': [201, acme] }
    const adapter = fakeApi(replies)
    render(<ApplicationsPage />)

    const form = await openAdd()
    await userEvent.type(form.getByLabelText('Company'), 'Acme')
    await userEvent.type(form.getByLabelText('Role'), 'Frontend Intern')
    replies['get /applications'] = [200, [acme]]
    await userEvent.click(form.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Added Frontend Intern at Acme.')).toBeInTheDocument()
    expect(await screen.findByRole('article')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(JSON.parse(requests(adapter, 'post')[0].data)).toMatchObject({
      company: 'Acme',
      role: 'Frontend Intern',
      status: 'Applied',
      appliedDate: todayForInput(),
    })
  })

  it('checks the form before sending anything', async () => {
    const adapter = fakeApi({ 'get /applications': [200, []] })
    render(<ApplicationsPage />)

    const form = await openAdd()
    await userEvent.type(form.getByLabelText(/Job link/), 'acme.com/jobs')
    fireEvent.change(form.getByLabelText('Applied date'), { target: { value: '2026-12-19' } })
    fireEvent.change(form.getByLabelText(/Follow-up date/), { target: { value: '2026-12-04' } })
    await userEvent.click(form.getByRole('button', { name: 'Save' }))

    expect(form.getByText('Company is required')).toBeInTheDocument()
    expect(form.getByText('Role is required')).toBeInTheDocument()
    expect(form.getByText('Follow-up date cannot be before the applied date')).toBeInTheDocument()
    expect(form.getByText(/Job link must be/)).toBeInTheDocument()
    expect(requests(adapter, 'post')).toHaveLength(0)
  })

  it('keeps the form open with the typed values if saving fails', async () => {
    fakeApi({ 'get /applications': [200, []] })
    render(<ApplicationsPage />)

    const form = await openAdd()
    await userEvent.type(form.getByLabelText('Company'), 'Acme')
    await userEvent.type(form.getByLabelText('Role'), 'Intern')
    await userEvent.click(form.getByRole('button', { name: 'Save' }))

    expect(await form.findByRole('alert')).toHaveTextContent('Cannot reach the server')
    expect(form.getByLabelText('Company')).toHaveValue('Acme')
  })
})

describe('editing an application', () => {
  it('starts with the saved values, and sends blanks for fields that were cleared', async () => {
    const adapter = fakeApi({ 'get /applications': [200, [acme]], 'patch /applications/1': [200, acme] })
    render(<ApplicationsPage />)

    const form = await openEdit()
    expect(form.getByLabelText('Company')).toHaveValue('Acme')
    expect(form.getByLabelText('Applied date')).toHaveValue('2026-12-01')
    await userEvent.clear(form.getByLabelText(/Notes/))
    await userEvent.click(form.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Saved Frontend Intern at Acme.')).toBeInTheDocument()
    expect(JSON.parse(requests(adapter, 'patch')[0].data)).toMatchObject({ followUpDate: '2026-12-20', notes: '' })
  })
})

describe('deleting an application', () => {
  it('asks first, then deletes it', async () => {
    const replies = { 'get /applications': [200, [acme]], 'delete /applications/1': [204, ''] }
    const adapter = fakeApi(replies)
    render(<ApplicationsPage />)

    const dialog = await openDelete()
    expect(requests(adapter, 'delete')).toHaveLength(0)
    replies['get /applications'] = [200, []]
    await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))

    expect(await screen.findByText('Deleted Frontend Intern at Acme.')).toBeInTheDocument()
    expect(await screen.findByText(/No applications yet/)).toBeInTheDocument()
  })

  it('does nothing if cancelled', async () => {
    const adapter = fakeApi({ 'get /applications': [200, [acme]] })
    render(<ApplicationsPage />)

    const dialog = await openDelete()
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(requests(adapter, 'delete')).toHaveLength(0)
  })
})

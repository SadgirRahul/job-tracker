import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import AuthProvider from './context/AuthProvider'
import { fakeApi } from './test/fakeApi'
import { getToken, saveToken } from './utils/tokenStorage'

const asha = { name: 'Asha', email: 'asha@example.com' }

const emptyList = { 'get /applications': [200, []] }

function renderApp(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

const button = (name) => screen.getByRole('button', { name })

beforeEach(() => localStorage.clear())

describe('logging in', () => {
  it('sends a visitor to the login page, then back once they log in', async () => {
    const adapter = fakeApi({ ...emptyList, 'post /auth/login': [200, { token: 'abc', user: asha }] })
    renderApp('/')

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Email'), asha.email)
    await userEvent.type(screen.getByLabelText('Password'), 'password1')
    await userEvent.click(button('Log in'))

    expect(await screen.findByText('Asha')).toBeInTheDocument()
    expect(getToken()).toBe('abc')
    // Requests made after logging in carry the token.
    await screen.findByText(/No applications yet/)
    expect(adapter.mock.lastCall[0].headers.Authorization).toBe('Bearer abc')
  })

  it('shows the error for a wrong password and keeps what was typed', async () => {
    fakeApi({ 'post /auth/login': [401, { message: 'Incorrect email or password' }] })
    renderApp('/login')

    await userEvent.type(screen.getByLabelText('Email'), asha.email)
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(button('Log in'))

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password')
    expect(screen.getByLabelText('Email')).toHaveValue(asha.email)
    expect(button('Log in')).toBeEnabled()
  })

  it('says so when the server cannot be reached', async () => {
    fakeApi({})
    renderApp('/login')

    await userEvent.type(screen.getByLabelText('Email'), asha.email)
    await userEvent.type(screen.getByLabelText('Password'), 'password1')
    await userEvent.click(button('Log in'))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')
  })
})

describe('the dashboard', () => {
  const byStatus = { Applied: 0, OA: 0, Interview: 0, Offer: 0, Rejected: 0 }
  const replies = {
    ...emptyList,
    'get /auth/me': [200, { user: asha }],
    'get /applications/stats': [200, { total: 0, byStatus, followUps: [] }],
  }
  const link = (name) => screen.getByRole('link', { name })

  it('sends a visitor to the login page', () => {
    fakeApi({})
    renderApp('/dashboard')

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })

  it('can be opened from the header, which marks the current page', async () => {
    saveToken('abc')
    fakeApi(replies)
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'My applications' })).toBeInTheDocument()
    expect(link('Board')).toHaveAttribute('aria-current', 'page')
    expect(link('Dashboard')).not.toHaveAttribute('aria-current')

    await userEvent.click(link('Dashboard'))
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(link('Dashboard')).toHaveAttribute('aria-current', 'page')
    expect(link('Board')).not.toHaveAttribute('aria-current')

    await userEvent.click(link('Board'))
    expect(screen.getByRole('heading', { name: 'My applications' })).toBeInTheDocument()
  })
})

describe('registering', () => {
  it('checks the form before sending anything', async () => {
    const adapter = fakeApi({})
    renderApp('/register')

    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email')
    await userEvent.type(screen.getByLabelText(/Password/), 'short')
    await userEvent.click(button('Register'))

    expect(screen.getByText('Name is required')).toBeInTheDocument()
    expect(screen.getByText('Email is not valid')).toBeInTheDocument()
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument()
    expect(adapter).not.toHaveBeenCalled()
  })

  it('creates the account and logs the user in', async () => {
    fakeApi({ ...emptyList, 'post /auth/register': [201, { token: 'abc', user: asha }] })
    renderApp('/register')

    await userEvent.type(screen.getByLabelText('Name'), 'Asha')
    await userEvent.type(screen.getByLabelText('Email'), asha.email)
    await userEvent.type(screen.getByLabelText(/Password/), 'password1')
    await userEvent.click(button('Register'))

    expect(await screen.findByText('Asha')).toBeInTheDocument()
  })

  it('shows errors from the API next to the right field', async () => {
    const errors = [{ field: 'email', message: 'Email is not valid' }]
    fakeApi({ 'post /auth/register': [400, { message: 'Validation failed', errors }] })
    renderApp('/register')

    await userEvent.type(screen.getByLabelText('Name'), 'Asha')
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.c')
    await userEvent.type(screen.getByLabelText(/Password/), 'password1')
    await userEvent.click(button('Register'))

    expect(await screen.findByText('Email is not valid')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInvalid()
  })
})

describe('an existing session', () => {
  it('is restored after a page refresh, and ends on log out', async () => {
    saveToken('abc')
    fakeApi({ ...emptyList, 'get /auth/me': [200, { user: asha }] })
    renderApp('/login')

    expect(await screen.findByText('Asha')).toBeInTheDocument()
    await userEvent.click(button('Log out'))

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('ends when the API rejects the token', async () => {
    saveToken('expired')
    fakeApi({ 'get /auth/me': [401, { message: 'Please log in' }] })
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })

  it('is kept when the server is down, and can be retried', async () => {
    saveToken('abc')
    fakeApi({})
    renderApp('/')

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')
    expect(getToken()).toBe('abc')

    fakeApi({ ...emptyList, 'get /auth/me': [200, { user: asha }] })
    await userEvent.click(button('Try again'))
    expect(await screen.findByText('Asha')).toBeInTheDocument()
  })
})

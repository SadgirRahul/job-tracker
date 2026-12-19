import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import App from './App'
import api from './api/client'
import AuthProvider from './context/AuthProvider'
import { getToken, saveToken } from './utils/tokenStorage'

const asha = { name: 'Asha', email: 'asha@example.com' }

// Replaces only the network layer, so the real interceptors in api/client.js are tested too.
// `replies` maps "method url" to [status, body]. A missing entry acts like a network failure.
function fakeApi(replies) {
  const adapter = vi.fn(async (config) => {
    const reply = replies[`${config.method} ${config.url}`]
    if (!reply) throw new AxiosError('Network Error', 'ERR_NETWORK', config)

    const [status, data] = reply
    const response = { status, data, headers: {}, config }
    if (status >= 400) throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, response)
    return response
  })
  api.defaults.adapter = adapter
  return adapter
}

const health = { 'get /health': [200, { status: 'ok', db: 'connected' }] }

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
    const adapter = fakeApi({ ...health, 'post /auth/login': [200, { token: 'abc', user: asha }] })
    renderApp('/')

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Email'), asha.email)
    await userEvent.type(screen.getByLabelText('Password'), 'password1')
    await userEvent.click(button('Log in'))

    expect(await screen.findByText('Asha')).toBeInTheDocument()
    expect(getToken()).toBe('abc')
    // Requests made after logging in carry the token.
    await screen.findByText(/API: ok/)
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
    fakeApi({ ...health, 'post /auth/register': [201, { token: 'abc', user: asha }] })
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
    fakeApi({ ...health, 'get /auth/me': [200, { user: asha }] })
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

    fakeApi({ ...health, 'get /auth/me': [200, { user: asha }] })
    await userEvent.click(button('Try again'))
    expect(await screen.findByText('Asha')).toBeInTheDocument()
  })
})

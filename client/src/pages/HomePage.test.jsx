import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import HomePage from './HomePage'
import api from '../api/client'

// Replace the real axios instance so the test never makes a network call.
vi.mock('../api/client', () => ({ default: { get: vi.fn() } }))

describe('HomePage', () => {
  it('shows API and database status when the API responds', async () => {
    api.get.mockResolvedValue({ data: { status: 'ok', db: 'connected' } })

    render(<HomePage />)

    expect(await screen.findByText('API: ok | Database: connected')).toBeInTheDocument()
  })

  it('shows an error when the API is unreachable', async () => {
    api.get.mockRejectedValue(new Error('Network Error'))

    render(<HomePage />)

    expect(await screen.findByText(/Cannot reach the API/)).toBeInTheDocument()
  })
})

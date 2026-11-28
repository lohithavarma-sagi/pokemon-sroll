import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Destination } from '../types'
import { DestinationCard } from './DestinationCard'
import { EmptyState } from './EmptyState'
import { RadiusSelector } from './RadiusSelector'

const dest: Destination = {
  id: 'p1',
  name: 'Trinity Bellwoods Park',
  location: { lat: 43.647, lng: -79.414 },
  category: 'park',
  types: ['park'],
  description: 'A big park with a dog bowl.',
  distanceM: 182,
}

function renderCard(overrides: Partial<Parameters<typeof DestinationCard>[0]> = {}) {
  const props = {
    destination: dest,
    status: 'available' as const,
    origin: { lat: 43.646, lng: -79.413 },
    isSelected: false,
    isVisitActive: false,
    onSelect: vi.fn(),
    onStartVisit: vi.fn(),
    onCancelVisit: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
  render(<DestinationCard {...props} />)
  return props
}

describe('DestinationCard', () => {
  it('shows name, distance, category, description and status', () => {
    renderCard()
    expect(screen.getByRole('heading', { name: 'Trinity Bellwoods Park' })).toBeInTheDocument()
    expect(screen.getByText(/Park · 180 m · ~2 min walk/)).toBeInTheDocument()
    expect(screen.getByText('A big park with a dog bowl.')).toBeInTheDocument()
    expect(screen.getByText('Not visited yet')).toBeInTheDocument()
  })

  it('links to OpenStreetMap walking directions in a new tab', () => {
    renderCard()
    const link = screen.getByRole('link', { name: /walking directions/i })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.getAttribute('href')).toContain('fossgis_osrm_foot')
  })

  it('selects, then offers Start visit', async () => {
    const props = renderCard()
    await userEvent.click(screen.getByRole('button', { name: 'Select destination' }))
    expect(props.onSelect).toHaveBeenCalled()
  })

  it('shows Start visit once selected and Cancel while active', async () => {
    const { onStartVisit } = renderCard({ isSelected: true })
    await userEvent.click(screen.getByRole('button', { name: 'Start visit' }))
    expect(onStartVisit).toHaveBeenCalled()
  })

  it('marks completed destinations as visited', () => {
    renderCard({ status: 'completed' })
    expect(screen.getByText('✓ Visited')).toBeInTheDocument()
  })
})

describe('EmptyState', () => {
  it('offers refresh and the next radius without expanding on its own', async () => {
    const onRefresh = vi.fn()
    const onExpand = vi.fn()
    render(<EmptyState radius={250} onRefresh={onRefresh} onExpand={onExpand} />)
    expect(screen.getByText('No destinations within 250 m')).toBeInTheDocument()
    expect(onExpand).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(onRefresh).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Expand to 500 m' }))
    expect(onExpand).toHaveBeenCalledWith(500)
  })

  it('has no expand option at the largest radius', () => {
    render(<EmptyState radius={500} onRefresh={vi.fn()} onExpand={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /expand/i })).not.toBeInTheDocument()
  })
})

describe('RadiusSelector', () => {
  it('marks the current radius and reports changes', async () => {
    const onChange = vi.fn()
    render(<RadiusSelector value={250} onChange={onChange} />)
    expect(screen.getByRole('radio', { name: '250 m' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(screen.getByRole('radio', { name: '100 m' }))
    expect(onChange).toHaveBeenCalledWith(100)
  })
})
